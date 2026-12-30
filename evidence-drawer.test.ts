// @vitest-environment node
import { spawn, type ChildProcess } from "node:child_process";
import { afterAll, beforeAll, expect, test } from "vitest";
import { chromium, type Page } from "playwright";

const port = 4211;
const origin = `http://127.0.0.1:${port}`;
let server: ChildProcess | undefined;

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
    localStorage.setItem(
      "snacks-preview-member",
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

async function visibleEvidenceButton(page: Page) {
  return page.evaluate(() => {
    const buttons = [...document.querySelectorAll<HTMLButtonElement>("article.snapArticle .rfCta")];
    const visible = buttons.find((button) => {
      const rect = button.getBoundingClientRect();
      return rect.width > 8 && rect.top > 0 && rect.bottom < window.innerHeight + 4;
    });
    visible?.click();
    return Boolean(visible);
  });
}

for (const [width, height] of [
  [390, 844],
  [1440, 900],
] as const) {
  test(`Read the evidence opens and closes at ${width}x${height}`, async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width, height } });
      await openFeed(page);
      expect(await page.locator(".evidenceDrawer").count()).toBe(0);
      expect(await visibleEvidenceButton(page)).toBe(true);
      const drawer = page.locator(".evidenceDrawer");
      await drawer.waitFor({ state: "visible" });
      expect(await drawer.isVisible()).toBe(true);
      expect(await drawer.getByRole("button", { name: "Add to PPT" }).isVisible()).toBe(true);
      await page.waitForTimeout(280);
      const stack = await page.evaluate(() => {
        const panel = document.querySelector(".evidenceDrawer");
        const style = getComputedStyle(panel!);
        const rect = panel!.getBoundingClientRect();
        const hit = document.elementFromPoint(
          rect.left + rect.width / 2,
          rect.top + Math.min(140, rect.height / 2),
        );
        const close = panel!.querySelector(".close")!.getBoundingClientRect();
        return {
          opacity: style.opacity,
          filter: style.filter,
          hitInDrawer: Boolean(hit && panel!.contains(hit)),
          width: rect.width,
          viewport: window.innerWidth,
          closeLeft: close.left,
          closeRight: close.right,
          closeTop: close.top,
          closeBottom: close.bottom,
          height: window.innerHeight,
        };
      });
      expect(stack.opacity).toBe("1");
      expect(stack.filter === "none" || stack.filter === "").toBe(true);
      expect(stack.hitInDrawer).toBe(true);
      if (width <= 430) {
        expect(stack.width).toBe(stack.viewport);
        expect(stack.closeLeft).toBeGreaterThanOrEqual(0);
        expect(stack.closeRight).toBeLessThanOrEqual(stack.viewport);
        expect(stack.closeTop).toBeGreaterThanOrEqual(0);
        expect(stack.closeBottom).toBeLessThanOrEqual(stack.height);
      }
      await drawer.getByRole("button", { name: "Close" }).click();
      await drawer.waitFor({ state: "hidden" });
      expect(await page.locator(".evidenceDrawer").count()).toBe(0);
      await page.close();
    } finally {
      await browser.close();
    }
  }, 60000);
}
