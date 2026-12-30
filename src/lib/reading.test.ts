import { expect, test } from "vitest";
import {
  INSIGHT_MIN_S,
  PLAYBACK_RATE,
  QUOTE_MIN_S,
  insightHoldSeconds,
  playbackWallSeconds,
  readingDuration,
  storyBeatAt,
} from "./reading";

test("playback is 0.75 and the reading floors are 5s and 7s", () => {
  expect(PLAYBACK_RATE).toBe(0.75);
  expect(INSIGHT_MIN_S).toBe(5);
  expect(QUOTE_MIN_S).toBe(7);
});

test("a short clip is held long enough to read insight then quote", () => {
  expect(readingDuration(5, true)).toBe(INSIGHT_MIN_S + QUOTE_MIN_S);
  expect(readingDuration(5, false)).toBe(playbackWallSeconds(5));
  expect(readingDuration(2, false)).toBe(INSIGHT_MIN_S);
  expect(readingDuration(20, true)).toBe(playbackWallSeconds(20));
  expect(readingDuration(20, true)).toBeGreaterThan(20);
});

test("quote beat starts only after the insight hold", () => {
  const total = readingDuration(5, true);
  const hold = insightHoldSeconds(total, true);
  expect(hold).toBeGreaterThanOrEqual(INSIGHT_MIN_S);
  expect(total - hold).toBeGreaterThanOrEqual(QUOTE_MIN_S);
  expect(storyBeatAt(hold - 0.1, total, "A quote")).toBe("insight");
  expect(storyBeatAt(hold, total, "A quote")).toBe("quote");
  expect(storyBeatAt(total, total, "")).toBe("insight");
});
