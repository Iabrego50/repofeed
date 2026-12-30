import type { EngagementScope, ReelStats } from "./deck-engagement";
import {
  photoForReel,
  titlePhoto,
  type DeckPhoto,
} from "./deck-photos";
import type { ExportCard } from "./export-reel";
import { highlightParts } from "./reel-story";

export const DECK_LAYOUT = {
  width: 13.333,
  height: 7.5,
  margin: 0.5,
  columns: 12,
  gutter: 0.12,
} as const;

export const DECK_FONT = "Calibri";

const CONTENT_W = DECK_LAYOUT.width - DECK_LAYOUT.margin * 2;
const COL_W =
  (CONTENT_W - DECK_LAYOUT.gutter * (DECK_LAYOUT.columns - 1)) /
  DECK_LAYOUT.columns;

/** Left edge of a 0-based grid column. */
export function gridX(column: number) {
  return DECK_LAYOUT.margin + column * (COL_W + DECK_LAYOUT.gutter);
}

/** Width of a span of grid columns, including the gutters between them. */
export function gridW(span: number) {
  return span * COL_W + Math.max(0, span - 1) * DECK_LAYOUT.gutter;
}

export type StudyRef = {
  name: string;
  bg: string;
  fg: string;
};

export type DeckStudyGroup = {
  study: string;
  studyBg: string;
  studyFg: string;
  cards: ExportCard[];
};

export type MetricTile = {
  key: string;
  value: number;
  label: string;
};

export type ChartSeries = {
  name: string;
  values: number[];
};

export type GlanceChart = {
  title: string;
  labels: string[];
  series: ChartSeries[];
};

export type EvidenceTile = {
  key: string;
  value: number;
  label: string;
};

export type TitleSlide = {
  kind: "title";
  number: number;
  title: string;
  subtitle: string;
  date: string;
  studies: StudyRef[];
  photo: DeckPhoto;
};

export type SummarySlide = {
  kind: "summary";
  number: number;
  insights: {
    headline: string;
    quote: string;
    speaker: string;
    study: string;
    studyBg: string;
    studyFg: string;
    evidence: EvidenceTile[];
  }[];
};

export type GlanceSlide = {
  kind: "glance";
  number: number;
  tiles: MetricTile[];
  chart: GlanceChart | null;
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
  headlines: string[];
  quotes: string[];
  photo: DeckPhoto;
};

export type InsightSlide = {
  kind: "insight";
  number: number;
  card: ExportCard;
  insightIndex: number;
  layout: 0 | 1 | 2;
  evidence: EvidenceTile[];
  photo: DeckPhoto;
};

export type QuoteWallSlide = {
  kind: "quotes";
  number: number;
  quotes: ExportCard[];
};

export type ThemesSlide = {
  kind: "themes";
  number: number;
  groups: {
    study: string;
    studyBg: string;
    studyFg: string;
    headlines: string[];
    quotes: string[];
    speakers: string[];
  }[];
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
  sources: { headline: string; quote: string; study: string; studyBg: string }[];
  heardScope: EngagementScope;
  saveScope: EngagementScope;
  photoIds: string[];
};

export type DeckSlide =
  | TitleSlide
  | SummarySlide
  | GlanceSlide
  | SectionSlide
  | InsightSlide
  | QuoteWallSlide
  | ThemesSlide
  | NextStepsSlide
  | AppendixSlide;

export const NEXT_STEP_PROMPTS = [
  { step: "Add recommendation", owner: "Add owner", due: "Add due date" },
  { step: "Add recommendation", owner: "Add owner", due: "Add due date" },
  { step: "Add recommendation", owner: "Add owner", due: "Add due date" },
  { step: "Add recommendation", owner: "Add owner", due: "Add due date" },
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
export function headlinePointSize(headline: string) {
  const n = headline.trim().length;
  if (n > 120) return 24;
  if (n > 96) return 26;
  if (n > 78) return 28;
  if (n > 58) return 32;
  if (n > 40) return 34;
  return 36;
}

export function titlePointSize(title: string) {
  const n = title.trim().length;
  if (n > 70) return 28;
  if (n > 48) return 32;
  if (n > 32) return 40;
  return 46;
}

export function studyPointSize(study: string) {
  const n = study.trim().length;
  if (n > 64) return 26;
  if (n > 42) return 32;
  if (n > 28) return 36;
  return 40;
}

function known(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Sum a stat across cards. Null when any selected reel is missing that source. */
export function sumStat(
  cards: ExportCard[],
  key: keyof ReelStats,
): number | null {
  if (!cards.length) return null;
  let total = 0;
  for (const card of cards) {
    const value = card.stats?.[key];
    if (!known(value)) return null;
    total += value;
  }
  return total;
}

function positive(value: number | null): value is number {
  return value != null && value > 0;
}

export function speakerTypeCount(cards: ExportCard[]) {
  const types = new Set(
    cards.map((card) => card.speaker.trim()).filter(Boolean),
  );
  return types.size;
}

export function heardLabel(scope: EngagementScope | undefined) {
  return scope === "team" ? "Heard this before" : "Your heard marks";
}

export function saveLabel(scope: EngagementScope | undefined) {
  return scope === "team" ? "Saves" : "Your saves";
}

/** Evidence tiles for one reel. Zero and missing counts are omitted. */
export function evidenceTiles(card: ExportCard): EvidenceTile[] {
  const stats = card.stats;
  if (!stats) return [];
  const tiles: EvidenceTile[] = [];
  const add = (key: keyof ReelStats, label: string) => {
    const value = stats[key];
    if (positive(value ?? null)) tiles.push({ key, value: value as number, label });
  };
  add("heard", heardLabel(card.heardScope));
  add("saves", saveLabel(card.saveScope));
  add("comments", "Comments");
  add("agree", "Agree");
  add("surprised", "Surprised");
  add("pushBack", "Push back");
  return tiles;
}

export function glanceTiles(cards: ExportCard[]): MetricTile[] {
  const groups = groupCardsByStudy(cards);
  const quotes = cards.filter((card) => card.quote.trim()).length;
  const speakers = speakerTypeCount(cards);
  const tiles: MetricTile[] = [
    {
      key: "reels",
      value: cards.length,
      label: cards.length === 1 ? "Reel" : "Reels",
    },
    {
      key: "studies",
      value: groups.length,
      label: groups.length === 1 ? "Study" : "Studies",
    },
  ];
  if (quotes > 0) {
    tiles.push({
      key: "quotes",
      value: quotes,
      label: quotes === 1 ? "Quote" : "Quotes",
    });
  }
  const heard = sumStat(cards, "heard");
  const saves = sumStat(cards, "saves");
  const comments = sumStat(cards, "comments");
  if (positive(heard)) {
    tiles.push({
      key: "heard",
      value: heard,
      label: heardLabel(cards[0]?.heardScope),
    });
  }
  if (positive(saves)) {
    tiles.push({
      key: "saves",
      value: saves,
      label: saveLabel(cards[0]?.saveScope),
    });
  }
  if (positive(comments)) {
    tiles.push({ key: "comments", value: comments, label: "Comments" });
  }
  if (speakers > 0) {
    tiles.push({
      key: "speakers",
      value: speakers,
      label: speakers === 1 ? "Speaker type" : "Speaker types",
    });
  }
  return tiles;
}

function shortLabel(_headline: string, index: number) {
  return String(index + 1).padStart(2, "0");
}

function seriesIfAny(
  cards: ExportCard[],
  key: keyof ReelStats,
  name: string,
): ChartSeries | null {
  const values = cards.map((card) => card.stats?.[key]);
  if (values.some((value) => !known(value))) return null;
  const counts = values as number[];
  if (!counts.some((value) => value > 0)) return null;
  return { name, values: counts };
}

/** A per-insight series is charted only when every selected reel has a real count. */
function completeSeries(series: ChartSeries | null): ChartSeries | null {
  if (!series || series.values.some((value) => value <= 0)) return null;
  return series;
}

/** Deck totals, used when a per-insight series would have to plot a zero. */
function engagementTotalsChart(cards: ExportCard[]): GlanceChart | null {
  const pairs: [string, number | null][] = [
    [heardLabel(cards[0]?.heardScope), sumStat(cards, "heard")],
    [saveLabel(cards[0]?.saveScope), sumStat(cards, "saves")],
    ["Comments", sumStat(cards, "comments")],
    ["Agree", sumStat(cards, "agree")],
    ["Surprised", sumStat(cards, "surprised")],
    ["Push back", sumStat(cards, "pushBack")],
  ];
  const shown = pairs.filter(
    (pair): pair is [string, number] => known(pair[1]) && pair[1] > 0,
  );
  if (shown.length < 2) return null;
  return {
    title: "Engagement across these reels",
    labels: shown.map(([label]) => label),
    series: [{ name: "Count", values: shown.map(([, value]) => value) }],
  };
}

/**
 * Chart the engagement the selected reels actually have.
 * Falls back to reels-by-study, which is always known from the deck itself.
 */
export function glanceChart(cards: ExportCard[]): GlanceChart | null {
  if (!cards.length) return null;
  if (cards.length === 1) {
    const card = cards[0];
    const stats = card.stats;
    if (stats) {
      const pairs: [string, number | null | undefined][] = [
        [heardLabel(card.heardScope), stats.heard],
        [saveLabel(card.saveScope), stats.saves],
        ["Comments", stats.comments],
        ["Agree", stats.agree],
        ["Surprised", stats.surprised],
        ["Push back", stats.pushBack],
      ];
      const shown = pairs.filter(
        (pair): pair is [string, number] => known(pair[1]) && pair[1] > 0,
      );
      if (shown.length >= 2) {
        return {
          title: "Engagement on this reel",
          labels: shown.map(([label]) => label),
          series: [{ name: "Count", values: shown.map(([, value]) => value) }],
        };
      }
    }
  }
  const labels = cards.map((card, index) => shortLabel(card.headline, index));
  const heard = completeSeries(
    seriesIfAny(cards, "heard", heardLabel(cards[0]?.heardScope)),
  );
  const saves = completeSeries(
    seriesIfAny(cards, "saves", saveLabel(cards[0]?.saveScope)),
  );
  if (heard || saves) {
    return {
      title: "Engagement by insight",
      labels,
      series: [heard, saves].filter((item): item is ChartSeries => Boolean(item)),
    };
  }
  const totals = engagementTotalsChart(cards);
  if (totals) return totals;
  const reactions = [
    completeSeries(seriesIfAny(cards, "agree", "Agree")),
    completeSeries(seriesIfAny(cards, "surprised", "Surprised")),
    completeSeries(seriesIfAny(cards, "pushBack", "Push back")),
  ].filter((series): series is ChartSeries => Boolean(series));
  if (reactions.length) {
    return {
      title: "Reactions by insight",
      labels,
      series: reactions,
    };
  }
  const questions = sumStat(cards, "questions");
  const actions = sumStat(cards, "actions");
  const notes = sumStat(cards, "notes");
  if (
    known(questions) &&
    known(actions) &&
    known(notes) &&
    (questions > 0 || actions > 0 || notes > 0)
  ) {
    const pairs = (
      [
        ["Question", questions],
        ["Action", actions],
        ["Note", notes],
      ] as [string, number][]
    ).filter((pair) => pair[1] > 0);
    return {
      title: "Comment types",
      labels: pairs.map(([label]) => label),
      series: [
        {
          name: "Comments",
          values: pairs.map(([, value]) => value),
        },
      ],
    };
  }
  const comments = completeSeries(seriesIfAny(cards, "comments", "Comments"));
  if (comments) {
    return {
      title: "Comments by insight",
      labels,
      series: [comments],
    };
  }
  const groups = groupCardsByStudy(cards);
  if (!groups.length) return null;
  return {
    title: "Reels by study",
    labels: groups.map((group) =>
      group.study.length > 28
        ? group.study.slice(0, 26).trim() + "…"
        : group.study,
    ),
    series: [{ name: "Reels", values: groups.map((group) => group.cards.length) }],
  };
}

export function insightNotes(card: ExportCard, sample = false) {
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
  const evidence = evidenceTiles(card);
  if (evidence.length) {
    lines.push(
      "",
      "Engagement",
      evidence.map((tile) => tile.label + " " + tile.value).join(" · "),
    );
  }
  if (sample) {
    lines.push("", "Sample engagement figures for this artifact deck.");
  }
  return lines.join("\n");
}

export function highlightRuns(headline: string) {
  return highlightParts(headline);
}

export type DeckPlanOptions = {
  sample?: boolean;
};

/**
 * Readout order: title, summary, at a glance, study sections only when a
 * study has two or more reels, insight slides, quote wall, themes when there
 * are three or more reels, editable next steps, then sources.
 */
export function deckPlan(
  title: string,
  cards: ExportCard[],
  date = formatDeckDate(),
): DeckSlide[] {
  const groups = groupCardsByStudy(cards);
  const studies = groups.map((group) => ({
    name: group.study,
    bg: group.studyBg,
    fg: group.studyFg,
  }));
  const quotes = cards.filter((card) => card.quote.trim());
  const summaryInsights = cards.slice(0, Math.min(5, cards.length)).map((card) => ({
    headline: card.headline,
    quote: card.quote,
    speaker: card.speaker,
    study: card.study,
    studyBg: card.studyBg,
    studyFg: card.studyFg,
    evidence: evidenceTiles(card),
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
    photo: titlePhoto(),
  });
  push({
    kind: "summary",
    number: 0,
    insights: summaryInsights,
  });
  push({
    kind: "glance",
    number: 0,
    tiles: glanceTiles(cards),
    chart: glanceChart(cards),
  });

  const multi = groups.filter((group) => group.cards.length >= 2);
  let insightIndex = 0;
  const photoIds = [titlePhoto().id];
  groups.forEach((group) => {
    if (group.cards.length >= 2) {
      const sectionPhoto = photoForReel(group.cards[0], 0);
      photoIds.push(sectionPhoto.id);
      push({
        kind: "section",
        number: 0,
        study: group.study,
        studyBg: group.studyBg,
        studyFg: group.studyFg,
        reelCount: group.cards.length,
        sectionIndex: multi.indexOf(group) + 1,
        sectionCount: multi.length,
        headlines: group.cards.map((card) => card.headline),
        quotes: group.cards.map((card) => card.quote),
        photo: sectionPhoto,
      });
    }
    for (const card of group.cards) {
      const reelPhoto = photoForReel(card, insightIndex);
      photoIds.push(reelPhoto.id);
      push({
        kind: "insight",
        number: 0,
        card,
        insightIndex: insightIndex + 1,
        layout: (insightIndex % 3) as 0 | 1 | 2,
        evidence: evidenceTiles(card),
        photo: reelPhoto,
      });
      insightIndex += 1;
    }
  });

  push({ kind: "quotes", number: 0, quotes });
  if (cards.length >= 3) {
    push({
      kind: "themes",
      number: 0,
      groups: groups.map((group) => ({
        study: group.study,
        studyBg: group.studyBg,
        studyFg: group.studyFg,
        headlines: group.cards.map((card) => card.headline),
        quotes: group.cards.map((card) => card.quote),
        speakers: group.cards.map((card) => card.speaker),
      })),
    });
  }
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
    sources: cards.map((card) => ({
      headline: card.headline,
      quote: card.quote,
      study: card.study,
      studyBg: card.studyBg,
    })),
    heardScope: cards[0]?.heardScope ?? "account",
    saveScope: cards[0]?.saveScope ?? "account",
    photoIds,
  });

  return slides.map((slide, index) => ({ ...slide, number: index + 1 }));
}
