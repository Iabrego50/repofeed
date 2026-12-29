import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

function mp4HasFaststart(bytes: Buffer) {
  let offset = 0;
  const order: string[] = [];
  while (offset + 8 <= bytes.length) {
    let size = bytes.readUInt32BE(offset);
    const type = bytes.toString("latin1", offset + 4, offset + 8);
    if (size === 1 && offset + 16 <= bytes.length) {
      size = Number(bytes.readBigUInt64BE(offset + 8));
    }
    if (size < 8) break;
    order.push(type);
    if (type === "moov" || type === "mdat") {
      /* keep scanning until both seen */
    }
    offset += size;
    if (order.length > 24) break;
  }
  const moov = order.indexOf("moov");
  const mdat = order.indexOf("mdat");
  return { order, faststart: moov >= 0 && mdat >= 0 && moov < mdat };
}

test("sample story clips are faststart (moov before mdat)", () => {
  for (const name of ["reel-1.mp4", "reel-2.mp4", "reel-3.mp4"]) {
    const bytes = readFileSync(join("public/story", name));
    const result = mp4HasFaststart(bytes);
    expect(result.faststart, name + " boxes " + result.order.join(",")).toBe(
      true,
    );
  }
});

test("feed no longer fully downloads clips before playback", () => {
  const feed = readFileSync("src/Feed.tsx", "utf8");
  const media = readFileSync("src/media.ts", "utf8");
  expect(feed).toContain("clipUrl");
  expect(feed).not.toContain("fetchClip");
  expect(media).toContain("createSignedUrl");
  expect(media).toContain('cacheControl: CLIP_CACHE_CONTROL');
  expect(media).toMatch(/CLIP_CACHE_CONTROL = "86400"/);
});

test("info button reopens the viewer tour", () => {
  const feed = readFileSync("src/Feed.tsx", "utf8");
  expect(feed).toContain('aria-label="How Snap Snacks works"');
  expect(feed).toContain("tourInfo");
  expect(feed).toMatch(/show\("tour"\)[\s\S]*onReplay\(\)/);
});
