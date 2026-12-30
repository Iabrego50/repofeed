import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { stepNoVideoDwell } from "./src/lib/reel-advance";

test("single-reel no-video dwell loops at least twice", () => {
  let time = 0;
  let advancing = false;
  let loops = 0;
  const duration = 1;
  // 0.05 steps → 20 ticks per dwell; run enough for 2+ full loops.
  for (let i = 0; i < 50; i++) {
    const result = stepNoVideoDwell({
      src: "",
      advancing,
      listLen: 1,
      nextId: "only",
      time,
      duration,
    });
    time = result.time;
    advancing = result.advancing;
    if (result.action === "loop") {
      loops++;
      expect(advancing).toBe(false);
      expect(time).toBe(0);
    }
  }
  expect(loops).toBeGreaterThanOrEqual(2);
});

test("multi-reel no-video dwell advances once and stays gated until remount", () => {
  let time = 0.95;
  let advancing = false;
  const first = stepNoVideoDwell({
    src: "",
    advancing,
    listLen: 3,
    nextId: "reel-2",
    time,
    duration: 1,
  });
  expect(first.action).toBe("advance");
  expect(first.advancing).toBe(true);
  expect(first.time).toBe(0);
  advancing = first.advancing;
  const stuck = stepNoVideoDwell({
    src: "",
    advancing,
    listLen: 3,
    nextId: "reel-2",
    time: 1,
    duration: 1,
  });
  expect(stuck.action).toBe("none");
  expect(stuck.advancing).toBe(true);
});

test("feed slide uses stepNoVideoDwell for the no-video loop", () => {
  const slide = readFileSync("src/FeedSlide.tsx", "utf8");
  expect(slide).toContain("stepNoVideoDwell");
});
