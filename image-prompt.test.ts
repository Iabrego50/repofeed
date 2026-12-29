import { test, expect, vi, afterEach } from "vitest";
import {
  DEFAULT_IMAGE_MODEL,
  MAX_IMAGE_IDS,
  buildImagePrompt,
  imageGenerationEnabled,
  visualMode,
} from "./api/_lib/image";
import { promptContainsFindingText, sceneTemplate } from "./api/_lib/video";

const finding = {
  title: "Psychological safety unlocks candid feedback loops",
  topic: "Teams",
  detail:
    "Teams that practice weekly debriefs share mistakes earlier and recover faster than teams that skip them.",
};

afterEach(() => {
  delete process.env.VISUAL_MODE;
  delete process.env.IMAGE_ENABLED;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("buildImagePrompt is a text-free vertical still scene", () => {
  const prompt = buildImagePrompt(sceneTemplate(finding));
  expect(prompt).toMatch(/native vertical 9:16 full-frame portrait photograph/i);
  expect(prompt).toMatch(/photorealistic/i);
  expect(promptContainsFindingText(prompt, finding)).toBe(false);
  expect(prompt.toLowerCase()).not.toContain("psychological safety");
  expect(prompt.toLowerCase()).not.toContain("weekly debriefs");
});

test("default image model is the cheaper grok-imagine-image", () => {
  expect(DEFAULT_IMAGE_MODEL).toBe("grok-imagine-image");
  expect(MAX_IMAGE_IDS).toBe(25);
});

test("visualMode defaults to image and respects VIDEO override", () => {
  expect(visualMode()).toBe("image");
  process.env.VISUAL_MODE = "video";
  expect(visualMode()).toBe("video");
  process.env.VISUAL_MODE = "IMAGE";
  expect(visualMode()).toBe("image");
});

test("IMAGE_ENABLED defaults true and can be killed", () => {
  expect(imageGenerationEnabled()).toBe(true);
  process.env.IMAGE_ENABLED = "0";
  expect(imageGenerationEnabled()).toBe(false);
  process.env.IMAGE_ENABLED = "true";
  expect(imageGenerationEnabled()).toBe(true);
});

test("buildImagePrompt helpers never call paid APIs", () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  buildImagePrompt(sceneTemplate(finding));
  expect(fetchMock).not.toHaveBeenCalled();
});
