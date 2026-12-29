import { describe, expect, test } from "vitest";
import {
  chunkText,
  clamp,
  dedupeInsights,
  normalizeInsight,
} from "./api/_lib/insights";
import { buildVideoPrompt } from "./api/_lib/video";
import { split } from "./src/data";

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

test("video prompt stays a silent plate matched to the finding", () => {
  const prompt = buildVideoPrompt({
    title: "Shoppers want the total cost earlier",
    topic: "Checkout",
    detail: "People know the biweekly amount but not the full price.",
  });
  expect(prompt).toMatch(/no on-screen text/i);
  expect(prompt).toMatch(/Shoppers want the total cost earlier/);
  expect(prompt).toMatch(/biweekly amount/);
});
