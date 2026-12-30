import type PptxGenJS from "pptxgenjs";
import { coverCropDataUrl } from "./cover-image";
import {
  DECK_FONT,
  DECK_LAYOUT,
  NEXT_STEP_PROMPTS,
  deckPlan,
  formatDeckDate,
  estimateLines,
  headlinePointSize,
  hexColor,
  insightNotes,
  highlightRuns,
  studyPointSize,
  textBlockHeight,
  titlePointSize,
  type AppendixSlide,
  type DeckSlide,
  type InsightSlide,
  type QuoteWallSlide,
  type SectionSlide,
  type SummarySlide,
  type TitleSlide,
} from "./deck-slides";
import type { ExportCard } from "./export-reel";

const FONT = DECK_FONT;
const BLUE = "3D5CCF";
const NAVY = "062D4E";
const PAPER = "F5F6F8";
const WHITE = "FFFFFF";
const INK = "12141A";
const MUTED = "4E5563";
const LINE = "E1E4EA";
const ICE = "5FA4F9";
const M = DECK_LAYOUT.margin;
const W = DECK_LAYOUT.width;
const H = DECK_LAYOUT.height;
const IMAGE_W = DECK_LAYOUT.imageWidth;

type Slide = PptxGenJS.Slide;
type Pres = PptxGenJS;

function chipWidth(label: string, max: number) {
  return Math.min(max, Math.max(1.5, label.length * 0.105 + 0.42));
}

function footer(slide: Slide, number: number, dark = false) {
  const color = dark ? "C5CAD3" : MUTED;
  slide.addText("Snap Snacks", {
    x: M,
    y: 7.14,
    w: 4.2,
    h: 0.24,
    fontFace: FONT,
    fontSize: 11,
    color,
    margin: 0,
  });
  slide.addText(String(number), {
    x: W - M - 1.1,
    y: 7.14,
    w: 1.1,
    h: 0.24,
    fontFace: FONT,
    fontSize: 11,
    color,
    align: "right",
    margin: 0,
  });
}

function addTitleSlide(pptx: Pres, spec: TitleSlide) {
  const slide = pptx.addSlide({ masterName: "SNAP_TITLE" });
  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: 0.18,
    h: H,
    fill: { color: BLUE },
  });
  slide.addText("SNAP SNACKS", {
    x: 0.7,
    y: 0.48,
    w: 8,
    h: 0.28,
    fontFace: FONT,
    fontSize: 13,
    bold: true,
    color: ICE,
    margin: 0,
    charSpacing: 1.4,
  });
  slide.addText(spec.title, {
    x: 0.7,
    y: 1.85,
    w: 11.8,
    h: 1.7,
    fontFace: FONT,
    fontSize: titlePointSize(spec.title),
    bold: true,
    color: WHITE,
    margin: 0,
    valign: "bottom",
    fit: "shrink",
  });
  slide.addText(spec.subtitle, {
    x: 0.7,
    y: 3.68,
    w: 11.8,
    h: 0.38,
    fontFace: FONT,
    fontSize: 20,
    color: ICE,
    margin: 0,
  });
  slide.addText(spec.date, {
    x: 0.7,
    y: 4.14,
    w: 11.8,
    h: 0.32,
    fontFace: FONT,
    fontSize: 16,
    color: "C5CAD3",
    margin: 0,
  });
  const studies = spec.studies.length
    ? spec.studies.join("   ·   ")
    : "No studies in this deck";
  slide.addText(studies, {
    x: 0.7,
    y: 5.85,
    w: 11.8,
    h: 0.9,
    fontFace: FONT,
    fontSize: spec.studies.some((name) => name.length > 36) ? 14 : 16,
    color: WHITE,
    margin: 0,
    fit: "shrink",
  });
}

function addSummarySlide(pptx: Pres, spec: SummarySlide) {
  const slide = pptx.addSlide({ masterName: "SNAP_CONTENT" });
  slide.addText("EXECUTIVE SUMMARY", {
    x: M,
    y: 0.38,
    w: 8,
    h: 0.26,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: BLUE,
    margin: 0,
    charSpacing: 1.1,
  });
  slide.addText("What we heard", {
    x: M,
    y: 0.68,
    w: 8,
    h: 0.48,
    fontFace: FONT,
    fontSize: 32,
    bold: true,
    color: INK,
    margin: 0,
  });

  const metrics = [
    {
      value: String(spec.reelCount),
      label: spec.reelCount === 1 ? "Reel" : "Reels",
    },
    {
      value: String(spec.studyCount),
      label: spec.studyCount === 1 ? "Study" : "Studies",
    },
    {
      value: String(spec.quoteCount),
      label: spec.quoteCount === 1 ? "Quote" : "Quotes",
    },
  ];
  metrics.forEach((metric, index) => {
    const x = 8.55 + index * 1.5;
    slide.addText(metric.value, {
      x,
      y: 0.42,
      w: 1.38,
      h: 0.46,
      fontFace: FONT,
      fontSize: 26,
      bold: true,
      color: NAVY,
      align: "right",
      margin: 0,
    });
    slide.addText(metric.label, {
      x,
      y: 0.88,
      w: 1.38,
      h: 0.24,
      fontFace: FONT,
      fontSize: 12,
      color: MUTED,
      align: "right",
      margin: 0,
    });
  });

  const rows = spec.insights.length ? spec.insights : [];
  const top = 1.5;
  const available = 5.4;
  const rowH = rows.length ? Math.min(1.02, available / rows.length) : 1.02;
  rows.forEach((insight, index) => {
    const y = top + index * rowH;
    slide.addText(String(index + 1).padStart(2, "0"), {
      x: M,
      y,
      w: 0.7,
      h: rowH - 0.12,
      fontFace: FONT,
      fontSize: 20,
      bold: true,
      color: BLUE,
      margin: 0,
      valign: "middle",
    });
    slide.addText(insight.headline, {
      x: 1.3,
      y,
      w: 11.5,
      h: rowH - 0.28,
      fontFace: FONT,
      fontSize: insight.headline.length > 78 ? 16 : 18,
      bold: true,
      color: INK,
      margin: 0,
      valign: "middle",
      fit: "shrink",
    });
    slide.addText(insight.study, {
      x: 1.3,
      y: y + rowH - 0.3,
      w: 11.5,
      h: 0.22,
      fontFace: FONT,
      fontSize: 12,
      color: MUTED,
      margin: 0,
    });
  });
  if (!rows.length) {
    slide.addText("Add reels to this deck to fill the summary.", {
      x: M,
      y: 2.2,
      w: 12.3,
      h: 0.4,
      fontFace: FONT,
      fontSize: 18,
      color: MUTED,
      margin: 0,
    });
  }
  footer(slide, spec.number);
}

function addSectionSlide(pptx: Pres, spec: SectionSlide) {
  const slide = pptx.addSlide({ masterName: "SNAP_SECTION" });
  const accent = hexColor(spec.studyBg);
  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: 0.28,
    h: H,
    fill: { color: accent },
  });
  slide.addText(
    "STUDY  " +
      String(spec.sectionIndex).padStart(2, "0") +
      "  /  " +
      String(spec.sectionCount).padStart(2, "0"),
    {
      x: 0.7,
      y: 2.15,
      w: 11.8,
      h: 0.3,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: ICE,
      margin: 0,
      charSpacing: 1.1,
    },
  );
  slide.addText(spec.study, {
    x: 0.7,
    y: 2.55,
    w: 11.8,
    h: 1.7,
    fontFace: FONT,
    fontSize: studyPointSize(spec.study),
    bold: true,
    color: WHITE,
    margin: 0,
    fit: "shrink",
    valign: "middle",
  });
  slide.addText(
    spec.reelCount +
      (spec.reelCount === 1 ? " reel" : " reels") +
      " in this study",
    {
      x: 0.7,
      y: 4.4,
      w: 11.8,
      h: 0.36,
      fontFace: FONT,
      fontSize: 18,
      color: "C5CAD3",
      margin: 0,
    },
  );
  footer(slide, spec.number, true);
}

function addInsightSlide(pptx: Pres, spec: InsightSlide) {
  const card = spec.card;
  const slide = pptx.addSlide({ masterName: "SNAP_INSIGHT" });
  const hasImage = Boolean(card.image);
  if (card.image) {
    slide.addImage({
      data: card.image,
      x: 0,
      y: 0,
      w: IMAGE_W,
      h: H,
      sizing: { type: "cover", w: IMAGE_W, h: H },
    });
  } else {
    slide.addShape("rect", {
      x: 0,
      y: 0,
      w: 0.18,
      h: H,
      fill: { color: hexColor(card.studyBg) },
    });
  }

  const left = hasImage ? IMAGE_W + 0.38 : M;
  const textW = W - left - M;
  const chip = card.study || "Study";
  const chipH = chip.length > 34 ? 0.56 : 0.34;
  const chipW = chipWidth(chip, textW);
  slide.addShape("roundRect", {
    x: left,
    y: 0.42,
    w: chipW,
    h: chipH,
    fill: { color: hexColor(card.studyBg) },
    rectRadius: 0.08,
  });
  slide.addText(chip, {
    x: left,
    y: 0.42,
    w: chipW,
    h: chipH,
    fontFace: FONT,
    fontSize: chip.length > 34 ? 11 : 12,
    bold: true,
    color: hexColor(card.studyFg),
    align: "center",
    valign: "middle",
    margin: 0,
    fit: "shrink",
  });

  const hit = highlightRuns(card.headline);
  const headlineY = chip.length > 34 ? 1.12 : 0.92;
  slide.addText(
    [
      hit.before
        ? { text: hit.before, options: { color: INK, bold: true } }
        : null,
      hit.highlight
        ? { text: hit.highlight, options: { color: BLUE, bold: true } }
        : null,
      hit.after
        ? { text: hit.after, options: { color: INK, bold: true } }
        : null,
    ].filter(
      (
        run,
      ): run is { text: string; options: { color: string; bold: boolean } } =>
        Boolean(run),
    ),
    {
      x: left,
      y: headlineY,
      w: textW,
      h: hasImage ? 2.15 : 2.0,
      fontFace: FONT,
      fontSize: headlinePointSize(card.headline, hasImage),
      margin: 0,
      valign: "top",
      fit: "shrink",
    },
  );

  if (card.quote) {
    const size = headlinePointSize(card.headline, hasImage);
    const lines = estimateLines(card.headline, textW, size);
    const quoteY = Math.min(
      4.2,
      Math.max(2.55, headlineY + textBlockHeight(lines, size) + 0.28),
    );
    const quoteSize = card.quote.length > 110 ? 16 : 18;
    const quoteText = "“" + card.quote + "”";
    const quoteLines = estimateLines(quoteText, textW - 0.24, quoteSize);
    const quoteH = Math.min(
      1.85,
      Math.max(0.58, textBlockHeight(quoteLines, quoteSize, 1.28) + 0.08),
    );
    const attribution = [card.speaker, card.study]
      .filter(Boolean)
      .join("  ·  ");
    const attrLines = estimateLines(attribution || " ", textW - 0.24, 14);
    const attrH = Math.min(
      0.56,
      Math.max(0.28, textBlockHeight(attrLines, 14) + 0.04),
    );
    slide.addShape("rect", {
      x: left,
      y: quoteY,
      w: 0.08,
      h: quoteH + attrH + 0.08,
      fill: { color: BLUE },
    });
    slide.addText(quoteText, {
      x: left + 0.24,
      y: quoteY,
      w: textW - 0.24,
      h: quoteH,
      fontFace: FONT,
      fontSize: quoteSize,
      italic: true,
      color: INK,
      margin: 0,
      fit: "shrink",
      valign: "top",
    });
    slide.addText(attribution, {
      x: left + 0.24,
      y: quoteY + quoteH + 0.04,
      w: textW - 0.24,
      h: attrH,
      fontFace: FONT,
      fontSize: 14,
      color: MUTED,
      margin: 0,
      fit: "shrink",
      valign: "top",
    });
  }

  slide.addText("Snap Snacks", {
    x: left,
    y: 7.14,
    w: 3.4,
    h: 0.24,
    fontFace: FONT,
    fontSize: 11,
    color: MUTED,
    margin: 0,
  });
  slide.addText(String(spec.number), {
    x: W - M - 1.1,
    y: 7.14,
    w: 1.1,
    h: 0.24,
    fontFace: FONT,
    fontSize: 11,
    color: MUTED,
    align: "right",
    margin: 0,
  });
  slide.addNotes(insightNotes(card));
}

function quoteGrid(count: number) {
  if (count <= 1) return { cols: 1, rows: 1 };
  if (count === 2) return { cols: 2, rows: 1 };
  if (count === 3) return { cols: 3, rows: 1 };
  if (count === 4) return { cols: 2, rows: 2 };
  if (count <= 6) return { cols: 3, rows: 2 };
  return { cols: 4, rows: 2 };
}

function addQuoteWall(pptx: Pres, spec: QuoteWallSlide) {
  const slide = pptx.addSlide({ masterName: "SNAP_CONTENT" });
  slide.addText("QUOTE WALL", {
    x: M,
    y: 0.38,
    w: 8,
    h: 0.26,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: BLUE,
    margin: 0,
    charSpacing: 1.1,
  });
  slide.addText("In their words", {
    x: M,
    y: 0.68,
    w: 12.3,
    h: 0.46,
    fontFace: FONT,
    fontSize: 32,
    bold: true,
    color: INK,
    margin: 0,
  });

  if (!spec.quotes.length) {
    slide.addText("No participant quotes in this deck.", {
      x: M,
      y: 2.4,
      w: 12.3,
      h: 0.4,
      fontFace: FONT,
      fontSize: 18,
      color: MUTED,
      margin: 0,
    });
    footer(slide, spec.number);
    return;
  }

  if (spec.quotes.length === 1) {
    const card = spec.quotes[0];
    slide.addShape("rect", {
      x: M,
      y: 1.7,
      w: 0.1,
      h: 3.6,
      fill: { color: hexColor(card.studyBg) },
    });
    slide.addText("“" + card.quote + "”", {
      x: 0.86,
      y: 1.7,
      w: 11.6,
      h: 2.6,
      fontFace: FONT,
      fontSize: 28,
      italic: true,
      color: INK,
      margin: 0,
      fit: "shrink",
    });
    slide.addText([card.speaker, card.study].filter(Boolean).join("  ·  "), {
      x: 0.86,
      y: 4.5,
      w: 11.6,
      h: 0.36,
      fontFace: FONT,
      fontSize: 16,
      color: MUTED,
      margin: 0,
    });
    footer(slide, spec.number);
    return;
  }

  const { cols, rows } = quoteGrid(spec.quotes.length);
  const gap = 0.16;
  const top = 1.32;
  const gridH = 5.62;
  const gridW = W - M * 2;
  const cellW = (gridW - gap * (cols - 1)) / cols;
  const maxCellH = rows === 1 ? 3.15 : 2.68;
  const cellH = Math.min(maxCellH, (gridH - gap * (rows - 1)) / rows);
  spec.quotes.forEach((card, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = M + col * (cellW + gap);
    const y = top + row * (cellH + gap);
    slide.addShape("rect", {
      x,
      y,
      w: cellW,
      h: cellH,
      fill: { color: WHITE },
    });
    slide.addShape("rect", {
      x,
      y,
      w: 0.08,
      h: cellH,
      fill: { color: hexColor(card.studyBg) },
    });
    const quoteSize =
      spec.quotes.length > 6 ? 12 : spec.quotes.length > 3 ? 14 : 16;
    const quoteText = "“" + card.quote + "”";
    const quoteLines = estimateLines(quoteText, cellW - 0.32, quoteSize);
    const quoteH = Math.min(
      cellH - 0.7,
      Math.max(0.7, textBlockHeight(quoteLines, quoteSize, 1.25) + 0.08),
    );
    const attribution = [card.speaker, card.study]
      .filter(Boolean)
      .join("  ·  ");
    const attrSize = cols >= 4 ? 10 : 11;
    const attrLines = estimateLines(attribution || " ", cellW - 0.32, attrSize);
    const attrH = Math.min(
      cellH - quoteH - 0.28,
      Math.max(0.28, textBlockHeight(attrLines, attrSize, 1.2) + 0.04),
    );
    slide.addText(quoteText, {
      x: x + 0.2,
      y: y + 0.14,
      w: cellW - 0.32,
      h: quoteH,
      fontFace: FONT,
      fontSize: quoteSize,
      italic: true,
      color: INK,
      margin: 0,
      fit: "shrink",
      valign: "top",
    });
    slide.addText(attribution, {
      x: x + 0.2,
      y: y + 0.16 + quoteH,
      w: cellW - 0.32,
      h: attrH,
      fontFace: FONT,
      fontSize: attrSize,
      color: MUTED,
      margin: 0,
      fit: "shrink",
      valign: "top",
    });
  });
  footer(slide, spec.number);
}

function addNextSlide(pptx: Pres, number: number) {
  const slide = pptx.addSlide({ masterName: "SNAP_CONTENT" });
  slide.addText("IMPLICATIONS & NEXT STEPS", {
    x: M,
    y: 0.38,
    w: 12.3,
    h: 0.26,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: BLUE,
    margin: 0,
    charSpacing: 1.1,
  });
  slide.addText("Editable prompts for the room", {
    x: M,
    y: 0.68,
    w: 12.3,
    h: 0.46,
    fontFace: FONT,
    fontSize: 32,
    bold: true,
    color: INK,
    margin: 0,
  });
  NEXT_STEP_PROMPTS.forEach((item, index) => {
    const y = 1.5 + index * 1.7;
    slide.addShape("rect", {
      x: M,
      y,
      w: W - M * 2,
      h: 1.52,
      fill: { color: WHITE },
    });
    slide.addText(String(index + 1).padStart(2, "0"), {
      x: 0.7,
      y: y + 0.28,
      w: 0.7,
      h: 0.4,
      fontFace: FONT,
      fontSize: 20,
      bold: true,
      color: BLUE,
      margin: 0,
    });
    slide.addText(item.prompt, {
      x: 1.55,
      y: y + 0.26,
      w: 10.8,
      h: 0.46,
      fontFace: FONT,
      fontSize: 22,
      italic: true,
      color: MUTED,
      margin: 0,
    });
    slide.addText(item.meta, {
      x: 1.55,
      y: y + 0.82,
      w: 10.8,
      h: 0.36,
      fontFace: FONT,
      fontSize: 16,
      italic: true,
      color: "8A91A0",
      margin: 0,
    });
  });
  footer(slide, number);
}

function addAppendixSlide(pptx: Pres, spec: AppendixSlide) {
  const slide = pptx.addSlide({ masterName: "SNAP_CONTENT" });
  slide.addText("APPENDIX", {
    x: M,
    y: 0.38,
    w: 8,
    h: 0.26,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: BLUE,
    margin: 0,
    charSpacing: 1.1,
  });
  slide.addText("Sources", {
    x: M,
    y: 0.68,
    w: 12.3,
    h: 0.46,
    fontFace: FONT,
    fontSize: 32,
    bold: true,
    color: INK,
    margin: 0,
  });
  slide.addText(
    spec.reelCount +
      (spec.reelCount === 1 ? " reel" : " reels") +
      "   ·   Exported " +
      spec.date,
    {
      x: M,
      y: 1.22,
      w: 12.3,
      h: 0.3,
      fontFace: FONT,
      fontSize: 16,
      color: MUTED,
      margin: 0,
    },
  );

  const header = [
    {
      text: "Study",
      options: {
        fill: { color: NAVY },
        color: WHITE,
        bold: true,
        align: "left" as const,
      },
    },
    {
      text: "Reels",
      options: {
        fill: { color: NAVY },
        color: WHITE,
        bold: true,
        align: "right" as const,
      },
    },
  ];
  const rows = spec.studies.length
    ? spec.studies.map((study) => [
        { text: study.name, options: { align: "left" as const, color: INK } },
        {
          text: String(study.count),
          options: { align: "right" as const, color: INK },
        },
      ])
    : [
        [
          {
            text: "No studies in this deck",
            options: { align: "left" as const, color: MUTED },
          },
          { text: "0", options: { align: "right" as const, color: MUTED } },
        ],
      ];
  slide.addTable([header, ...rows], {
    x: M,
    y: 1.7,
    w: W - M * 2,
    colW: [10.13, 2.2],
    border: [
      { pt: 0, color: PAPER },
      { pt: 0, color: PAPER },
      { pt: 0.5, color: LINE },
      { pt: 0, color: PAPER },
    ],
    fontFace: FONT,
    fontSize: 14,
    color: INK,
    valign: "middle",
    align: "left",
  });
  footer(slide, spec.number);
}

function defineMasters(pptx: Pres) {
  pptx.defineSlideMaster({
    title: "SNAP_TITLE",
    background: { color: NAVY },
    margin: M,
  });
  pptx.defineSlideMaster({
    title: "SNAP_SECTION",
    background: { color: NAVY },
    margin: M,
  });
  pptx.defineSlideMaster({
    title: "SNAP_CONTENT",
    background: { color: PAPER },
    margin: M,
    objects: [
      {
        rect: {
          x: M,
          y: 7.06,
          w: W - M * 2,
          h: 0.01,
          fill: { color: LINE },
        },
      },
    ],
  });
  pptx.defineSlideMaster({
    title: "SNAP_INSIGHT",
    background: { color: PAPER },
    margin: M,
  });
}

async function prepareCards(cards: ExportCard[]) {
  return Promise.all(
    cards.map(async (card) => ({
      ...card,
      image: card.image ? await coverCropDataUrl(card.image, IMAGE_W, H) : null,
    })),
  );
}

function addSlide(pptx: Pres, slide: DeckSlide) {
  if (slide.kind === "title") addTitleSlide(pptx, slide);
  else if (slide.kind === "summary") addSummarySlide(pptx, slide);
  else if (slide.kind === "section") addSectionSlide(pptx, slide);
  else if (slide.kind === "insight") addInsightSlide(pptx, slide);
  else if (slide.kind === "quotes") addQuoteWall(pptx, slide);
  else if (slide.kind === "next") addNextSlide(pptx, slide.number);
  else addAppendixSlide(pptx, slide);
}

/** Client-side readout: title, summary, study sections, insights, quotes, prompts, sources. */
export async function buildDeckPptx(
  title: string,
  cards: ExportCard[],
  date = new Date(),
) {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const pptx = new PptxGenJS();
  pptx.defineLayout({
    name: "WIDE",
    width: DECK_LAYOUT.width,
    height: DECK_LAYOUT.height,
  });
  pptx.layout = "WIDE";
  pptx.author = "Snap Snacks";
  pptx.company = "Snap Snacks";
  pptx.title = title.trim() || "Research deck";
  pptx.subject = "UX research readout";
  pptx.theme = { headFontFace: FONT, bodyFontFace: FONT };
  defineMasters(pptx);
  const prepared = await prepareCards(cards);
  const plan = deckPlan(title, prepared, formatDeckDate(date));
  for (const slide of plan) addSlide(pptx, slide);
  return pptx;
}

export async function deckPptxBytes(
  title: string,
  cards: ExportCard[],
  date = new Date(),
) {
  const pptx = await buildDeckPptx(title, cards, date);
  const output = await pptx.write({ outputType: "uint8array" });
  return output as Uint8Array;
}
