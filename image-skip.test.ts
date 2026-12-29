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
  expect(image).toContain("skipped.push(id)");
  // Save/publish enqueue uses default force:false; only retry/admin force:true.
  const enqueue = readFileSync("api/visuals/enqueue.ts", "utf8");
  expect(enqueue).toMatch(/generateImagesForIds\(ids\)/);
  expect(enqueue).not.toMatch(/force:\s*true/);
  const backfill = readFileSync("api/visuals/backfill.ts", "utf8");
  expect(backfill).toContain("force: false");
  const retry = readFileSync("api/visuals/retry.ts", "utf8");
  expect(retry).toContain("force: true");
});
