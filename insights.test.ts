import { describe, expect, test } from "vitest";
import {
  chunkText,
  clamp,
  dedupeInsights,
  normalizeInsight,
} from "./api/_lib/insights";
import { buildVideoPrompt } from "./api/_lib/video";
import { fallbackStoryboard, normalizeStoryboard } from "./api/_lib/storyboard";
import { fallbackStoryboard, split, withStoryboard } from "./src/data";

const sample = `Checkout interviews, March 2026
We spoke with 12 shoppers who used pay-over-time at furniture and electronics counters.

Finding: people understand the biweekly amount, but they cannot see the full cost until after approval. One shopper said, "I knew what I'd pay every two weeks. I still had to ask what the couch would cost me in the end."

Finding: payday timing changes whether a plan feels safe. "If it comes out on Friday, I know the money is there. Thursday makes me nervous."

Finding: store associates struggle to explain the product while a line is waiting. "I need a way to explain the difference in one sentence while someone is waiting in line."

Method note: sessions lasted 45 minutes and were recorded with consent.`;

describe("insight helpers", () => {
  test("clamps to schema limits", () => {
    expect(clamp("a".repeat(100), 90).length).toBeLessThanOrEqual(90);
  });

  test("chunks long research with overlap", () => {
    const chunks = chunkText("word ".repeat(4000));
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.length).toBeLessThanOrEqual(8);
  });

  test("normalizes and folds a supporting quote into detail", () => {
    const insight = normalizeInsight(
      {
        title: "Shoppers cannot see the full cost until after approval",
        topic: "Checkout",
        study: "Checkout interviews",
        detail: "The biweekly amount is clear, but the total is not.",
        quote: "I still had to ask what the couch would cost me in the end.",
      },
      { study: "Checkout interviews", topic: "Checkout" },
    );
    expect(insight?.detail).toContain("couch");
    expect(insight?.detail.length).toBeLessThanOrEqual(330);
  });

  test("dedupes near-duplicate findings", () => {
    const items = dedupeInsights([
      {
        title: "Payday timing shapes whether a plan feels safe",
        topic: "Payments",
        study: "Checkout interviews",
        detail: "Friday withdrawals feel safer than Thursday withdrawals.",
      },
      {
        title: "Payday timing shapes whether a plan feels safe",
        topic: "Payments",
        study: "Checkout interviews",
        detail: "Friday withdrawals feel safer than Thursday withdrawals for shoppers.",
      },
    ]);
    expect(items).toHaveLength(1);
  });

  test("old splitter still produces raw excerpts for comparison", () => {
    const before = split(sample, "Checkout interviews", "Checkout");
    expect(before.length).toBeGreaterThan(3);
    expect(before[0].title.length).toBeGreaterThan(0);
  });
});

test("video prompt stays a silent plate", () => {
  const prompt = buildVideoPrompt({
    title: "Shoppers want the total cost earlier",
    topic: "Checkout",
    detail: "People know the biweekly amount but not the full price.",
    scene: "A shopper at a furniture counter turns a receipt over looking for the total.",
  });
  expect(prompt).toMatch(/no on-screen text/i);
  expect(prompt).toMatch(/furniture counter/);
});

test("fallback storyboard stays visual and prefers animation for abstract findings", () => {
  const board = fallbackStoryboard({
    title: "Use a five-beat structure to show the decision path",
    topic: "Strategy",
    detail: "A practical business story should move through status quo, tension, insight, choice, and stakes.",
  });
  expect(board.mode).toBe("animation");
  expect(board.beats.length).toBeGreaterThan(1);
  expect(board.beats.every((beat) => beat.motif && !("text" in beat))).toBe(true);
});

test("viewer fallback replaces stored text storyboards", () => {
  const hybrid = fallbackStoryboard({
    title: "Specific details make stories more memorable and defensible",
    topic: "Strategy",
    detail: "If a readout feels forgettable, the likely problem is that it lacks one person, one moment, or one number.",
    media: true,
  });
  expect(hybrid.mode).toBe("hybrid");
  const animated = withStoryboard({
    id: "older",
    title: "Belmont is the foundation of formal research ethics",
    topic: "Users",
    study: "Participant Psychological Safety",
    detail: "Belmont is the foundation of formal research ethics: respect for persons, beneficence, and justice.",
    live: true,
    art: 0,
    duration: 5,
    media: false,
    storyboard: {
      mode: "hybrid",
      scene: "old",
      beats: [{ at: 0, type: "kinetic", text: "Belmont is the foundation of formal research ethics" }],
    },
  });
  expect(animated.storyboard?.mode).toBe("animation");
  expect(animated.storyboard?.beats.every((beat) => !beat.text)).toBe(true);
  expect(animated.duration).toBe(12);
});

test("storyboard normalizer drops text beats", () => {
  const fallback = fallbackStoryboard({
    title: "Lead with the answer",
    topic: "Strategy",
    detail: "Start with the finding.",
  });
  const board = normalizeStoryboard(
    {
      mode: "hybrid",
      scene: "A presenter opens with the decision.",
      beats: [{ at: 0, type: "kinetic", text: "Lead with the answer" } as never],
    },
    fallback,
  );
  expect(board.beats).toEqual(fallback.beats);
});
