import type { ExportCard } from "./export-reel";
import { highlightParts } from "./reel-story";

export const DECK_LAYOUT = {
  width: 13.333,
  height: 7.5,
  margin: 0.5,
  imageWidth: 5.333,
} as const;

export const DECK_FONT = "Calibri";

export type DeckStudyGroup = {
  study: string;
  studyBg: string;
  studyFg: string;
  cards: ExportCard[];
};

export type TitleSlide = {
  kind: "title";
  number: number;
  title: string;
  subtitle: string;
  date: string;
  studies: string[];
};

export type SummarySlide = {
  kind: "summary";
  number: number;
  insights: { headline: string; study: string }[];
  reelCount: number;
  studyCount: number;
  quoteCount: number;
};

export type SectionSlide = {
  kind: "section";
  number: number;
  study: string;
  studyBg: string;
  studyFg: string;
  reelCount: number;
  sectionIndex: number;
  sectionCount: number;
};

export type InsightSlide = {
  kind: "insight";
  number: number;
  card: ExportCard;
  insightIndex: number;
};

export type QuoteWallSlide = {
  kind: "quotes";
  number: number;
  quotes: ExportCard[];
};

export type NextStepsSlide = {
  kind: "next";
  number: number;
};

export type AppendixSlide = {
  kind: "appendix";
  number: number;
  date: string;
  reelCount: number;
  studies: { name: string; count: number }[];
};

export type DeckSlide =
  | TitleSlide
  | SummarySlide
  | SectionSlide
  | InsightSlide
  | QuoteWallSlide
  | NextStepsSlide
  | AppendixSlide;

export const NEXT_STEP_PROMPTS = [
  { prompt: "Add recommendation", meta: "Owner / Target date" },
  { prompt: "Add recommendation", meta: "Owner / Target date" },
  { prompt: "Add recommendation", meta: "Owner / Target date" },
] as const;

/** Readable export date, e.g. December 30, 2026. */
export function formatDeckDate(date = new Date()) {
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function hexColor(value: string) {
  return value.replace("#", "").toUpperCase();
}

/** Group reels by study, keeping first-seen study order and in-study deck order. */
export function groupCardsByStudy(cards: ExportCard[]): DeckStudyGroup[] {
  const order: string[] = [];
  const groups = new Map<string, ExportCard[]>();
  for (const card of cards) {
    const study = card.study.trim() || "Study";
    const list = groups.get(study);
    if (list) list.push(card);
    else {
      groups.set(study, [card]);
      order.push(study);
    }
  }
  return order.map((study) => {
    const group = groups.get(study) ?? [];
    return {
      study,
      studyBg: group[0]?.studyBg ?? "#3D5CCF",
      studyFg: group[0]?.studyFg ?? "#FFFFFF",
      cards: group,
    };
  });
}

/** Rough wrapped-line count so quote blocks can sit under the headline. */
export function estimateLines(text: string, widthIn: number, fontPt: number) {
  const charsPerLine = Math.max(
    10,
    Math.floor((widthIn * 72) / (fontPt * 0.5)),
  );
  return Math.max(1, Math.ceil(text.trim().length / charsPerLine));
}

export function textBlockHeight(lines: number, fontPt: number, leading = 1.22) {
  return (Math.max(1, lines) * fontPt * leading) / 72;
}

/** Headline size that stays in the 32–40pt scale until a long line must shrink. */
export function headlinePointSize(headline: string, hasImage: boolean) {
  const n = headline.trim().length;
  if (hasImage) {
    if (n > 96) return 26;
    if (n > 78) return 28;
    if (n > 58) return 32;
    if (n > 40) return 34;
    return 36;
  }
  if (n > 110) return 28;
  if (n > 86) return 32;
  if (n > 60) return 36;
  return 40;
}

export function titlePointSize(title: string) {
  const n = title.trim().length;
  if (n > 70) return 28;
  if (n > 48) return 32;
  if (n > 32) return 36;
  return 40;
}

export function studyPointSize(study: string) {
  const n = study.trim().length;
  if (n > 64) return 26;
  if (n > 42) return 32;
  if (n > 28) return 36;
  return 40;
}

export function insightNotes(card: ExportCard) {
  const lines = [
    card.headline.trim(),
    "",
    "Insight detail",
    card.insight.trim() || card.headline.trim(),
  ];
  if (card.quote.trim()) {
    lines.push("", "Quote", "“" + card.quote.trim() + "”");
    const attribution = [card.speaker, card.study].filter(Boolean).join(" · ");
    if (attribution) lines.push(attribution);
  }
  return lines.join("\n");
}

export function highlightRuns(headline: string) {
  return highlightParts(headline);
}

/**
 * Full readout order: title, summary, study sections with insight slides,
 * quote wall, editable next-step prompts, then the source appendix.
 */
export function deckPlan(
  title: string,
  cards: ExportCard[],
  date = formatDeckDate(),
): DeckSlide[] {
  const groups = groupCardsByStudy(cards);
  const studies = groups.map((group) => group.study);
  const quotes = cards.filter((card) => card.quote.trim());
  const summaryInsights = cards
    .slice(0, Math.min(5, cards.length))
    .map((card) => ({
      headline: card.headline,
      study: card.study,
    }));
  const slides: DeckSlide[] = [];
  const push = (slide: DeckSlide) => {
    slides.push(slide);
  };

  push({
    kind: "title",
    number: 0,
    title: title.trim() || "Research deck",
    subtitle: "UX research readout",
    date,
    studies,
  });
  push({
    kind: "summary",
    number: 0,
    insights: summaryInsights,
    reelCount: cards.length,
    studyCount: groups.length,
    quoteCount: quotes.length,
  });

  let insightIndex = 0;
  groups.forEach((group, index) => {
    push({
      kind: "section",
      number: 0,
      study: group.study,
      studyBg: group.studyBg,
      studyFg: group.studyFg,
      reelCount: group.cards.length,
      sectionIndex: index + 1,
      sectionCount: groups.length,
    });
    for (const card of group.cards) {
      insightIndex += 1;
      push({
        kind: "insight",
        number: 0,
        card,
        insightIndex,
      });
    }
  });

  push({ kind: "quotes", number: 0, quotes });
  push({ kind: "next", number: 0 });
  push({
    kind: "appendix",
    number: 0,
    date,
    reelCount: cards.length,
    studies: groups.map((group) => ({
      name: group.study,
      count: group.cards.length,
    })),
  });

  return slides.map((slide, index) => ({ ...slide, number: index + 1 }));
}
