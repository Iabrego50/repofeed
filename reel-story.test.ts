import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { story } from "./src/lib/kin-story";
import {
  HEADLINE_UNTIL,
  story as legacyStory,
  storyBeat,
} from "./src/lib/reel-story";

test("headline beat lasts through the first 44% of progress", () => {
  expect(HEADLINE_UNTIL).toBe(0.44);
  expect(storyBeat(0, "A quote")).toBe("headline");
  expect(storyBeat(0.439, "A quote")).toBe("headline");
  expect(storyBeat(0.44, "A quote")).toBe("support");
  expect(storyBeat(1, "A quote")).toBe("support");
});

test("without support text the headline beat stays on screen", () => {
  expect(storyBeat(0.9, "")).toBe("headline");
});

test("sample snacks use a quoted support line under the title headline", () => {
  const s = legacyStory({
    title: "Customers want to see the total cost earlier",
    topic: "Checkout",
    study: "Checkout interviews",
    detail:
      "“I knew what I’d pay every two weeks. I still had to ask what the couch would cost me in the end.”",
  });
  expect(s.headline).toBe("Customers want to see the total cost earlier");
  expect(s.quote).toBe(true);
  expect(s.support).toContain("knew what I’d pay");
  expect(storyBeat(0.2, s.support)).toBe("headline");
  expect(storyBeat(0.5, s.support)).toBe("support");
});

test("Psychological Safety new-look scripts use three phrase beats", () => {
  const s = story({
    title: "Make participant safety a product-quality requirement",
    topic: "Safety",
    study: "Psychological Safety",
    detail: "Background only.",
  });
  expect(s.headline).toBe("Would you speak up?");
  expect(s.beats).toHaveLength(3);
  expect(s.beats[0]).toContain("|");
});

test("feed keeps streaming preload, tour info, half-speed, stills, and ReelStory", () => {
  const feed = readFileSync("src/Feed.tsx", "utf8");
  expect(feed).toContain("clipUrl");
  expect(feed).toContain("releaseClipUrls");
  expect(feed).toContain("stillUrl");
  expect(feed).toContain("image_path");
  expect(feed).toContain("ReelStory");
  expect(feed).toContain("playbackRate = 0.5");
  expect(feed).toContain("preservesPitch");
  expect(feed).toContain('aria-label="How Snap Snacks works"');
  expect(feed).toContain("ViewerTour");
  expect(feed).toContain("StillKenBurns");
  expect(feed).toContain("image_path");
  expect(feed).toContain("stillRestartKey");
  expect(feed).toMatch(/jump\(\(i \+ 1\) % list\.length\)/);
});
