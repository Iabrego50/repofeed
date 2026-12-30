import { test, expect, afterEach } from "vitest";
import { visualMode } from "./api/_lib/image";

afterEach(() => {
  delete process.env.VISUAL_MODE;
  delete process.env.IMAGE_ENABLED;
});

test("visualMode defaults to image for studio regen routing", () => {
  expect(visualMode()).toBe("image");
  process.env.VISUAL_MODE = "video";
  expect(visualMode()).toBe("video");
});

test("studio routes regen through visuals endpoints", async () => {
  const { readFileSync } = await import("node:fs");
  const studio = readFileSync("src/lib/studio.ts", "utf8");
  expect(studio).toContain('/api/visuals/enqueue');
  expect(studio).toContain('/api/visuals/retry');
  expect(studio).toContain('/api/visuals/backfill');
  expect(studio).not.toMatch(/api\("\/api\/videos\/retry"/);
  expect(studio).not.toMatch(/api\("\/api\/videos\/backfill"/);
});

test("generateImagesForIds skips existing image_path unless force", async () => {
  const { readFileSync } = await import("node:fs");
  const image = readFileSync("api/_lib/image.ts", "utf8");
  expect(image).toContain("if (row.image_path && !force)");
  expect(image).toContain('reason: "Reel already has an image"');
  expect(image).toContain('reason: "Reel already has a video"');
  // Any media=true reel is skipped (including failed-retry leftovers).
  expect(image).toMatch(/if \(row\.media\) \{\s*skipped\.push/);
  // Save/publish enqueue uses default force:false; only retry/admin force:true.
  const enqueue = readFileSync("api/visuals/enqueue.ts", "utf8");
  expect(enqueue).toMatch(/generateImagesForIds\(ids\)/);
  expect(enqueue).not.toMatch(/force:\s*true/);
  const backfill = readFileSync("api/visuals/backfill.ts", "utf8");
  expect(backfill).toContain("force: false");
  const retry = readFileSync("api/visuals/retry.ts", "utf8");
  expect(retry).toContain("force: true");
});

test("listMissingImageIds excludes video reels in the query", async () => {
  const { readFileSync } = await import("node:fs");
  const image = readFileSync("api/_lib/image.ts", "utf8");
  expect(image).toContain('.or("media.is.null,media.eq.false")');
  expect(image).toContain('.is("image_path", null)');
});

test("summarizeVisualResult surfaces skips and failures", async () => {
  const { summarizeVisualResult, splitVisualFeedback } = await import(
    "./src/lib/studio"
  );
  expect(
    summarizeVisualResult({
      skipped: [{ id: "a", reason: "Reel already has a video" }],
    }),
  ).toContain("Reel already has a video");
  expect(
    summarizeVisualResult({
      errors: [{ id: "abcdefghijkl", error: "Image generation failed" }],
    }),
  ).toMatch(/Failed \(abcdefgh…\): Image generation failed/);
  expect(
    summarizeVisualResult({ generated: ["1", "2"] }),
  ).toContain("Generated 2 image(s)");
  const split = splitVisualFeedback({
    generated: ["1"],
    skipped: [{ id: "a", reason: "Reel already has a video" }],
    errors: [{ id: "abcdefghijkl", error: "boom" }],
  });
  expect(split.note).toContain("Generated 1");
  expect(split.note).toContain("Reel already has a video");
  expect(split.note).not.toContain("boom");
  expect(split.alert).toContain("boom");
  expect(split.alert).not.toContain("Generated");
});

test("feed slide restarts Ken Burns on loop and clears seek on activate", async () => {
  const { readFileSync } = await import("node:fs");
  const slide = readFileSync("src/FeedSlide.tsx", "utf8");
  expect(slide).toContain("setStillRestartKey");
  expect(slide).toContain("restartKey={stillRestartKey}");
  expect(slide).toMatch(/action === "loop"[\s\S]*setStillRestartKey/);
  expect(slide).toContain("tick(0)");
  expect(slide).toContain("seekProgress={progress}");
});

test("studio surfaces visual results once and closes editor after save", async () => {
  const { readFileSync } = await import("node:fs");
  const admin = readFileSync("src/Admin.tsx", "utf8");
  expect(admin).toContain("splitVisualFeedback");
  expect(admin).toContain('role="status"');
  expect(admin).toContain("Always close the editor after a successful write");
  expect(admin).not.toContain("summarizeVisualResult({ errors: result.errors, skipped");
});
