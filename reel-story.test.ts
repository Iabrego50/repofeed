import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  cleanInsight,
  highlightParts,
  speakerChip,
  speakerFor,
  story,
  storyBeat,
} from "./src/lib/reel-story";

test("insight beat holds, then the quote beat starts", () => {
  expect(storyBeat(0, "A quote")).toBe("insight");
  expect(storyBeat(0.4, "A quote")).toBe("insight");
  expect(storyBeat(5 / 12, "A quote")).toBe("quote");
  expect(storyBeat(1, "A quote")).toBe("quote");
});

test("without a real quote the insight beat stays on screen", () => {
  expect(storyBeat(0.9, "")).toBe("insight");
});

test("sample snacks use the real title then a real curly quote", () => {
  const s = story({
    title: "Customers want to see the total cost earlier",
    topic: "Checkout",
    study: "Checkout interviews",
    detail:
      "“I knew what I’d pay every two weeks. I still had to ask what the couch would cost me in the end.”",
  });
  expect(s.insight).toBe("Customers want to see the total cost earlier");
  expect(s.isQuote).toBe(true);
  expect(s.quote).toContain("knew what I’d pay");
  expect(s.speaker).toBe("Participant");
  expect(s.speakerFallback).toBe(true);
  expect(storyBeat(0.2, s.quote)).toBe("insight");
  expect(storyBeat(0.6, s.quote)).toBe("quote");
});

test("speaker_type is used when a researcher set it", () => {
  const who = speakerFor({
    title: "x",
    topic: "Checkout",
    study: "Checkout interviews",
    detail: "“Hello.”",
    speaker_type: "First-time borrower",
  });
  expect(who).toEqual({ label: "First-time borrower", fallback: false });
});

test("never invents a quote when detail has none", () => {
  const s = story({
    title: "Define safety as freedom to be honest, struggle, skip, or stop",
    topic: "Users",
    study: "Psychological Safety",
    detail:
      "A participant is safe when they believe they can be honest, struggle, disagree, skip, or stop without embarrassment, penalty, or consequence.",
  });
  expect(s.quote).toBe("");
  expect(s.isQuote).toBe(false);
});

test("speaker falls back to Participant, not the topic", () => {
  const who = speakerFor({
    title: "x",
    topic: "Checkout",
    study: "Checkout interviews",
    detail: "“Hello.”",
  });
  expect(who).toEqual({ label: "Participant", fallback: true });
});

test("cleanInsight shortens long titles at a word boundary", () => {
  const long =
    "This is an unusually long insight title that should be trimmed carefully for the overlay";
  const cleaned = cleanInsight(long, 48);
  expect(cleaned.endsWith("…")).toBe(true);
  expect(cleaned.length).toBeLessThanOrEqual(49);
});

test("highlightParts picks one key word", () => {
  const hit = highlightParts("Close the study with care and dignity");
  expect(hit.highlight).toBe("dignity");
});

test("speakerChip shows the speaker type as written", () => {
  expect(speakerChip("Research participant")).toBe("Research participant");
  expect(speakerChip("")).toBe("Participant");
});

test("ReelStory keeps the insight visible on the quote beat", () => {
  const src = readFileSync("src/ReelStory.tsx", "utf8");
  expect(src).toContain("rsHeadline");
  expect(src).toContain("rsQuote");
  expect(src).toContain("rsSpeaker");
  expect(src).toContain("rsAnchor");
  expect(src).toContain("rsHit");
  expect(src).not.toContain("rsDash");
  expect(src).not.toContain("rsBeats");
});

test("feed slide uses Save, Heard this before, and the shared reading clock", () => {
  const slide = readFileSync("src/FeedSlide.tsx", "utf8");
  expect(slide).toContain("rfRail");
  expect(slide).toContain(">Save<");
  expect(slide).toContain("Heard this before");
  expect(slide).toContain('layout="rail"');
  expect(slide).toContain("rfCta");
  expect(slide).toContain("PLAYBACK_RATE");
  expect(slide).toContain("readingDuration(mediaSeconds, hasQuote)");
  expect(slide).toContain("duration={duration}");
  expect(slide).toContain("time / duration");
  expect(slide).not.toContain("playbackRate = 0.5");
  expect(slide).toContain("reelProgress");
  expect(slide).toContain("StillKenBurns");
  expect(slide).toContain("ReelStory");
  expect(slide).not.toContain("transport");
});

test("feed keeps streaming preload, tour info, and snap scroll", () => {
  const feed = readFileSync("src/Feed.tsx", "utf8");
  expect(feed).toContain("clipUrl");
  expect(feed).toContain("releaseClipUrls");
  expect(feed).toContain("useSnapFeedIndex");
  expect(feed).toContain("scrollTo");
  expect(feed).toContain("How Snap Snacks works");
  expect(feed).toContain("Tap Save on any reel");
});
