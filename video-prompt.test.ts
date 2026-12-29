import { test, expect, vi, afterEach } from "vitest";
import {
  DEFAULT_SCENE_MODEL,
  buildVideoPrompt,
  isModelNotFoundError,
  promptContainsFindingText,
  sceneTemplate,
  scrubSceneOfFinding,
  visualFlagMessage,
  visualRetryMarker,
  parseVisualRetry,
  isVisualRetry,
  VISUAL_RETRY_MARKER,
} from "./api/_lib/video";
import { DEFAULT_VISION_MODEL } from "./api/_lib/video-check";

const finding = {
  title: "Psychological safety unlocks candid feedback loops",
  topic: "Teams",
  detail:
    "Teams that practice weekly debriefs share mistakes earlier and recover faster than teams that skip them.",
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("buildVideoPrompt uses positive full-frame style and never embeds finding text", () => {
  const scene = sceneTemplate(finding);
  const prompt = buildVideoPrompt(scene);
  expect(prompt).toMatch(/native vertical 9:16 full-frame/i);
  expect(prompt).toMatch(/single continuous live-action shot/i);
  expect(prompt).toMatch(/photorealistic/i);
  expect(prompt).toMatch(/silent/i);
  expect(promptContainsFindingText(prompt, finding)).toBe(false);
  expect(prompt.toLowerCase()).not.toContain(finding.title.toLowerCase());
  expect(prompt.toLowerCase()).not.toContain("weekly debriefs");
  expect(prompt).not.toMatch(/no split screen|no panels|no text/i);
});

test("sceneTemplate is stable and topic-aware without quoting the title", () => {
  const scene = sceneTemplate(finding);
  expect(scene.length).toBeGreaterThan(20);
  expect(scene.toLowerCase()).not.toContain("psychological safety");
  expect(scene.toLowerCase()).not.toContain("candid feedback");
});

test("scrubSceneOfFinding strips leaked finding phrases", () => {
  const leaked = `A quiet office where Psychological safety unlocks candid feedback loops during weekly debriefs`;
  const scrubbed = scrubSceneOfFinding(leaked, finding);
  expect(promptContainsFindingText(scrubbed, finding)).toBe(false);
  expect(scrubbed.toLowerCase()).not.toContain("psychological safety");
});

test("visual retry marker round-trips score and reasons", () => {
  const marker = visualRetryMarker(1, ["text", "split"]);
  expect(marker.startsWith(VISUAL_RETRY_MARKER)).toBe(true);
  expect(isVisualRetry(marker)).toBe(true);
  expect(parseVisualRetry(marker)).toEqual({
    retried: true,
    score: 1,
    reasons: ["text", "split"],
  });
  expect(visualFlagMessage(["text"])).toBe("visual_flag:text");
});

test("describeSceneWithXai is not invoked by pure prompt helpers", () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  buildVideoPrompt(sceneTemplate(finding));
  expect(fetchMock).not.toHaveBeenCalled();
});

test("default scene and vision models match the account catalog", () => {
  expect(DEFAULT_SCENE_MODEL).toBe("grok-4.20-0309-non-reasoning");
  expect(DEFAULT_VISION_MODEL).toBe("grok-4.20-0309-non-reasoning");
});

test("resolveFfmpegBin prefers FFMPEG_BIN and never requires a bundled package", async () => {
  const { resolveFfmpegBin } = await import("./api/_lib/video-check");
  const prev = process.env.FFMPEG_BIN;
  process.env.FFMPEG_BIN = "/custom/ffmpeg";
  expect(resolveFfmpegBin()).toBe("/custom/ffmpeg");
  delete process.env.FFMPEG_BIN;
  expect(resolveFfmpegBin()).toBe("ffmpeg");
  if (prev === undefined) delete process.env.FFMPEG_BIN;
  else process.env.FFMPEG_BIN = prev;
});

test("isModelNotFoundError detects unavailable model responses", () => {
  expect(isModelNotFoundError('Model "grok-3-mini" not found')).toBe(true);
  expect(isModelNotFoundError("The model does not exist")).toBe(true);
  expect(isModelNotFoundError("HTTP 404: unknown model")).toBe(true);
  expect(isModelNotFoundError("rate limit exceeded")).toBe(false);
});
