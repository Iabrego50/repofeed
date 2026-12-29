import { test, expect } from "vitest";
import { parseFrameCheckResponse, scoreFrameCheck } from "./api/_lib/video-check";

test("parseFrameCheckResponse reads clean JSON", () => {
  const result = parseFrameCheckResponse('{"hasText":false,"hasSplit":false}');
  expect(result).toEqual({
    ok: true,
    hasText: false,
    hasSplit: false,
    reasons: [],
  });
  expect(scoreFrameCheck(result)).toBe(3);
});

test("parseFrameCheckResponse flags text and split", () => {
  const result = parseFrameCheckResponse(
    'Here you go:\n{"hasText": true, "hasSplit": true}\n',
  );
  expect(result.ok).toBe(false);
  expect(result.hasText).toBe(true);
  expect(result.hasSplit).toBe(true);
  expect(result.reasons).toEqual(["text", "split"]);
  expect(scoreFrameCheck(result)).toBe(0);
});

test("parseFrameCheckResponse handles text-only failure", () => {
  const result = parseFrameCheckResponse('{"hasText":true,"hasSplit":false}');
  expect(result.ok).toBe(false);
  expect(result.reasons).toEqual(["text"]);
  expect(scoreFrameCheck(result)).toBe(1);
});

test("parseFrameCheckResponse accepts free-form no-text reply", () => {
  const result = parseFrameCheckResponse("No visible text. No split or triptych.");
  expect(result.hasText).toBe(false);
  expect(result.hasSplit).toBe(false);
  expect(result.ok).toBe(true);
});

test("parseFrameCheckResponse empty response is not ok", () => {
  const result = parseFrameCheckResponse("   ");
  expect(result.ok).toBe(false);
  expect(result.reasons).toContain("empty_response");
});
