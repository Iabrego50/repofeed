import { test, expect } from "vitest";
import {
  MAX_VIDEO_ATTEMPTS,
  canStartVisualRetry,
  isVisualRetry,
  parseVisualRetry,
  visualFlagMessage,
  visualRetryMarker,
} from "./api/_lib/video";

test("canStartVisualRetry allows one extra gen only before the attempt cap", () => {
  expect(
    canStartVisualRetry({ video_attempts: 1, video_error: null }),
  ).toBe(true);
  expect(
    canStartVisualRetry({
      video_attempts: MAX_VIDEO_ATTEMPTS - 1,
      video_error: null,
    }),
  ).toBe(true);
  expect(
    canStartVisualRetry({
      video_attempts: MAX_VIDEO_ATTEMPTS,
      video_error: null,
    }),
  ).toBe(false);
});

test("canStartVisualRetry refuses a second frame-check regen", () => {
  const marker = visualRetryMarker(1, ["text"]);
  expect(isVisualRetry(marker)).toBe(true);
  expect(
    canStartVisualRetry({ video_attempts: 1, video_error: marker }),
  ).toBe(false);
  expect(
    canStartVisualRetry({
      video_attempts: MAX_VIDEO_ATTEMPTS - 1,
      video_error: marker,
    }),
  ).toBe(false);
});

test("parseVisualRetry preserves score for better-clip decisions", () => {
  const marker = visualRetryMarker(2, ["split"]);
  expect(parseVisualRetry(marker)).toEqual({
    retried: true,
    score: 2,
    reasons: ["split"],
  });
  expect(visualFlagMessage(["split"])).toBe("visual_flag:split");
});
