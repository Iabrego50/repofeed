import { expect, test } from "vitest";
import { seed } from "../data";
import {
  balanceHeadline,
  deckPlan,
  evidenceTiles,
  glanceChart,
  glanceTiles,
  groupCardsByStudy,
  insightNotes,
  primaryEvidence,
  reactionParts,
  soWhatLine,
} from "./deck-slides";
import { photoForReel } from "./deck-photos";
import { exportCard } from "./export-reel";
import type { ReelStats } from "./deck-engagement";

const cards = seed.map((item) => exportCard(item));

function withStats(
  card: ReturnType<typeof exportCard>,
  stats: Partial<ReelStats>,
) {
  return {
    ...card,
    heardScope: "team" as const,
    saveScope: "account" as const,
    stats: {
      saves: 0,
      heard: 0,
      comments: 0,
      agree: 0,
      surprised: 0,
      pushBack: 0,
      questions: 0,
      actions: 0,
      notes: 0,
      ...stats,
    },
  };
}

test("deck plan skips one-reel dividers and adds glance, quotes, sources, and a close", () => {
  const slides = deckPlan(
    "Board readout",
    cards.slice(0, 3),
    "December 30, 2026",
  );
  expect(slides.map((slide) => slide.kind)).toEqual([
    "title",
    "summary",
    "glance",
    "insight",
    "insight",
    "insight",
    "quotes",
    "next",
    "appendix",
    "close",
  ]);
  expect(slides[0]).toMatchObject({
    kind: "title",
    title: "Board readout",
    subtitle: "UX research readout",
    date: "December 30, 2026",
  });
  expect(slides.at(-2)).toMatchObject({
    kind: "appendix",
    reelCount: 3,
  });
  expect(slides.at(-1)).toMatchObject({
    kind: "close",
    photo: { id: "research-wall" },
  });
});

test("a study with two reels gets a divider, and signal strength appears only with counts", () => {
  const pair = [
    exportCard({ ...seed[0], id: "a", study: "Checkout interviews" }),
    exportCard({ ...seed[2], id: "c", study: "Checkout interviews" }),
  ];
  expect(deckPlan("Pair", pair).map((slide) => slide.kind)).toEqual([
    "title",
    "summary",
    "glance",
    "section",
    "insight",
    "insight",
    "quotes",
    "next",
    "appendix",
    "close",
  ]);
  const divider = deckPlan("Pair", pair).find((slide) => slide.kind === "section");
  expect(divider).toMatchObject({
    kind: "section",
    headlines: pair.map((card) => card.headline),
    quotes: pair.map((card) => card.quote),
  });
  expect(deckPlan("One", cards.slice(0, 1)).map((slide) => slide.kind)).toEqual([
    "title",
    "summary",
    "glance",
    "insight",
    "quotes",
    "next",
    "appendix",
    "close",
  ]);
  const ranked = [
    withStats(cards[0], { heard: 4, agree: 2 }),
    withStats(cards[1], { heard: 9, agree: 1 }),
    withStats(cards[2], { heard: 3, agree: 3 }),
  ];
  expect(deckPlan("Ranked", ranked).map((slide) => slide.kind)).toContain("signal");
  expect(
    deckPlan("One ranked", [withStats(cards[0], { heard: 4, agree: 2 })]).map(
      (slide) => slide.kind,
    ),
  ).not.toContain("signal");
  const signal = deckPlan("Ranked", ranked).find((slide) => slide.kind === "signal");
  expect(signal?.kind === "signal" && signal.rows.map((row) => row.score)).toEqual([
    10, 6, 6,
  ]);
});

test("study grouping keeps first-seen order", () => {
  const mixed = [
    exportCard({ ...seed[0], id: "a", study: "Checkout interviews" }),
    exportCard({ ...seed[1], id: "b", study: "Payment preferences" }),
    exportCard({ ...seed[2], id: "c", study: "Checkout interviews" }),
  ];
  expect(groupCardsByStudy(mixed).map((group) => group.study)).toEqual([
    "Checkout interviews",
    "Payment preferences",
  ]);
  expect(groupCardsByStudy(mixed)[0].cards.map((card) => card.id)).toEqual([
    "a",
    "c",
  ]);
});

test("zero engagement is omitted and a real count is kept", () => {
  const quiet = withStats(cards[0], {});
  expect(evidenceTiles(quiet)).toEqual([]);
  expect(glanceTiles([quiet]).map((tile) => tile.key)).toEqual([
    "reels",
    "studies",
    "quotes",
    "speakers",
  ]);
  const lively = withStats(cards[0], { heard: 4, saves: 2, agree: 3 });
  expect(evidenceTiles(lively).map((tile) => tile.key)).toEqual([
    "heard",
    "saves",
    "agree",
  ]);
  expect(primaryEvidence(lively).map((tile) => tile.key)).toEqual([
    "heard",
    "saves",
  ]);
  expect(reactionParts(lively).map((part) => part.key)).toEqual(["agree"]);
  expect(glanceChart([lively])?.labels).toEqual([
    "Heard before",
    "Saves",
    "Agree",
  ]);
  expect(glanceChart([lively])?.series[0]?.values).toEqual([4, 2, 3]);
});

test("comment type charts omit missing sources and zero counts", () => {
  const partial = withStats(cards[0], { questions: 2, notes: 1 });
  partial.stats.actions = null;
  expect(glanceChart([partial, withStats(cards[1], { questions: 1 })])).toEqual(
    expect.objectContaining({ title: "Reels by study" }),
  );
  const typed = [
    withStats(cards[0], { questions: 2, actions: 0, notes: 1 }),
    withStats(cards[1], { questions: 1, actions: 0, notes: 0 }),
  ];
  expect(glanceChart(typed)).toMatchObject({
    title: "Comment types",
    labels: ["Question", "Note"],
    series: [{ name: "Comments", values: [3, 1] }],
  });
});

test("a sparse saves chart uses deck totals instead of zero bars", () => {
  const sparse = [
    withStats(cards[0], { comments: 2, agree: 1 }),
    withStats(cards[1], { saves: 1 }),
    withStats(cards[2], {}),
  ];
  expect(glanceChart(sparse)).toMatchObject({
    title: "Engagement across these reels",
    labels: ["Your saves", "Comments", "Agree"],
    series: [{ name: "Count", values: [1, 2, 1] }],
  });
});

test("complete heard and save counts still chart by insight", () => {
  const full = [
    withStats(cards[0], { heard: 4, saves: 2 }),
    withStats(cards[1], { heard: 3, saves: 1 }),
  ];
  expect(glanceChart(full)).toMatchObject({
    title: "Engagement by insight",
    series: [
      { name: "Heard this before", values: [4, 3] },
      { name: "Your saves", values: [2, 1] },
    ],
    labels: [
      "01  " + cards[0].headline,
      "02  " + cards[1].headline,
    ],
  });
});

test("reel photos follow study keywords and stay stable", () => {
  const checkout = photoForReel({
    id: "sample0",
    topic: "Checkout",
    study: "Checkout interviews",
    headline: "Customers want to see the total cost earlier",
  });
  const again = photoForReel({
    id: "sample0",
    topic: "Checkout",
    study: "Checkout interviews",
    headline: "Customers want to see the total cost earlier",
  });
  expect(checkout.id).toBe(again.id);
  expect(["phone-checkout", "phone-terminal"]).toContain(checkout.id);
  expect(
    photoForReel({
      id: "sample1",
      topic: "Payments",
      study: "Payment preferences",
      headline: "Payday shapes the payment schedule",
    }).id,
  ).toMatch(/receipts|card-terminal/);
  const plan = deckPlan("Board readout", cards.slice(0, 3));
  expect(plan[0]).toMatchObject({ kind: "title", photo: { id: "workshop-table" } });
  expect(
    photoForReel({
      id: "long-1",
      topic: "Checkout interviews",
      study: "Checkout interviews",
      headline:
        "Customers still cannot tell the full repayment total until the very last checkout step",
    }).id,
  ).toMatch(/phone-checkout|phone-terminal/);
  expect(
    photoForReel({
      id: "support-1",
      topic: "Support",
      study: "Support diary study",
      headline: "A reminder can prevent a support call",
    }).id,
  ).toMatch(/research-wall|workshop-notes/);
  const insight = plan.find((slide) => slide.kind === "insight");
  expect(insight?.kind === "insight" && insight.photo.src.startsWith("/deck-photos/")).toBe(
    true,
  );
});

test("a so-what line is written only from counts on the reel", () => {
  expect(soWhatLine(cards[0], cards.slice(0, 3))).toBe("");
  const ranked = cards.slice(0, 3).map((card, index) =>
    withStats(card, { heard: 4 - index, agree: 2 }),
  );
  expect(soWhatLine(ranked[0], ranked)).toBe("Strongest signal in this deck.");
  const quiet = withStats(cards[0], {});
  expect(soWhatLine(quiet, [quiet])).toBe("");
  const lively = withStats(cards[0], { agree: 4, pushBack: 1 });
  expect(soWhatLine(lively, [lively])).toBe("");
  const contested = withStats(cards[0], { agree: 1, pushBack: 3 });
  expect(soWhatLine(contested, [contested])).toBe(
    "Push back is higher than agree on this reel.",
  );
});

test("a deck does not reuse the same study photo on consecutive checkout reels", () => {
  const pair = [
    exportCard({ ...seed[0], id: "checkout-a", study: "Checkout interviews", topic: "Checkout" }),
    exportCard({ ...seed[1], id: "checkout-b", study: "Checkout interviews", topic: "Checkout" }),
  ];
  const photos = deckPlan("Pair", pair)
    .filter((slide) => slide.kind === "insight")
    .map((slide) => (slide.kind === "insight" ? slide.photo.id : ""));
  expect(new Set(photos).size).toBe(photos.length);
  expect(
    photoForReel({
      id: "merchant-1",
      topic: "Checkout",
      study: "Merchant interviews",
      headline: "Store associates need simpler language",
    }).id,
  ).toMatch(/tech-store|phone-checkout|card-terminal/);
});

test("headline balancing keeps a short last word with the line before it", () => {
  const lines = balanceHeadline(
    "Customers want to see the total cost earlier",
    3.2,
    28,
  );
  expect(lines.at(-1)?.split(" ").length).toBeGreaterThan(1);
  expect(lines.join(" ")).toBe("Customers want to see the total cost earlier");
});

test("insight notes keep the full detail and quote", () => {
  const card = exportCard(seed[0]);
  const notes = insightNotes(card);
  expect(notes).toContain(card.headline);
  expect(notes).toContain(card.insight);
  expect(notes).toContain(card.quote);
  expect(notes).toContain("Participant");
});
