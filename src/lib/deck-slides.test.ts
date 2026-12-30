import { expect, test } from "vitest";
import { seed } from "../data";
import {
  deckPlan,
  estimateLines,
  groupCardsByStudy,
  insightNotes,
} from "./deck-slides";
import { exportCard } from "./export-reel";

const cards = seed.map((item) => exportCard(item));

test("deck plan groups insights under study dividers and keeps the readout frame", () => {
  const slides = deckPlan(
    "Board readout",
    cards.slice(0, 3),
    "December 30, 2026",
  );
  expect(slides.map((slide) => slide.kind)).toEqual([
    "title",
    "summary",
    "section",
    "insight",
    "section",
    "insight",
    "section",
    "insight",
    "quotes",
    "next",
    "appendix",
  ]);
  expect(slides[0]).toMatchObject({
    kind: "title",
    title: "Board readout",
    subtitle: "UX research readout",
    date: "December 30, 2026",
  });
  expect(slides.at(-1)).toMatchObject({
    kind: "appendix",
    reelCount: 3,
  });
});

test("one reel still produces the full professional frame", () => {
  const slides = deckPlan(
    "One finding",
    cards.slice(0, 1),
    "December 30, 2026",
  );
  expect(slides.map((slide) => slide.kind)).toEqual([
    "title",
    "summary",
    "section",
    "insight",
    "quotes",
    "next",
    "appendix",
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

test("long headlines wrap onto more than one estimated line", () => {
  expect(estimateLines("Short headline", 7, 36)).toBe(1);
  expect(
    estimateLines(
      "Customers still cannot tell the full repayment total until the very last checkout step",
      7,
      28,
    ),
  ).toBeGreaterThan(1);
});

test("insight notes keep the full detail and quote", () => {
  const card = exportCard(seed[0]);
  const notes = insightNotes(card);
  expect(notes).toContain(card.headline);
  expect(notes).toContain(card.insight);
  expect(notes).toContain(card.quote);
  expect(notes).toContain("Participant");
});
