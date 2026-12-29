import { test, expect, vi, afterEach } from "vitest";
import {
  buildVideoPrompt,
  promptContainsFindingText,
  sceneTemplate,
  scrubSceneOfFinding,
  visualFlagMessage,
  visualRetryMarker,
  parseVisualRetry,
  isVisualRetry,
  VISUAL_RETRY_MARKER,
} from "./api/_lib/video";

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
