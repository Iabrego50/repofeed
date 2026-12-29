import { test, expect } from "vitest";
import {
  shouldAutoAdvance,
  dwellMsForText,
} from "./src/lib/reel-advance";
import { parseRichText, teaser, titleTokens } from "./src/lib/reel-text";
import { REEL_PLAYBACK_RATE } from "./src/lib/playback";
import { readFileSync } from "node:fs";

test("half-speed constant is 50%", () => {
  expect(REEL_PLAYBACK_RATE).toBe(0.5);
});

test("feed applies half-speed and drops loop for auto-advance", () => {
  const feed = readFileSync("src/Feed.tsx", "utf8");
  expect(feed).toContain("applyHalfSpeed");
  expect(feed).toContain("shouldAutoAdvance");
  expect(feed).toContain("onEnded");
  expect(feed).not.toMatch(/<video[^>]*\bloop\b/);
  expect(feed).toContain("ReelCopy");
});

test("auto-advance is blocked while text is expanded", () => {
  expect(
    shouldAutoAdvance({
      expanded: true,
      modal: "",
      foreground: true,
      hasNext: true,
    }),
  ).toBe(false);
});

test("auto-advance is blocked while discussion, tour, or a dialog is open", () => {
  for (const modal of ["comments", "tour", "detail", "search"]) {
    expect(
      shouldAutoAdvance({
        expanded: false,
        modal,
        foreground: true,
        hasNext: true,
      }),
      modal,
    ).toBe(false);
  }
});

test("auto-advance is blocked when the tab is hidden", () => {
  expect(
    shouldAutoAdvance({
      expanded: false,
      modal: "",
      foreground: false,
      hasNext: true,
    }),
  ).toBe(false);
});

test("auto-advance is blocked on the last reel", () => {
  expect(
    shouldAutoAdvance({
      expanded: false,
      modal: "",
      foreground: true,
      hasNext: false,
    }),
  ).toBe(false);
});

test("auto-advance runs when the viewer is free", () => {
  expect(
    shouldAutoAdvance({
      expanded: false,
      modal: "",
      foreground: true,
      hasNext: true,
    }),
  ).toBe(true);
});

test("dwell scales with text length and stays in a sensible range", () => {
  const short = dwellMsForText("Short finding.");
  const long = dwellMsForText(
    "A longer research insight with many words about checkout friction, payment timing, and what customers said in interviews across several sessions.",
  );
  expect(short).toBeGreaterThanOrEqual(4500);
  expect(short).toBeLessThan(long);
  expect(long).toBeLessThanOrEqual(14000);
});

test("rich text marks asterisks and quotes as emphasized", () => {
  const parts = parseRichText('Try *earlier* pricing “I still had to ask.”');
  expect(parts.some((p) => p.em && p.text === "earlier")).toBe(true);
  expect(parts.some((p) => p.em && p.text.includes("still had to ask"))).toBe(
    true,
  );
});

test("title tokens highlight words shared with the detail", () => {
  const tokens = titleTokens(
    "Customers want to see the total cost earlier",
    "“I still had to ask what the couch would cost me in the end.”",
  );
  expect(tokens.some((t) => t.em && /cost/i.test(t.word))).toBe(true);
});

test("teaser truncates long detail without duplicating the title", () => {
  expect(teaser("Same", "Same")).toBe("");
  const long =
    "“When the text says the date and amount, I don’t need to call to check, because everything is already clear.”";
  const short = teaser(long, "A reminder can prevent a support call", 60);
  expect(short.endsWith("…")).toBe(true);
  expect(short.length).toBeLessThan(long.length);
});
