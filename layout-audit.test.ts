// @vitest-environment node
import { spawn, type ChildProcess } from "node:child_process";
import { afterAll, beforeAll, expect, test } from "vitest";
import { chromium, type Page } from "playwright";

const port = 4199;
const origin = `http://127.0.0.1:${port}`;
let server: ChildProcess | undefined;

const viewports = [
  [360, 740],
  [390, 844],
  [414, 896],
  [430, 932],
  [768, 1024],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
] as const;

function overlaps(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) {
  const x = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const y = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  return x > 1 && y > 1;
}

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(origin);
      if (res.ok) return;
    } catch {
      /* still starting */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("preview server did not start");
}

beforeAll(async () => {
  server = spawn(
    "pnpm",
    ["exec", "vite", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
    { stdio: "ignore" },
  );
  await waitForServer();
}, 30000);

afterAll(() => {
  server?.kill("SIGTERM");
});

async function openFeed(page: Page) {
  await page.addInitScript(() => {
    const rows = [
      {
        id: "stress-long",
        title:
          "Customers need the full repayment total before they confirm a longer checkout",
        topic: "Checkout",
        study:
          "Business intelligence and merchant operations follow-up interviews, wave two",
        detail:
          "“I knew what I’d pay every two weeks. I still had to ask what the couch would cost me in the end.”",
        live: true,
        art: 0,
        duration: 12,
      },
    ];
    localStorage.setItem("snacks-preview-video", JSON.stringify(rows));
    localStorage.setItem(
      "member-preview",
      JSON.stringify({
        id: "preview",
        role: "viewer",
        display_name: "Preview",
        onboarded_at: "2026-01-01",
        topics: [],
      }),
    );
  });
  await page.goto(origin + "/", { waitUntil: "networkidle" });
  const skip = page.getByRole("button", { name: /skip/i });
  if (await skip.count()) await skip.first().click();
  await page.locator(".studyChip").first().waitFor();
}

test("reel text, rail, and top bar do not overlap", async () => {
  const browser = await chromium.launch();
  try {
    for (const [width, height] of viewports) {
      const page = await browser.newPage({ viewport: { width, height } });
      await openFeed(page);
      const report = await page.evaluate(() => {
        const box = (el: Element | null) => {
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height };
        };
        const text = [
          ...document.querySelectorAll(
            "article.snapArticle .studyChip, article.snapArticle .rsHeadline, article.snapArticle .rsQuote, article.snapArticle .rsSpeaker, article.snapArticle .rfCta",
          ),
        ]
          .filter((el) => {
            const style = getComputedStyle(el);
            return style.visibility !== "hidden" && style.opacity !== "0";
          })
          .map((el) => ({ name: el.className, box: box(el) }));
        const rail = [...document.querySelectorAll("article.snapArticle .rfRailBtn")].map(
          (el) => ({ name: el.getAttribute("aria-label") || "rail", box: box(el) }),
        );
        const chrome = [
          ...document.querySelectorAll("header button, header a, header .brand"),
        ]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return r.width > 8 && r.height > 8 && style.visibility !== "hidden";
          })
          .map((el) => ({
            name: (el.getAttribute("aria-label") || el.textContent || "chrome")
              .trim()
              .slice(0, 24),
            box: box(el),
          }));
        return {
          text,
          rail,
          chrome,
          header: box(document.querySelector("header")),
          progress: box(document.querySelector("article.snapArticle .reelProgress")),
          study: document.querySelector("article.snapArticle .studyChip")?.textContent || "",
        };
      });
      expect(report.study.length).toBeGreaterThan(20);
      expect(report.progress && report.header).toBeTruthy();
      if (report.progress && report.header) {
        expect(overlaps(report.progress, report.header), `${width}x${height} progress/header`).toBe(
          false,
        );
      }
      for (const item of report.text) {
        if (!item.box) continue;
        for (const action of report.rail) {
          if (!action.box) continue;
          expect(
            overlaps(item.box, action.box),
            `${width}x${height} ${item.name} overlaps ${action.name}`,
          ).toBe(false);
        }
      }
      for (const item of report.chrome) {
        if (!item.box) continue;
        expect(item.box.x, `${width}x${height} ${item.name} left`).toBeGreaterThanOrEqual(-1);
        expect(
          item.box.x + item.box.width,
          `${width}x${height} ${item.name} right`,
        ).toBeLessThanOrEqual(width + 1);
      }
      for (let i = 0; i < report.chrome.length; i++) {
        for (let j = i + 1; j < report.chrome.length; j++) {
          const a = report.chrome[i];
          const b = report.chrome[j];
          if (!a.box || !b.box) continue;
          expect(
            overlaps(a.box, b.box),
            `${width}x${height} ${a.name} overlaps ${b.name}`,
          ).toBe(false);
        }
      }
      await page.locator("article.snapArticle .rfRailBtn[aria-label='Save']").click();
      await page.getByRole("navigation").getByRole("button", { name: "Saved" }).click();
      const savedChrome = await page.evaluate(() =>
        [...document.querySelectorAll("header button, header a, header .brand")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 8 && r.height > 8;
          })
          .map((el) => {
            const r = el.getBoundingClientRect();
            return {
              name: (el.getAttribute("aria-label") || el.textContent || "chrome")
                .trim()
                .slice(0, 24),
              box: { x: r.x, y: r.y, width: r.width, height: r.height },
            };
          }),
      );
      for (const item of savedChrome) {
        expect(item.box.x, `${width}x${height} saved ${item.name} left`).toBeGreaterThanOrEqual(-1);
        expect(
          item.box.x + item.box.width,
          `${width}x${height} saved ${item.name} right`,
        ).toBeLessThanOrEqual(width + 1);
      }
      for (let i = 0; i < savedChrome.length; i++) {
        for (let j = i + 1; j < savedChrome.length; j++) {
          expect(
            overlaps(savedChrome[i].box, savedChrome[j].box),
            `${width}x${height} saved ${savedChrome[i].name} overlaps ${savedChrome[j].name}`,
          ).toBe(false);
        }
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}, 120000);
