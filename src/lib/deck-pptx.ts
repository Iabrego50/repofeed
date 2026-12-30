import type PptxGenJS from "pptxgenjs";
import {
  DECK_FONT,
  DECK_LAYOUT,
  NEXT_STEP_PROMPTS,
  deckPlan,
  formatDeckDate,
  headlinePointSize,
  heardLabel,
  hexColor,
  highlightRuns,
  insightNotes,
  saveLabel,
  studyPointSize,
  titlePointSize,
  type AppendixSlide,
  type DeckSlide,
  type GlanceSlide,
  type InsightSlide,
  type QuoteWallSlide,
  type SectionSlide,
  type SummarySlide,
  type ThemesSlide,
  type TitleSlide,
} from "./deck-slides";
import { deckPhotoData } from "./deck-photo-data";
import { photoCreditNotes, type DeckPhoto } from "./deck-photos";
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

type Slide = PptxGenJS.Slide;
type Pres = PptxGenJS;
type PhotoBank = Map<string, string>;

function coverPhoto(
  slide: Slide,
  photos: PhotoBank,
  photo: DeckPhoto,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const data = photos.get(photo.id);
  if (!data) return false;
  slide.addImage({
    data,
    x,
    y,
    w,
    h,
    sizing: { type: "cover", w, h },
  });
  return true;
}

export type DeckBuildOptions = {
  sample?: boolean;
};

function chipWidth(label: string, max: number) {
  return Math.min(max, Math.max(1.35, label.length * 0.092 + 0.38));
}

function footer(slide: Slide, number: number, dark = false) {
  const color = dark ? "C5CAD3" : MUTED;
  slide.addText("Snap Snacks", {
    x: M,
    y: 7.16,
    w: 4.2,
    h: 0.22,
    fontFace: FONT,
    fontSize: 11,
    color,
    margin: 0,
  });
  slide.addText(String(number), {
    x: W - M - 1.1,
    y: 7.16,
    w: 1.1,
    h: 0.22,
    fontFace: FONT,
    fontSize: 11,
    color,
    align: "right",
    margin: 0,
  });
}

function kicker(slide: Slide, text: string, x: number, y: number, w: number) {
  slide.addText(text, {
    x,
    y,
    w,
    h: 0.24,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: BLUE,
    margin: 0,
    charSpacing: 1.1,
  });
}

function headlineRuns(text: string) {
  const hit = highlightRuns(text);
  return [
    hit.before ? { text: hit.before, options: { color: INK, bold: true } } : null,
    hit.highlight
      ? { text: hit.highlight, options: { color: BLUE, bold: true } }
      : null,
    hit.after ? { text: hit.after, options: { color: INK, bold: true } } : null,
  ].filter(
    (
      run,
    ): run is { text: string; options: { color: string; bold: boolean } } =>
      Boolean(run),
  );
}

function addTitleSlide(pptx: Pres, spec: TitleSlide, photos: PhotoBank) {
  const slide = pptx.addSlide({ masterName: "SNAP_TITLE" });
  const hasPhoto = coverPhoto(slide, photos, spec.photo, 0, 0, W, H);
  if (hasPhoto) {
    slide.addShape("rect", {
      x: 0,
      y: 0,
      w: W,
      h: H,
      fill: { color: NAVY, transparency: 46 },
    });
    slide.addShape("rect", {
      x: 0,
      y: 0,
      w: 8.35,
      h: H,
      fill: { color: NAVY, transparency: 28 },
    });
  }
  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: 0.16,
    h: H,
    fill: { color: BLUE },
  });
  if (!hasPhoto) {
    slide.addShape("ellipse", {
      x: 9.15,
      y: -1.55,
      w: 5.4,
      h: 5.4,
      fill: { color: BLUE },
    });
    slide.addShape("ellipse", {
      x: 10.55,
      y: 3.15,
      w: 3.6,
      h: 3.6,
      fill: { color: ICE },
    });
    slide.addShape("ellipse", {
      x: 8.55,
      y: 5.35,
      w: 1.7,
      h: 1.7,
      fill: { color: "0B3E68" },
    });
    slide.addShape("arc", {
      x: 8.7,
      y: 1.55,
      w: 2.4,
      h: 2.4,
      fill: { color: NAVY },
      line: { color: ICE, width: 1.5 },
    });
  }
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 5; col++) {
      slide.addShape("ellipse", {
        x: 9.35 + col * 0.28,
        y: 0.42 + row * 0.28,
        w: 0.07,
        h: 0.07,
        fill: { color: row + col > 7 ? ICE : "7EB6FB" },
      });
    }
  }
  slide.addShape("rect", {
    x: 12.95,
    y: 0,
    w: 0.38,
    h: H,
    fill: { color: "0A3A62" },
  });

  slide.addText("SNAP SNACKS", {
    x: 0.62,
    y: 0.42,
    w: 7.6,
    h: 0.26,
    fontFace: FONT,
    fontSize: 13,
    bold: true,
    color: ICE,
    margin: 0,
    charSpacing: 1.6,
  });
  slide.addText(spec.title, {
    x: 0.62,
    y: 1.55,
    w: 8.15,
    h: 2.15,
    fontFace: FONT,
    fontSize: titlePointSize(spec.title),
    bold: true,
    color: WHITE,
    margin: 0,
    valign: "bottom",
    fit: "shrink",
  });
  slide.addText(spec.subtitle, {
    x: 0.62,
    y: 3.82,
    w: 8.15,
    h: 0.36,
    fontFace: FONT,
    fontSize: 20,
    color: ICE,
    margin: 0,
  });
  slide.addText(spec.date, {
    x: 0.62,
    y: 4.24,
    w: 8.15,
    h: 0.3,
    fontFace: FONT,
    fontSize: 16,
    color: "C5CAD3",
    margin: 0,
  });

  const studies = spec.studies.length
    ? spec.studies
    : [{ name: "No studies in this deck", bg: "#3D5CCF", fg: "#FFFFFF" }];
  let x = 0.62;
  let y = 4.92;
  let rowH = 0.34;
  for (const study of studies) {
    const long = study.name.length > 32;
    const w = chipWidth(study.name, long ? 7.7 : 3.8);
    const h = long ? 0.46 : 0.34;
    if (x + w > 8.55) {
      x = 0.62;
      y += rowH + 0.08;
      rowH = h;
    } else {
      rowH = Math.max(rowH, h);
    }
    if (y + h > 7.08) break;
    slide.addShape("roundRect", {
      x,
      y,
      w,
      h,
      fill: { color: hexColor(study.bg) },
      line: { color: ICE, width: 1 },
      rectRadius: 0.08,
    });
    slide.addText(study.name, {
      x: x + 0.08,
      y,
      w: w - 0.16,
      h,
      fontFace: FONT,
      fontSize: long ? 11 : 12,
      bold: true,
      color: hexColor(study.fg),
      align: "center",
      valign: "middle",
      margin: 0,
      fit: "shrink",
    });
    x += w + 0.12;
  }
}

function addSummarySlide(pptx: Pres, spec: SummarySlide) {
  const slide = pptx.addSlide({ masterName: "SNAP_CONTENT" });
  kicker(slide, "EXECUTIVE SUMMARY", M, 0.32, 8);
  slide.addText("What we heard", {
    x: M,
    y: 0.58,
    w: 12.3,
    h: 0.46,
    fontFace: FONT,
    fontSize: 32,
    bold: true,
    color: INK,
    margin: 0,
  });

  const cards = spec.insights;
  if (!cards.length) {
    slide.addText("Add reels to this deck to fill the summary.", {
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

  if (cards.length === 1) {
    const insight = cards[0];
    slide.addShape("rect", {
      x: 0,
      y: 1.28,
      w: 5.35,
      h: 6.22,
      fill: { color: NAVY },
    });
    slide.addShape("ellipse", {
      x: -0.45,
      y: 6.15,
      w: 1.15,
      h: 1.15,
      fill: { color: BLUE },
    });
    slide.addText("“", {
      x: 0.42,
      y: 1.5,
      w: 1.2,
      h: 0.7,
      fontFace: FONT,
      fontSize: 60,
      color: ICE,
      margin: 0,
    });
    if (insight.quote.trim()) {
      slide.addText("“" + insight.quote.trim() + "”", {
        x: 0.46,
        y: 2.3,
        w: 4.5,
        h: 2.5,
        fontFace: FONT,
        fontSize: 26,
        italic: true,
        color: WHITE,
        margin: 0,
        fit: "shrink",
        valign: "middle",
      });
    }
    if (insight.speaker) {
      personMark(slide, 0.46, 5.12, ICE, 0.3);
      slide.addText("WHO SAID IT", {
        x: 0.88,
        y: 5.08,
        w: 4.0,
        h: 0.16,
        fontFace: FONT,
        fontSize: 10,
        bold: true,
        color: ICE,
        margin: 0,
        charSpacing: 0.8,
      });
      slide.addText(insight.speaker, {
        x: 0.88,
        y: 5.24,
        w: 4.0,
        h: 0.26,
        fontFace: FONT,
        fontSize: 16,
        bold: true,
        color: WHITE,
        margin: 0,
        fit: "shrink",
      });
    }
    slide.addText("01", {
      x: 5.7,
      y: 1.48,
      w: 1.4,
      h: 0.42,
      fontFace: FONT,
      fontSize: 22,
      bold: true,
      color: BLUE,
      margin: 0,
    });
    const chipW = Math.min(6.9, chipWidth(insight.study, 6.9));
    const chipH = insight.study.length > 42 ? 0.58 : 0.36;
    slide.addShape("roundRect", {
      x: 5.7,
      y: 2.02,
      w: chipW,
      h: chipH,
      fill: { color: hexColor(insight.studyBg) },
      rectRadius: 0.08,
    });
    slide.addText(insight.study, {
      x: 5.7,
      y: 2.02,
      w: chipW,
      h: chipH,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: hexColor(insight.studyFg),
      align: "center",
      valign: "middle",
      margin: 0,
      fit: "shrink",
    });
    const soloHeadSize = insight.headline.length > 90 ? 30 : 40;
    const soloHeadLines = quoteLineCount(insight.headline, 7.05, soloHeadSize);
    const soloHeadH = Math.min(
      1.85,
      Math.max(0.7, soloHeadLines * (soloHeadSize / 72) * 1.16 + 0.06),
    );
    slide.addText(insight.headline, {
      x: 5.7,
      y: 2.74,
      w: 7.05,
      h: soloHeadH,
      fontFace: FONT,
      fontSize: soloHeadSize,
      bold: true,
      color: INK,
      margin: 0,
      fit: "shrink",
      valign: "top",
    });
    const evidenceTop = 2.74 + soloHeadH + 0.18;
    if (insight.evidence.length) {
      evidenceGrid(
        slide,
        insight.evidence,
        5.7,
        evidenceTop,
        7.05,
        Math.max(1.2, 5.82 - evidenceTop),
        insight.evidence.length > 3 ? 3 : insight.evidence.length,
        {
          bg: insight.studyBg,
          fg: insight.studyFg,
          title: insight.study,
        },
      );
    } else if (insight.speaker) {
      const speakerTop = Math.min(evidenceTop + 0.12, 4.7);
      const speakerH = Math.max(1.15, 5.82 - speakerTop);
      slide.addShape("rect", {
        x: 5.7,
        y: speakerTop,
        w: 7.05,
        h: speakerH,
        fill: { color: PAPER },
      });
      slide.addShape("rect", {
        x: 5.7,
        y: speakerTop,
        w: 0.1,
        h: speakerH,
        fill: { color: BLUE },
      });
      const whoTop = speakerTop + Math.max(0.22, (speakerH - 1.2) / 2);
      personMark(slide, 6.02, whoTop + 0.28, BLUE, 0.36);
      slide.addText("WHO SAID IT", {
        x: 6.56,
        y: whoTop,
        w: 5.9,
        h: 0.2,
        fontFace: FONT,
        fontSize: 12,
        bold: true,
        color: BLUE,
        margin: 0,
        charSpacing: 0.8,
      });
      slide.addText(insight.speaker, {
        x: 6.56,
        y: whoTop + 0.26,
        w: 5.9,
        h: 0.46,
        fontFace: FONT,
        fontSize: 26,
        bold: true,
        color: INK,
        margin: 0,
        fit: "shrink",
      });
    }
    slide.addShape("rect", {
      x: 5.35,
      y: 5.92,
      w: 7.98,
      h: 0.88,
      fill: { color: hexColor(insight.studyBg) },
    });
    slide.addText(insight.study, {
      x: 5.58,
      y: 6.02,
      w: 7.5,
      h: 0.66,
      fontFace: FONT,
      fontSize: 16,
      bold: true,
      color: hexColor(insight.studyFg),
      margin: 0,
      valign: "middle",
      fit: "shrink",
    });
    slide.addText("Snap Snacks", {
      x: 5.7,
      y: 7.16,
      w: 3.2,
      h: 0.22,
      fontFace: FONT,
      fontSize: 11,
      color: MUTED,
      margin: 0,
    });
    slide.addText(String(spec.number), {
      x: W - M - 1.1,
      y: 7.16,
      w: 1.1,
      h: 0.22,
      fontFace: FONT,
      fontSize: 11,
      color: MUTED,
      align: "right",
      margin: 0,
    });
    return;
  }

  const cols = cards.length <= 3 ? cards.length : cards.length === 4 ? 2 : 3;
  const rows = Math.ceil(cards.length / cols);
  const gap = 0.14;
  const top = 1.22;
  const areaW = W - M * 2;
  const areaH = 5.72;
  const cardH = (areaH - gap * (rows - 1)) / rows;
  const compact = cardH < 3.2;

  cards.forEach((insight, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const inRow = row === rows - 1 ? cards.length - row * cols : cols;
    const cardW = (areaW - gap * (inRow - 1)) / inRow;
    const x = M + col * (cardW + gap);
    const y = top + row * (cardH + gap);
    const accent = hexColor(insight.studyBg);
    slide.addShape("rect", {
      x,
      y,
      w: cardW,
      h: cardH,
      fill: { color: WHITE },
    });
    slide.addShape("rect", {
      x,
      y,
      w: cardW,
      h: 0.08,
      fill: { color: accent },
    });
    slide.addShape("ellipse", {
      x: x + 0.18,
      y: y + 0.22,
      w: 0.42,
      h: 0.42,
      fill: { color: NAVY },
    });
    slide.addText(String(index + 1).padStart(2, "0"), {
      x: x + 0.18,
      y: y + 0.22,
      w: 0.42,
      h: 0.42,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: WHITE,
      align: "center",
      valign: "middle",
      margin: 0,
    });
    slide.addShape("ellipse", {
      x: x + 0.72,
      y: y + 0.28,
      w: 0.28,
      h: 0.28,
      fill: { color: ICE },
    });
    slide.addText("“", {
      x: x + 0.72,
      y: y + 0.26,
      w: 0.28,
      h: 0.28,
      fontFace: FONT,
      fontSize: 14,
      bold: true,
      color: NAVY,
      align: "center",
      valign: "middle",
      margin: 0,
    });
    const quote = insight.quote.trim();
    const headWidth = cardW - 0.36;
    let headFont = compact
      ? insight.headline.length > 78
        ? 13
        : 15
      : insight.headline.length > 90
        ? 16
        : 18;
    const bandH = compact ? 0 : 1.02;
    const chipH = compact
      ? insight.study.length > 36
        ? 0.46
        : 0.3
      : bandH;
    const chipY = compact ? y + cardH - chipH - 0.1 : y + cardH - bandH;
    const headTop = y + (compact ? 0.66 : 0.74);
    const quoteNeed = quote ? (compact ? 1.05 : 1.35) : 0.08;
    const maxHead = Math.max(
      0.36,
      Math.min(compact ? 1.18 : 1.7, chipY - 0.08 - quoteNeed - headTop),
    );
    if (compact || insight.headline.length > 70) {
      for (let size = headFont; size >= 12; size -= 1) {
        const lines = quoteLineCount(insight.headline, headWidth, size);
        const need = lines * (size / 72) * 1.22 + 0.04;
        headFont = size;
        if (need <= maxHead) break;
      }
    }
    const headLines = quoteLineCount(insight.headline, headWidth, headFont);
    const headlineH = Math.min(
      maxHead,
      Math.max(0.36, headLines * (headFont / 72) * 1.22 + 0.04),
    );
    slide.addText(insight.headline, {
      x: x + 0.18,
      y: headTop,
      w: cardW - 0.36,
      h: headlineH,
      fontFace: FONT,
      fontSize: headFont,
      bold: true,
      color: INK,
      margin: 0,
      valign: "top",
      fit: "shrink",
    });
    const quoteTop = headTop + headlineH + 0.1;
    const quoteBottom = chipY - 0.1;
    const quoteRoom = quoteBottom - quoteTop;
    if (quote && quoteRoom >= 0.32) {
      const quoteW = cardW - (compact ? 0.52 : 0.68);
      let quoteFont = compact
        ? quoteRoom > 1.15
          ? 22
          : 18
        : quote.length > 110
          ? 20
          : quoteRoom > 2.1
            ? 28
            : 24;
      const quoteFloor = compact ? 15 : 15;
      for (let size = quoteFont; size >= quoteFloor; size -= 1) {
        const lines = quoteLineCount(
          quote,
          quoteW,
          size,
          compact ? 0.5 : 0.46,
        );
        quoteFont = size;
        if (lines * (size / 72) * 1.28 + (compact ? 0.2 : 0.5) <= quoteRoom) {
          break;
        }
      }
      const quoteLines = quoteLineCount(quote, quoteW, quoteFont, compact ? 0.5 : 0.46);
      const textH = quoteLines * (quoteFont / 72) * 1.28;
      const panelH = quoteRoom;
      const panelY = quoteTop;
      const quoteBoxH = Math.min(
        Math.max(0.32, panelH - (compact ? 0.16 : 0.5)),
        Math.max(textH + 0.08, panelH - (compact ? 0.16 : 0.5)),
      );
      slide.addShape("rect", {
        x: x + (compact ? 0.16 : 0.18),
        y: panelY,
        w: cardW - (compact ? 0.32 : 0.36),
        h: panelH,
        fill: { color: PAPER },
      });
      if (!compact) {
        slide.addText("“", {
          x: x + 0.28,
          y: panelY + 0.06,
          w: 0.46,
          h: 0.34,
          fontFace: FONT,
          fontSize: 28,
          color: BLUE,
          margin: 0,
        });
      }
      slide.addText(compact ? "“" + quote + "”" : quote, {
        x: x + (compact ? 0.26 : 0.32),
        y: compact
          ? panelY + 0.08
          : panelY + 0.4,
        w: quoteW,
        h: compact ? Math.max(0.32, panelH - 0.16) : Math.max(0.4, panelH - 0.5),
        fontFace: FONT,
        fontSize: quoteFont,
        italic: true,
        color: INK,
        margin: 0,
        valign: "middle",
        fit: "shrink",
      });
    }
    if (compact) {
      const chipW = cardW - 0.36;
      slide.addShape("roundRect", {
        x: x + 0.18,
        y: chipY,
        w: chipW,
        h: chipH,
        fill: { color: accent },
        rectRadius: 0.08,
      });
      slide.addText(insight.study, {
        x: x + 0.22,
        y: chipY,
        w: chipW - 0.08,
        h: chipH,
        fontFace: FONT,
        fontSize: insight.study.length > 28 ? 10 : 11,
        bold: true,
        color: hexColor(insight.studyFg),
        align: "center",
        valign: "middle",
        margin: 0,
        fit: "shrink",
      });
    } else {
      slide.addShape("rect", {
        x,
        y: chipY,
        w: cardW,
        h: bandH,
        fill: { color: accent },
      });
      if (insight.speaker) {
        slide.addText(insight.speaker, {
          x: x + 0.18,
          y: chipY + 0.12,
          w: cardW - 0.36,
          h: 0.28,
          fontFace: FONT,
          fontSize: 14,
          bold: true,
          color: hexColor(insight.studyFg),
          margin: 0,
          fit: "shrink",
        });
      }
      slide.addText(insight.study, {
        x: x + 0.18,
        y: chipY + (insight.speaker ? 0.42 : 0.28),
        w: cardW - 0.36,
        h: 0.48,
        fontFace: FONT,
        fontSize: insight.study.length > 28 ? 12 : 14,
        color: hexColor(insight.studyFg),
        margin: 0,
        fit: "shrink",
      });
    }
  });
  footer(slide, spec.number);
}

function addGlanceSlide(pptx: Pres, spec: GlanceSlide) {
  const slide = pptx.addSlide({ masterName: "SNAP_CONTENT" });
  kicker(slide, "AT A GLANCE", M, 0.32, 8);
  slide.addText("The readout in numbers", {
    x: M,
    y: 0.58,
    w: 12.3,
    h: 0.42,
    fontFace: FONT,
    fontSize: 32,
    bold: true,
    color: INK,
    margin: 0,
  });

  const primaryKeys = new Set(["reels", "studies", "quotes", "speakers"]);
  const primary = spec.tiles.filter((tile) => primaryKeys.has(tile.key));
  const secondary = spec.tiles.filter((tile) => !primaryKeys.has(tile.key));
  const tileGap = 0.12;
  const tileTop = 1.16;
  const tileH = 1.42;
  const tileW =
    (W - M * 2 - tileGap * (Math.max(1, primary.length) - 1)) /
    Math.max(1, primary.length);

  primary.forEach((tile, index) => {
    const x = M + index * (tileW + tileGap);
    const onDark = index % 2 === 0;
    slide.addShape("rect", {
      x,
      y: tileTop,
      w: tileW,
      h: tileH,
      fill: { color: onDark ? NAVY : WHITE },
    });
    slide.addText(String(tile.value), {
      x: x + 0.2,
      y: tileTop + 0.18,
      w: tileW - 0.32,
      h: 0.7,
      fontFace: FONT,
      fontSize: 36,
      bold: true,
      color: onDark ? WHITE : NAVY,
      margin: 0,
    });
    slide.addText(tile.label, {
      x: x + 0.2,
      y: tileTop + 0.92,
      w: tileW - 0.32,
      h: 0.32,
      fontFace: FONT,
      fontSize: 14,
      color: onDark ? ICE : MUTED,
      margin: 0,
      fit: "shrink",
    });
  });

  let chartTop = 2.78;
  if (secondary.length) {
    const stripY = 2.7;
    const stripH = 0.62;
    const stripGap = 0.1;
    const stripW =
      (W - M * 2 - stripGap * (secondary.length - 1)) / secondary.length;
    secondary.forEach((tile, index) => {
      const x = M + index * (stripW + stripGap);
      slide.addShape("rect", {
        x,
        y: stripY,
        w: stripW,
        h: stripH,
        fill: { color: WHITE },
      });
      slide.addText(String(tile.value), {
        x: x + 0.14,
        y: stripY + 0.08,
        w: 0.7,
        h: 0.46,
        fontFace: FONT,
        fontSize: 22,
        bold: true,
        color: NAVY,
        margin: 0,
        valign: "middle",
      });
      slide.addText(tile.label, {
        x: x + 0.86,
        y: stripY + 0.08,
        w: stripW - 1.0,
        h: 0.46,
        fontFace: FONT,
        fontSize: 13,
        color: MUTED,
        margin: 0,
        valign: "middle",
        fit: "shrink",
      });
    });
    chartTop = 3.48;
  }

  if (spec.chart) {
    slide.addText(
      spec.chart.labels.every((label) => /^\d+$/.test(label))
        ? spec.chart.title + "   ·   01 is the first insight"
        : spec.chart.title,
      {
      x: M,
      y: chartTop,
      w: W - M * 2,
      h: 0.26,
      fontFace: FONT,
      fontSize: 14,
      bold: true,
        color: NAVY,
        margin: 0,
      },
    );
    slide.addChart(
      pptx.ChartType.bar,
      spec.chart.series.map((series) => ({
        name: series.name,
        labels: spec.chart!.labels,
        values: series.values,
      })),
      {
        x: M,
        y: chartTop + 0.28,
        w: W - M * 2,
        h: 6.95 - (chartTop + 0.28),
        barGrouping: "clustered",
        barGapWidthPct: 50,
        showLegend: spec.chart.series.length > 1,
        legendPos: "b",
        showValue: true,
        dataLabelPosition: "outEnd",
        dataLabelColor: NAVY,
        dataLabelFontSize: 10,
        dataLabelFontFace: FONT,
        dataLabelFontBold: true,
        showTitle: false,
        chartColors: [BLUE, NAVY, ICE],
        chartArea: { fill: { color: PAPER } },
        plotArea: { fill: { color: PAPER } },
        catAxisLabelColor: MUTED,
        valAxisLabelColor: MUTED,
        catAxisLabelFontSize: 11,
        valAxisLabelFontSize: 11,
        catAxisLabelFontFace: FONT,
        valAxisLabelFontFace: FONT,
        ...(Math.max(
          0,
          ...spec.chart.series.flatMap((series) => series.values),
        ) <= 4
          ? {
              valAxisMaxVal:
                Math.max(
                  1,
                  ...spec.chart.series.flatMap((series) => series.values),
                ) + 1,
            }
          : {}),
        dataBorder: { pt: 0, color: PAPER },
        valGridLine: { color: LINE, size: 0.5 },
        catGridLine: { style: "none" },
      },
    );
  }
  footer(slide, spec.number);
}

function addSectionSlide(pptx: Pres, spec: SectionSlide, photos: PhotoBank) {
  const slide = pptx.addSlide({ masterName: "SNAP_SECTION" });
  const accent = hexColor(spec.studyBg);
  const hasPhoto = coverPhoto(slide, photos, spec.photo, 0, 0, W, H);
  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: W,
    h: H,
      fill: { color: hasPhoto ? NAVY : accent, transparency: hasPhoto ? 42 : 0 },
  });
  if (hasPhoto) {
    slide.addShape("rect", {
      x: 0,
      y: 0,
      w: W,
      h: H,
      fill: { color: accent, transparency: 58 },
    });
  }
  slide.addShape("ellipse", {
    x: 11.55,
    y: -1.7,
    w: 3.1,
    h: 3.1,
    fill: { color: NAVY },
  });
  slide.addShape("ellipse", {
    x: 12.15,
    y: 5.85,
    w: 1.7,
    h: 1.7,
    fill: { color: BLUE },
  });
  slide.addText(
    "STUDY  " +
      String(spec.sectionIndex).padStart(2, "0") +
      "  /  " +
      String(spec.sectionCount).padStart(2, "0"),
    {
      x: 0.7,
      y: 0.48,
      w: 8.5,
      h: 0.28,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: WHITE,
      margin: 0,
      charSpacing: 1.2,
    },
  );
  slide.addText(String(spec.sectionIndex).padStart(2, "0"), {
    x: 0.7,
    y: 0.82,
    w: 4.2,
    h: 1.15,
    fontFace: FONT,
    fontSize: 68,
    bold: true,
    color: WHITE,
    margin: 0,
  });
  slide.addText(spec.study, {
    x: 0.7,
    y: 2.05,
    w: 8.6,
    h: 1.15,
    fontFace: FONT,
    fontSize: studyPointSize(spec.study),
    bold: true,
    color: WHITE,
    margin: 0,
    fit: "shrink",
    valign: "top",
  });
  slide.addText(spec.reelCount + " reels", {
    x: 0.7,
    y: 3.22,
    w: 6,
    h: 0.3,
    fontFace: FONT,
    fontSize: 16,
    color: WHITE,
    margin: 0,
  });
  const heads = spec.headlines.slice(0, 4);
  const listTop = 3.62;
  const listBottom = 6.92;
  const cardGap = 0.1;
  const cardH = Math.max(
    0.7,
    (listBottom - listTop - cardGap * Math.max(0, heads.length - 1)) /
      Math.max(1, heads.length),
  );
  heads.forEach((headline, index) => {
    const y = listTop + index * (cardH + cardGap);
    const quote = spec.quotes[index]?.trim() ?? "";
    slide.addShape("rect", {
      x: 0.7,
      y,
      w: 11.15,
      h: cardH,
      fill: { color: WHITE },
    });
    slide.addText(String(index + 1).padStart(2, "0"), {
      x: 0.86,
      y,
      w: 0.5,
      h: cardH,
      fontFace: FONT,
      fontSize: 14,
      bold: true,
      color: hexColor(spec.studyBg),
      margin: 0,
      valign: "middle",
    });
    slide.addText(headline, {
      x: 1.42,
      y: y + (quote && cardH > 0.9 ? 0.12 : 0),
      w: 10.15,
      h: quote && cardH > 0.9 ? Math.min(0.7, cardH * 0.48) : cardH,
      fontFace: FONT,
      fontSize: headline.length > 78 ? 14 : 16,
      bold: true,
      color: INK,
      margin: 0,
      valign: quote && cardH > 0.9 ? "bottom" : "middle",
      fit: "shrink",
    });
    if (quote && cardH > 0.9) {
      slide.addText("“" + quote + "”", {
        x: 1.42,
        y: y + Math.min(0.78, cardH * 0.5),
        w: 10.15,
        h: Math.max(0.36, cardH - Math.min(0.78, cardH * 0.5) - 0.1),
        fontFace: FONT,
        fontSize: 13,
        italic: true,
        color: MUTED,
        margin: 0,
        fit: "shrink",
      });
    }
  });
  footer(slide, spec.number, true);
}

type EvidenceFiller = {
  bg: string;
  fg: string;
  title: string;
};

function evidenceGrid(
  slide: Slide,
  tiles: InsightSlide["evidence"],
  x: number,
  y: number,
  w: number,
  h: number,
  cols: number,
  filler?: EvidenceFiller,
) {
  if (!tiles.length || h < 0.6) return;
  const shown = tiles.slice(0, 6);
  const columns =
    shown.length === 4
      ? 2
      : Math.max(1, Math.min(cols, shown.length));
  const rows = Math.ceil(shown.length / columns);
  const gap = 0.1;
  const tileW = (w - gap * (columns - 1)) / columns;
  const tileH = (h - gap * (rows - 1)) / rows;
  const lastRowCount = shown.length - (rows - 1) * columns;
  const fillGap = Boolean(filler) && lastRowCount < columns;
  shown.forEach((tile, index) => {
    const row = Math.floor(index / columns);
    const rowCount =
      row === rows - 1 && !fillGap ? shown.length - row * columns : columns;
    const rowTileW = fillGap
      ? tileW
      : (w - gap * (rowCount - 1)) / rowCount;
    const col = index - row * columns;
    const tx = x + col * (rowTileW + gap);
    const ty = y + row * (tileH + gap);
    slide.addShape("rect", {
      x: tx,
      y: ty,
      w: rowTileW,
      h: tileH,
      fill: { color: WHITE },
    });
    slide.addShape("rect", {
      x: tx,
      y: ty,
      w: 0.08,
      h: tileH,
      fill: { color: BLUE },
    });
    const tall = tileH >= 1.2;
    const valueH = tall ? 0.62 : 0.4;
    const labelH = tall ? 0.32 : 0.26;
    const blockTop = ty + Math.max(0.1, (tileH - valueH - labelH) / 2);
    metricMark(
      slide,
      tile.key,
      tx + 0.18,
      blockTop + (tall ? 0.16 : 0.08),
      tall ? 0.26 : 0.2,
      ICE,
    );
    slide.addText(String(tile.value), {
      x: tx + (tall ? 0.52 : 0.44),
      y: blockTop,
      w: rowTileW - 0.64,
      h: valueH,
      fontFace: FONT,
      fontSize: tall ? 36 : 22,
      bold: true,
      color: NAVY,
      margin: 0,
      valign: "middle",
    });
    slide.addText(tile.label, {
      x: tx + 0.2,
      y: blockTop + valueH,
      w: rowTileW - 0.32,
      h: labelH,
      fontFace: FONT,
      fontSize: tall ? 14 : 12,
      color: MUTED,
      margin: 0,
      fit: "shrink",
    });
  });
  if (fillGap && filler) {
    const fx = x + lastRowCount * (tileW + gap);
    const fw = w - (fx - x);
    const fy = y + (rows - 1) * (tileH + gap);
    slide.addShape("rect", {
      x: fx,
      y: fy,
      w: fw,
      h: tileH,
      fill: { color: hexColor(filler.bg) },
    });
    slide.addText("STUDY", {
      x: fx + 0.18,
      y: fy + Math.max(0.16, tileH * 0.22),
      w: fw - 0.36,
      h: 0.22,
      fontFace: FONT,
      fontSize: 11,
      bold: true,
      color: hexColor(filler.fg),
      margin: 0,
      charSpacing: 0.6,
    });
    slide.addText(filler.title, {
      x: fx + 0.18,
      y: fy + Math.max(0.4, tileH * 0.22 + 0.26),
      w: fw - 0.36,
      h: Math.max(0.4, tileH - 0.7),
      fontFace: FONT,
      fontSize: filler.title.length > 36 ? 14 : 16,
      bold: true,
      color: hexColor(filler.fg),
      margin: 0,
      fit: "shrink",
      valign: "top",
    });
  }
}

/** Small geometric mark for one evidence metric. Shapes only. */
function metricMark(
  slide: Slide,
  key: string,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  if (key === "saves") {
    slide.addShape("rect", {
      x: x + size * 0.22,
      y,
      w: size * 0.56,
      h: size * 0.78,
      fill: { color },
    });
    slide.addShape("rect", {
      x: x + size * 0.34,
      y: y + size * 0.78,
      w: size * 0.32,
      h: size * 0.18,
      fill: { color },
    });
    return;
  }
  if (key === "comments" || key === "questions" || key === "notes") {
    slide.addShape("roundRect", {
      x,
      y: y + size * 0.08,
      w: size,
      h: size * 0.68,
      fill: { color },
      rectRadius: size * 0.18,
    });
    slide.addShape("rect", {
      x: x + size * 0.18,
      y: y + size * 0.7,
      w: size * 0.22,
      h: size * 0.22,
      fill: { color },
    });
    return;
  }
  if (key === "agree") {
    slide.addShape("ellipse", {
      x,
      y,
      w: size,
      h: size,
      fill: { color },
    });
    slide.addShape("rect", {
      x: x + size * 0.28,
      y: y + size * 0.42,
      w: size * 0.44,
      h: size * 0.12,
      fill: { color: WHITE },
    });
    return;
  }
  if (key === "surprised") {
    slide.addShape("ellipse", {
      x: x + size * 0.08,
      y: y + size * 0.08,
      w: size * 0.84,
      h: size * 0.84,
      fill: { color },
    });
    slide.addShape("ellipse", {
      x: x + size * 0.38,
      y: y + size * 0.34,
      w: size * 0.24,
      h: size * 0.24,
      fill: { color: WHITE },
    });
    return;
  }
  if (key === "pushBack") {
    slide.addShape("rect", {
      x: x + size * 0.12,
      y: y + size * 0.12,
      w: size * 0.76,
      h: size * 0.76,
      fill: { color },
    });
    return;
  }
  slide.addShape("ellipse", {
    x,
    y,
    w: size,
    h: size,
    fill: { color },
  });
  slide.addShape("ellipse", {
    x: x + size * 0.28,
    y: y + size * 0.28,
    w: size * 0.44,
    h: size * 0.44,
    fill: { color: WHITE },
  });
}

/** Geometric person mark. Shapes only, never a photograph. */
function personMark(
  slide: Slide,
  x: number,
  y: number,
  color: string,
  size = 0.28,
) {
  slide.addShape("ellipse", {
    x: x + size * 0.28,
    y,
    w: size * 0.44,
    h: size * 0.44,
    fill: { color },
  });
  slide.addShape("ellipse", {
    x,
    y: y + size * 0.5,
    w: size,
    h: size * 0.42,
    fill: { color },
  });
}

function speakerBadge(
  slide: Slide,
  card: ExportCard,
  x: number,
  y: number,
  w: number,
  dark = false,
) {
  if (!card.speaker) return;
  personMark(slide, x, y + 0.02, dark ? ICE : BLUE, 0.3);
  slide.addText("WHO SAID IT", {
    x: x + 0.4,
    y,
    w: w - 0.4,
    h: 0.16,
    fontFace: FONT,
    fontSize: 10,
    bold: true,
    color: dark ? ICE : BLUE,
    margin: 0,
    charSpacing: 0.8,
  });
  slide.addText(card.speaker, {
    x: x + 0.4,
    y: y + 0.16,
    w: w - 0.4,
    h: 0.24,
    fontFace: FONT,
    fontSize: 14,
    bold: true,
    color: dark ? WHITE : INK,
    margin: 0,
    fit: "shrink",
  });
}

function addInsightSlide(
  pptx: Pres,
  spec: InsightSlide,
  sample: boolean,
  photos: PhotoBank,
) {
  const card = spec.card;
  const slide = pptx.addSlide({ masterName: "SNAP_INSIGHT" });
  const quote = card.quote.trim();
  const support = quote || card.insight.trim();

  if (spec.layout === 0) {
    const photoPanel = coverPhoto(slide, photos, spec.photo, 0, 0, 5.15, H);
    slide.addShape("rect", {
      x: 0,
      y: 0,
      w: 5.15,
      h: H,
      fill: { color: NAVY, transparency: photoPanel ? 36 : 0 },
    });
    slide.addShape("ellipse", {
      x: -1.05,
      y: 6.42,
      w: 1.7,
      h: 1.7,
      fill: { color: BLUE },
    });
    slide.addText("“", {
      x: 0.38,
      y: 0.28,
      w: 1.4,
      h: 0.9,
      fontFace: FONT,
      fontSize: 72,
      color: ICE,
      margin: 0,
    });
    if (support) {
      slide.addText(quote ? "“" + quote + "”" : support, {
        x: 0.42,
        y: 1.28,
        w: 4.35,
        h: 3.35,
        fontFace: FONT,
        fontSize: quote && quote.length > 140 ? 20 : quote && quote.length > 90 ? 24 : 30,
        italic: Boolean(quote),
        color: WHITE,
        margin: 0,
        fit: "shrink",
        valign: "middle",
      });
    }
    speakerBadge(slide, card, 0.42, 4.62, 4.3, true);
    slide.addText(card.study, {
      x: 0.42,
      y: 5.22,
      w: 4.3,
      h: 0.92,
      fontFace: FONT,
      fontSize: card.study.length > 42 ? 12 : 13,
      color: "C5CAD3",
      margin: 0,
      fit: "shrink",
      valign: "top",
    });

    const chip = card.study || "Study";
    const longChip = chip.length > 42;
    const chipH = longChip ? 0.62 : 0.34;
    const chipW = longChip ? 7.15 : chipWidth(chip, 7.15);
    const detail = supportingDetail(card);
    const headTop = 0.28;
    const headSize = spec.evidence.length
      ? headlinePointSize(card.headline)
      : Math.min(44, headlinePointSize(card.headline) + (card.headline.length > 58 ? 0 : 6));
    const headLines = quoteLineCount(card.headline, 7.15, headSize);
    const headlineNeed = Math.max(
      (headSize / 72) * 1.28,
      headLines * (headSize / 72) * 1.28 + 0.1,
    );
    const stackH =
      0.16 + chipH + 0.1 + 0.22 + 0.12 + headlineNeed + (detail ? 1.02 : 0.16);
    const evidenceRows =
      spec.evidence.length > 3 ? 2 : spec.evidence.length > 0 ? 1 : 0;
    const minEvidence = evidenceRows === 0 ? 0 : evidenceRows === 1 ? 1.85 : 2.45;
    const maxHead = spec.evidence.length
      ? 6.95 - headTop - 0.12 - minEvidence
      : 6.67;
    const headH = spec.evidence.length
      ? Math.min(maxHead, Math.max(2.2, stackH + 0.28))
      : 6.67;
    const evidenceBand = spec.evidence.length
      ? 6.95 - (headTop + headH + 0.12)
      : 0;
    slide.addShape("rect", {
      x: 5.35,
      y: headTop,
      w: 7.6,
      h: headH,
      fill: { color: WHITE },
    });
    slide.addShape("rect", {
      x: 5.35,
      y: headTop,
      w: 0.1,
      h: headH,
      fill: { color: hexColor(card.studyBg) },
    });
    const shift =
      headH > stackH + 1.1 ? 0.12 : Math.max(0, (headH - stackH) / 2);
    const chipY = 0.42 + shift;
    slide.addShape("roundRect", {
      x: 5.58,
      y: chipY,
      w: chipW,
      h: chipH,
      fill: { color: hexColor(card.studyBg) },
      rectRadius: 0.08,
    });
    slide.addText(chip, {
      x: 5.58,
      y: chipY,
      w: chipW,
      h: chipH,
      fontFace: FONT,
      fontSize: longChip ? 11 : 12,
      bold: true,
      color: hexColor(card.studyFg),
      align: "center",
      valign: "middle",
      margin: 0,
      fit: "shrink",
    });
    const kickerY = chipY + chipH + 0.12;
    slide.addText("INSIGHT  " + String(spec.insightIndex).padStart(2, "0"), {
      x: 5.58,
      y: kickerY,
      w: 7.15,
      h: 0.22,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: BLUE,
      margin: 0,
      charSpacing: 1,
    });
    const headlineY = kickerY + 0.28;
    const tallCard = !spec.evidence.length;
    const headlineH = Math.min(
      Math.max(1.05, headTop + headH - headlineY - (tallCard ? 2.15 : detail ? 0.92 : 0.16)),
      headlineNeed + 0.16,
    );
    slide.addText(headlineRuns(card.headline), {
      x: 5.58,
      y: headlineY,
      w: 7.15,
      h: headlineH,
      fontFace: FONT,
      fontSize: headSize,
      margin: 0,
      valign: "top",
      fit: "shrink",
    });
    const bandReserve = spec.evidence.length ? 0.14 : 0.9;
    const detailReserve = detail ? 0.92 : 0;
    const fillTop = headlineY + headlineH + 0.16;
    const fillBottom = headTop + headH - bandReserve - detailReserve;
    const fillH = fillBottom - fillTop;
    if (support && tallCard && fillH > 1.05) {
      slide.addShape("rect", {
        x: 5.58,
        y: fillTop,
        w: 7.15,
        h: fillH,
        fill: { color: PAPER },
      });
      slide.addText("“", {
        x: 5.74,
        y: fillTop + 0.08,
        w: 0.5,
        h: 0.36,
        fontFace: FONT,
        fontSize: 28,
        color: BLUE,
        margin: 0,
      });
      slide.addText(quote ? "“" + quote + "”" : support, {
        x: 5.78,
        y: fillTop + 0.4,
        w: 6.75,
        h: Math.max(0.5, fillH - 0.52),
        fontFace: FONT,
        fontSize: fillH > 2.1 ? 28 : 18,
        italic: Boolean(quote),
        color: INK,
        margin: 0,
        fit: "shrink",
        valign: "middle",
      });
    }
    if (detail) {
      slide.addText(detail, {
        x: 5.58,
        y: spec.evidence.length
          ? headlineY + headlineH + 0.08
          : headTop + headH - bandReserve - 0.82,
        w: 7.15,
        h: 0.74,
        fontFace: FONT,
        fontSize: spec.evidence.length ? 14 : 16,
        color: MUTED,
        margin: 0,
        fit: "shrink",
        valign: "top",
      });
    }
    if (!spec.evidence.length) {
      slide.addShape("rect", {
        x: 5.35,
        y: headTop + headH - 0.78,
        w: 7.6,
        h: 0.78,
        fill: { color: hexColor(card.studyBg) },
      });
      slide.addText(card.study, {
        x: 5.58,
        y: headTop + headH - 0.78,
        w: 7.15,
        h: 0.78,
        fontFace: FONT,
        fontSize: card.study.length > 42 ? 13 : 16,
        bold: true,
        color: hexColor(card.studyFg),
        margin: 0,
        valign: "middle",
        fit: "shrink",
      });
    }
    if (spec.evidence.length) {
      const evidenceTop = headTop + headH + 0.12;
      evidenceGrid(
        slide,
        spec.evidence,
        5.5,
        evidenceTop,
        7.3,
        evidenceBand,
        spec.evidence.length > 3 ? 3 : spec.evidence.length,
        {
          bg: card.studyBg,
          fg: card.studyFg,
          title: card.study,
        },
      );
    }
  } else if (spec.layout === 1) {
    slide.addShape("rect", {
      x: 0,
      y: 0,
      w: W,
      h: 0.12,
      fill: { color: hexColor(card.studyBg) },
    });
    const chip = card.study || "Study";
    const longChip = chip.length > 42;
    const chipH = longChip ? 0.5 : 0.34;
    const chipW = longChip ? 8.4 : chipWidth(chip, 8.4);
    slide.addShape("roundRect", {
      x: M,
      y: 0.32,
      w: chipW,
      h: chipH,
      fill: { color: hexColor(card.studyBg) },
      rectRadius: 0.08,
    });
    slide.addText(chip, {
      x: M,
      y: 0.32,
      w: chipW,
      h: chipH,
      fontFace: FONT,
      fontSize: longChip ? 12 : 13,
      bold: true,
      color: hexColor(card.studyFg),
      align: "center",
      valign: "middle",
      margin: 0,
      fit: "shrink",
    });
    slide.addText(String(spec.insightIndex).padStart(2, "0"), {
      x: W - M - 1.2,
      y: 0.28,
      w: 1.2,
      h: 0.46,
      fontFace: FONT,
      fontSize: 22,
      bold: true,
      color: BLUE,
      align: "right",
      margin: 0,
    });
    const headSize = headlinePointSize(card.headline);
    const headLines = quoteLineCount(card.headline, W - M * 2, headSize);
    const headH = Math.min(
      1.72,
      Math.max(0.62, headLines * (headSize / 72) * 1.2 + 0.06),
    );
    const headY = 0.32 + chipH + 0.14;
    slide.addText(headlineRuns(card.headline), {
      x: M,
      y: headY,
      w: W - M * 2,
      h: headH,
      fontFace: FONT,
      fontSize: headSize,
      margin: 0,
      fit: "shrink",
      valign: "top",
    });
    const bodyTop = headY + headH + 0.14;
    const bodyH = 6.95 - bodyTop;
    const photoW = 3.55;
    const photoPanel = coverPhoto(slide, photos, spec.photo, M, bodyTop, photoW, bodyH);
    const quoteX = photoPanel ? M + photoW + 0.14 : M;
    const quoteW = spec.evidence.length
      ? (photoPanel ? 4.55 : 7.55)
      : W - M - quoteX;
    slide.addShape("rect", {
      x: quoteX,
      y: bodyTop,
      w: quoteW,
      h: bodyH,
      fill: { color: NAVY },
    });
    slide.addText("“", {
      x: quoteX + 0.22,
      y: bodyTop + 0.12,
      w: 0.8,
      h: 0.55,
      fontFace: FONT,
      fontSize: 40,
      color: ICE,
      margin: 0,
    });
    if (support) {
      slide.addText(quote ? "“" + quote + "”" : support, {
        x: quoteX + 0.28,
        y: bodyTop + 0.7,
        w: quoteW - 0.5,
        h: Math.max(1.4, bodyH - 1.7),
        fontFace: FONT,
        fontSize: photoPanel
          ? quote && quote.length > 120
            ? 16
            : quote && quote.length > 80
              ? 18
              : 22
          : spec.evidence.length
            ? quote && quote.length > 140
              ? 20
              : quote && quote.length > 90
                ? 24
                : 32
            : quote && quote.length > 140
              ? 26
              : quote && quote.length > 90
                ? 32
                : 40,
        italic: Boolean(quote),
        color: WHITE,
        margin: 0,
        fit: "shrink",
        valign: "middle",
      });
    }
    speakerBadge(slide, card, quoteX + 0.28, bodyTop + bodyH - 0.7, quoteW - 0.6, true);
    if (spec.evidence.length) {
      const tiles = spec.evidence.slice(0, 6);
      const gap = 0.1;
      const gridLeft = quoteX + quoteW + 0.16;
      const gridWidth = W - M - gridLeft;
      const tileH =
        tiles.length === 1
          ? Math.min(1.35, bodyH)
          : (bodyH - gap * (tiles.length - 1)) / tiles.length;
      tiles.forEach((tile, index) => {
        const y = bodyTop + index * (tileH + gap);
        slide.addShape("rect", {
          x: gridLeft,
          y,
          w: gridWidth,
          h: tileH,
          fill: { color: WHITE },
        });
        slide.addShape("rect", {
          x: gridLeft,
          y,
          w: 0.08,
          h: tileH,
          fill: { color: BLUE },
        });
        metricMark(
          slide,
          tile.key,
          gridLeft + 0.2,
          y + Math.max(0.12, (tileH - 0.22) / 2),
          0.22,
          ICE,
        );
        slide.addText(String(tile.value), {
          x: gridLeft + 0.5,
          y,
          w: 0.8,
          h: tileH,
          fontFace: FONT,
          fontSize: tileH > 1.4 ? 32 : tileH > 0.7 ? 24 : 18,
          bold: true,
          color: NAVY,
          margin: 0,
          valign: "middle",
        });
        slide.addText(tile.label, {
          x: gridLeft + 1.32,
          y,
          w: gridWidth - 1.46,
          h: tileH,
          fontFace: FONT,
          fontSize: 13,
          color: MUTED,
          margin: 0,
          valign: "middle",
          fit: "shrink",
        });
      });
      if (tiles.length === 1) {
        const panelTop = bodyTop + tileH + gap;
        const panelH = bodyTop + bodyH - panelTop;
        if (panelH > 0.8) {
          slide.addShape("rect", {
            x: gridLeft,
            y: panelTop,
            w: gridWidth,
            h: panelH,
            fill: { color: hexColor(card.studyBg) },
          });
          slide.addText(card.study, {
            x: gridLeft + 0.18,
            y: panelTop + 0.22,
            w: gridWidth - 0.36,
            h: Math.min(1.4, panelH - 0.9),
            fontFace: FONT,
            fontSize: card.study.length > 28 ? 16 : 20,
            bold: true,
            color: hexColor(card.studyFg),
            margin: 0,
            fit: "shrink",
            valign: "top",
          });
          if (card.speaker) {
            slide.addText(card.speaker, {
              x: gridLeft + 0.18,
              y: panelTop + panelH - 0.52,
              w: gridWidth - 0.36,
              h: 0.32,
              fontFace: FONT,
              fontSize: 15,
              bold: true,
              color: hexColor(card.studyFg),
              margin: 0,
              fit: "shrink",
            });
          }
        }
      }
    }
  } else {
    const rail = hexColor(card.studyBg);
    const railW = 4.85;
    const railPhoto = coverPhoto(slide, photos, spec.photo, 0, 0, railW, H);
    slide.addShape("rect", {
      x: 0,
      y: 0,
      w: railW,
      h: H,
      fill: { color: railPhoto ? NAVY : rail, transparency: railPhoto ? 48 : 0 },
    });
    if (railPhoto) {
      slide.addShape("rect", {
        x: 0,
        y: 0,
        w: railW,
        h: H,
        fill: { color: rail, transparency: 58 },
      });
    }
    slide.addText(String(spec.insightIndex).padStart(2, "0"), {
      x: 0.36,
      y: 0.32,
      w: 4.1,
      h: 0.7,
      fontFace: FONT,
      fontSize: 36,
      bold: true,
      color: hexColor(card.studyFg),
      margin: 0,
    });
    slide.addText(card.study, {
      x: 0.36,
      y: 1.05,
      w: 4.15,
      h: 0.7,
      fontFace: FONT,
      fontSize: card.study.length > 42 ? 14 : 16,
      bold: true,
      color: hexColor(card.studyFg),
      margin: 0,
      fit: "shrink",
    });
    slide.addText("“", {
      x: 0.32,
      y: 1.78,
      w: 1.2,
      h: 0.62,
      fontFace: FONT,
      fontSize: 52,
      color: hexColor(card.studyFg),
      margin: 0,
    });
    if (support) {
      slide.addText(quote ? "“" + quote + "”" : support, {
        x: 0.36,
        y: 2.42,
        w: 4.15,
        h: 2.85,
        fontFace: FONT,
        fontSize: quote.length > 140 ? 16 : quote.length > 90 ? 18 : 22,
        italic: Boolean(quote),
        color: hexColor(card.studyFg),
        margin: 0,
        fit: "shrink",
        valign: "middle",
      });
    }
    speakerBadge(slide, card, 0.36, 5.55, 4.15, true);
    const copyX = railW + 0.28;
    const copyW = W - M - copyX;
    const headSize = headlinePointSize(card.headline);
    const headLines = quoteLineCount(card.headline, copyW, headSize);
    const headH = Math.min(
      2.35,
      Math.max(0.9, headLines * (headSize / 72) * 1.22 + 0.08),
    );
    slide.addText(headlineRuns(card.headline), {
      x: copyX,
      y: 0.36,
      w: copyW,
      h: headH,
      fontFace: FONT,
      fontSize: headSize,
      margin: 0,
      fit: "shrink",
      valign: "top",
    });
    const detail = supportingDetail(card);
    let bodyTop = 0.36 + headH + 0.12;
    if (detail) {
      slide.addText(detail, {
        x: copyX,
        y: bodyTop,
        w: copyW,
        h: 0.7,
        fontFace: FONT,
        fontSize: 15,
        color: MUTED,
        margin: 0,
        fit: "shrink",
        valign: "top",
      });
      bodyTop += 0.78;
    }
    const bodyH = 6.95 - bodyTop;
    if (!spec.evidence.length) {
      slide.addShape("rect", {
        x: copyX,
        y: bodyTop,
        w: copyW,
        h: bodyH,
        fill: { color: NAVY },
      });
      slide.addText("“", {
        x: copyX + 0.28,
        y: bodyTop + 0.16,
        w: 0.7,
        h: 0.5,
        fontFace: FONT,
        fontSize: 40,
        color: ICE,
        margin: 0,
      });
      const panelText = quote ? "“" + quote + "”" : detail || support;
      if (panelText) {
        slide.addText(panelText, {
          x: copyX + 0.36,
          y: bodyTop + 0.7,
          w: copyW - 0.72,
          h: Math.max(1.2, bodyH - 1.5),
          fontFace: FONT,
          fontSize: panelText.length > 140 ? 24 : panelText.length > 80 ? 30 : 36,
          italic: Boolean(quote) && !detail,
          color: WHITE,
          margin: 0,
          fit: "shrink",
          valign: "middle",
        });
      }
      slide.addText(card.study, {
        x: copyX + 0.36,
        y: bodyTop + bodyH - 0.58,
        w: copyW - 0.72,
        h: 0.4,
        fontFace: FONT,
        fontSize: card.study.length > 42 ? 12 : 15,
        bold: true,
        color: ICE,
        margin: 0,
        valign: "middle",
        fit: "shrink",
      });
    }
    if (spec.evidence.length) {
      evidenceGrid(
        slide,
        spec.evidence,
        copyX,
        bodyTop,
        copyW,
        bodyH,
        spec.evidence.length > 3 ? 3 : spec.evidence.length,
        {
          bg: card.studyBg,
          fg: card.studyFg,
          title: card.study,
        },
      );
    }
  }

  slide.addText("Snap Snacks", {
    x: spec.layout === 0 ? 5.5 : spec.layout === 2 ? 5.13 : M,
    y: 7.16,
    w: 3.2,
    h: 0.22,
    fontFace: FONT,
    fontSize: 11,
    color: MUTED,
    margin: 0,
  });
  slide.addText(String(spec.number), {
    x: W - M - 1.1,
    y: 7.16,
    w: 1.1,
    h: 0.22,
    fontFace: FONT,
    fontSize: 11,
    color: MUTED,
    align: "right",
    margin: 0,
  });
  slide.addNotes(
    insightNotes(card, sample) +
      "\n\nPhoto\n" +
      spec.photo.alt +
      "\n" +
      spec.photo.photographer +
      " · " +
      spec.photo.license +
      "\n" +
      spec.photo.source,
  );
}

function supportingDetail(card: ExportCard) {
  let detail = card.insight.trim();
  if (!detail || detail === card.headline.trim()) return "";
  if (card.quote.trim()) {
    detail = detail
      .replace("“" + card.quote.trim() + "”", "")
      .replace(card.quote.trim(), "")
      .replace(/\s+/g, " ")
      .trim();
  }
  return detail;
}

function quoteLineCount(
  text: string,
  widthIn: number,
  fontPt: number,
  em = 0.5,
) {
  const chars = Math.max(10, Math.floor((widthIn * 72) / (fontPt * em)));
  let lines = 1;
  let used = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = used ? used + 1 + word.length : word.length;
    if (used && next > chars) {
      lines += 1;
      used = word.length;
    } else {
      used = next;
    }
  }
  return lines;
}

function addQuoteWall(pptx: Pres, spec: QuoteWallSlide) {
  const slide = pptx.addSlide({ masterName: "SNAP_CONTENT" });
  kicker(slide, "QUOTE WALL", M, 0.32, 8);
  slide.addText("In their words", {
    x: M,
    y: 0.58,
    w: 12.3,
    h: 0.42,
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
      x: 0,
      y: 0,
      w: 4.85,
      h: H,
      fill: { color: NAVY },
    });
    slide.addShape("ellipse", {
      x: -0.7,
      y: 6.2,
      w: 1.85,
      h: 1.85,
      fill: { color: BLUE },
    });
    slide.addText("QUOTE WALL", {
      x: 0.42,
      y: 0.42,
      w: 4.0,
      h: 0.24,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: ICE,
      margin: 0,
      charSpacing: 1.1,
    });
    slide.addText("“", {
      x: 0.42,
      y: 0.78,
      w: 1.4,
      h: 0.7,
      fontFace: FONT,
      fontSize: 64,
      color: ICE,
      margin: 0,
    });
    slide.addText(card.study, {
      x: 0.42,
      y: 1.7,
      w: 4.0,
      h: 2.4,
      fontFace: FONT,
      fontSize: card.study.length > 42 ? 22 : 28,
      bold: true,
      color: WHITE,
      margin: 0,
      fit: "shrink",
      valign: "top",
    });
    speakerBadge(slide, card, 0.42, 5.35, 4.0, true);
    kicker(slide, "QUOTE WALL", 5.25, 0.38, 7.4);
    slide.addText("In their words", {
      x: 5.25,
      y: 0.66,
      w: 7.4,
      h: 0.46,
      fontFace: FONT,
      fontSize: 32,
      bold: true,
      color: INK,
      margin: 0,
    });
    slide.addShape("rect", {
      x: 5.25,
      y: 1.32,
      w: 7.55,
      h: 5.52,
      fill: { color: WHITE },
    });
    slide.addShape("rect", {
      x: 5.25,
      y: 1.32,
      w: 0.1,
      h: 5.52,
      fill: { color: hexColor(card.studyBg) },
    });
    slide.addText("“", {
      x: 5.58,
      y: 1.52,
      w: 0.8,
      h: 0.55,
      fontFace: FONT,
      fontSize: 44,
      color: BLUE,
      margin: 0,
    });
    slide.addText(card.quote, {
      x: 5.58,
      y: 2.15,
      w: 6.9,
      h: 3.15,
      fontFace: FONT,
      fontSize: card.quote.length > 140 ? 28 : card.quote.length > 90 ? 34 : 40,
      italic: true,
      color: INK,
      margin: 0,
      fit: "shrink",
      valign: "middle",
    });
    if (card.speaker) {
      personMark(slide, 5.58, 5.52, BLUE, 0.28);
      slide.addText(card.speaker, {
        x: 5.98,
        y: 5.48,
        w: 6.4,
        h: 0.32,
        fontFace: FONT,
        fontSize: 16,
        bold: true,
        color: INK,
        margin: 0,
        fit: "shrink",
      });
    }
    const soloChipW = chipWidth(card.study, 6.9);
    const soloChipH = card.study.length > 42 ? 0.52 : 0.36;
    slide.addShape("roundRect", {
      x: 5.58,
      y: 6.18,
      w: soloChipW,
      h: soloChipH,
      fill: { color: hexColor(card.studyBg) },
      rectRadius: 0.08,
    });
    slide.addText(card.study, {
      x: 5.58,
      y: 6.18,
      w: soloChipW,
      h: soloChipH,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: hexColor(card.studyFg),
      align: "center",
      valign: "middle",
      margin: 0,
      fit: "shrink",
    });
    slide.addText("Snap Snacks", {
      x: 5.25,
      y: 7.16,
      w: 3.2,
      h: 0.22,
      fontFace: FONT,
      fontSize: 11,
      color: MUTED,
      margin: 0,
    });
    slide.addText(String(spec.number), {
      x: W - M - 1.1,
      y: 7.16,
      w: 1.1,
      h: 0.22,
      fontFace: FONT,
      fontSize: 11,
      color: MUTED,
      align: "right",
      margin: 0,
    });
    return;
  }

  const cols =
    spec.quotes.length <= 3
      ? spec.quotes.length
      : spec.quotes.length <= 6
        ? 2
        : 4;
  const rows = Math.ceil(spec.quotes.length / cols);
  const gap = 0.12;
  const top = 1.18;
  const areaW = W - M * 2;
  const areaH = 5.74;
  const colW = (areaW - gap * (cols - 1)) / cols;
  const textW = colW - 0.4;
  const rowSlice = (row: number) =>
    spec.quotes.slice(row * cols, row * cols + cols);
  const bandHFor = (row: number) =>
    rowSlice(row).some((card) => card.study.length > 26) ? 0.72 : 0.64;
  const maxFont = cols <= 2 ? 36 : cols === 3 ? 40 : 26;
  const rowHeights = (font: number) =>
    Array.from({ length: rows }, (_, row) => {
      const slice = rowSlice(row);
      const lines = Math.max(
        ...slice.map((card) => quoteLineCount(card.quote, textW, font, 0.46)),
      );
      return 0.52 + lines * (font / 72) * 1.28 + bandHFor(row);
    });
  let fontPt = 14;
  for (let font = 14; font <= maxFont; font += 1) {
    const heights = rowHeights(font);
    const total =
      heights.reduce((sum, height) => sum + height, 0) + gap * (rows - 1);
    if (total <= areaH) fontPt = font;
    else break;
  }
  const naturalHeights = rowHeights(fontPt);
  const natural =
    naturalHeights.reduce((sum, height) => sum + height, 0) + gap * (rows - 1);
  const spare = Math.max(0, areaH - natural);
  const stretch = rows > 1 || spare / rows < 0.42;
  const heights = naturalHeights.map((height) =>
    stretch ? height + spare / rows : height,
  );
  const blockH =
    heights.reduce((sum, height) => sum + height, 0) + gap * (rows - 1);
  const rowGap = gap;
  const cursor = stretch ? top : top + Math.max(0, (areaH - blockH) / 2);

  spec.quotes.forEach((card, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = M + col * (colW + gap);
    let y = cursor;
    for (let r = 0; r < row; r += 1) y += heights[r] + rowGap;
    const bandH = bandHFor(row);
    const ownLines = quoteLineCount(card.quote, textW, fontPt, 0.46);
    const ownH = 0.52 + ownLines * (fontPt / 72) * 1.28 + bandH;
    const h = stretch ? heights[row] : Math.min(heights[row], Math.max(ownH, 1.7));
    slide.addShape("rect", {
      x,
      y,
      w: colW,
      h,
      fill: { color: WHITE },
    });
    slide.addShape("rect", {
      x,
      y,
      w: 0.08,
      h,
      fill: { color: hexColor(card.studyBg) },
    });
    slide.addText("“", {
      x: x + 0.2,
      y: y + 0.12,
      w: 0.46,
      h: 0.36,
      fontFace: FONT,
      fontSize: Math.min(32, fontPt + 8),
      color: BLUE,
      margin: 0,
    });
    const quoteAreaH = Math.max(0.6, h - bandH - 0.56);
    let cardFont = fontPt;
    const cardMax = Math.min(
      cols === 3 ? 40 : cols <= 2 ? 36 : 28,
      fontPt + (cols >= 4 ? 10 : 10),
    );
    for (let font = cardMax; font >= fontPt; font -= 1) {
      const lines = quoteLineCount(card.quote, textW, font, 0.46);
      if (lines * (font / 72) * 1.28 + 0.08 <= quoteAreaH) {
        cardFont = font;
        break;
      }
    }
    const quoteLines = quoteLineCount(card.quote, textW, cardFont, 0.46);
    const quoteTextH = Math.min(
      quoteAreaH,
      quoteLines * (cardFont / 72) * 1.28 + 0.08,
    );
    slide.addText(card.quote, {
      x: x + 0.22,
      y: y + 0.5 + Math.max(0, (quoteAreaH - quoteTextH) / 2),
      w: textW,
      h: quoteTextH,
      fontFace: FONT,
      fontSize: cardFont,
      italic: true,
      color: INK,
      margin: 0,
      fit: "shrink",
      valign: "middle",
    });
    slide.addShape("rect", {
      x,
      y: y + h - bandH,
      w: colW,
      h: bandH,
      fill: { color: hexColor(card.studyBg) },
    });
    slide.addText(card.speaker || "Speaker", {
      x: x + 0.16,
      y: y + h - bandH + 0.08,
      w: colW - 0.28,
      h: 0.24,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: hexColor(card.studyFg),
      margin: 0,
      fit: "shrink",
    });
    slide.addText(card.study, {
      x: x + 0.16,
      y: y + h - bandH + 0.32,
      w: colW - 0.28,
      h: bandH - 0.38,
      fontFace: FONT,
      fontSize: 11,
      color: hexColor(card.studyFg),
      margin: 0,
      fit: "shrink",
    });
  });
  footer(slide, spec.number);
}

function addThemesSlide(pptx: Pres, spec: ThemesSlide) {
  const slide = pptx.addSlide({ masterName: "SNAP_CONTENT" });
  kicker(slide, "VOICE OF THE CUSTOMER", M, 0.32, 10);
  slide.addText("Grouped by study", {
    x: M,
    y: 0.58,
    w: 12.3,
    h: 0.42,
    fontFace: FONT,
    fontSize: 32,
    bold: true,
    color: INK,
    margin: 0,
  });

  const groups = spec.groups;
  const gap = 0.1;
  const top = 1.2;
  const areaH = 5.72;

  if (groups.length > 0 && groups.length <= 3) {
    const cols = groups.length;
    const cardGap = 0.14;
    const cardW = (W - M * 2 - cardGap * (cols - 1)) / cols;
    const cardH = areaH;
    groups.forEach((group, index) => {
      const x = M + index * (cardW + cardGap);
      slide.addShape("rect", {
        x,
        y: top,
        w: cardW,
        h: cardH,
        fill: { color: WHITE },
      });
      slide.addShape("rect", {
        x,
        y: top,
        w: cardW,
        h: 1.28,
        fill: { color: hexColor(group.studyBg) },
      });
      slide.addText(group.study, {
        x: x + 0.18,
        y: top + 0.22,
        w: cardW - 0.36,
        h: 0.78,
        fontFace: FONT,
        fontSize: group.study.length > 36 ? 16 : 20,
        bold: true,
        color: hexColor(group.studyFg),
        margin: 0,
        fit: "shrink",
        valign: "middle",
      });
      const count = Math.max(1, group.headlines.length);
      const headFont = count === 1 ? 36 : cols === 1 ? 18 : 17;
      const quoteFont = count === 1 ? 28 : 16;
      const bodyTop = top + 1.4;
      const bodyH = cardH - 1.56;
      const itemGap = 0.12;
      const itemH = (bodyH - itemGap * (count - 1)) / count;
      group.headlines.forEach((headline, hi) => {
        const quote = group.quotes[hi]?.trim() ?? "";
        const itemY = bodyTop + hi * (itemH + itemGap);
        slide.addShape("rect", {
          x: x + 0.14,
          y: itemY,
          w: cardW - 0.28,
          h: itemH,
          fill: { color: PAPER },
        });
        slide.addShape("rect", {
          x: x + 0.14,
          y: itemY,
          w: 0.08,
          h: itemH,
          fill: { color: hexColor(group.studyBg) },
        });
        const headLines = quoteLineCount(headline, cardW - 0.62, headFont);
        const headH = Math.min(
          itemH * (quote ? (count === 1 ? 0.38 : 0.48) : 0.8),
          Math.max(0.4, headLines * (headFont / 72) * 1.22 + 0.06),
        );
        const quoteLines = quote
          ? quoteLineCount(quote, cardW - 0.62, quoteFont)
          : 0;
        const speaker = group.speakers[hi]?.trim() ?? "";
        const speakerReserve = count === 1 && speaker ? 0.62 : 0.16;
        const quoteH = quote
          ? count === 1
            ? Math.max(1.1, itemH - 0.28 - headH - 0.36 - speakerReserve)
            : Math.min(
                Math.max(0.4, itemH - headH - 0.7),
                quoteLines * (quoteFont / 72) * 1.28 + 0.08,
              )
          : 0;
        const blockH = headH + (quote ? 0.42 + quoteH : 0.08);
        const blockY =
          count === 1
            ? itemY + 0.28
            : itemY + Math.max(0.12, (itemH - blockH) / 2);
        slide.addText(headline, {
          x: x + 0.34,
          y: blockY,
          w: cardW - 0.58,
          h: headH,
          fontFace: FONT,
          fontSize: headFont,
          bold: true,
          color: INK,
          margin: 0,
          fit: "shrink",
          valign: "top",
        });
        if (quote) {
          slide.addText("“", {
            x: x + 0.32,
            y: blockY + headH - 0.02,
            w: 0.36,
            h: 0.32,
            fontFace: FONT,
            fontSize: count === 1 ? 32 : 20,
            color: hexColor(group.studyBg),
            margin: 0,
          });
          slide.addText(quote, {
            x: x + 0.34,
            y: blockY + headH + 0.28,
            w: cardW - 0.58,
            h: quoteH,
            fontFace: FONT,
            fontSize: quoteFont,
            italic: true,
            color: INK,
            margin: 0,
            fit: "shrink",
            valign: count === 1 ? "middle" : "top",
          });
        }
        if (count === 1 && speaker) {
          slide.addText(speaker, {
            x: x + 0.34,
            y: itemY + itemH - 0.48,
            w: cardW - 0.58,
            h: 0.3,
            fontFace: FONT,
            fontSize: 14,
            bold: true,
            color: MUTED,
            margin: 0,
            fit: "shrink",
          });
        }
      });
    });
    footer(slide, spec.number);
    return;
  }

  const weights = groups.map((group) => (group.headlines.length > 1 ? 1.7 : 1));
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  const bandGaps = gap * Math.max(0, groups.length - 1);
  const bandUnit = (areaH - bandGaps) / Math.max(1, weightSum);

  groups.forEach((group, index) => {
    const bandH = bandUnit * weights[index];
    const y =
      top +
      weights.slice(0, index).reduce((sum, weight) => sum + weight, 0) * bandUnit +
      index * gap;
    slide.addShape("rect", {
      x: M,
      y,
      w: W - M * 2,
      h: bandH,
      fill: { color: WHITE },
    });
    slide.addShape("rect", {
      x: M,
      y,
      w: 3.35,
      h: bandH,
      fill: { color: hexColor(group.studyBg) },
    });
    slide.addText(group.study, {
      x: 0.64,
      y,
      w: 3.05,
      h: bandH,
      fontFace: FONT,
      fontSize: group.study.length > 42 ? 12 : 14,
      bold: true,
      color: hexColor(group.studyFg),
      margin: 0,
      valign: "middle",
      fit: "shrink",
    });
    const lineH = bandH / Math.max(1, group.headlines.length);
    group.headlines.forEach((headline, hi) => {
      const quote = group.quotes[hi]?.trim() ?? "";
      const showQuote = Boolean(quote) && lineH >= 0.52;
      slide.addText(headline, {
        x: 4.05,
        y: y + hi * lineH + 0.04,
        w: 8.6,
        h: showQuote ? lineH * 0.52 : lineH - 0.06,
        fontFace: FONT,
        fontSize: bandH > 1.4 ? 16 : 13,
        bold: true,
        color: INK,
        margin: 0,
        fit: "shrink",
        valign: showQuote ? "bottom" : "middle",
      });
      if (showQuote) {
        slide.addText("“" + quote + "”", {
          x: 4.05,
          y: y + hi * lineH + lineH * 0.52,
          w: 8.6,
          h: lineH * 0.42,
          fontFace: FONT,
          fontSize: 12,
          italic: true,
          color: MUTED,
          margin: 0,
          fit: "shrink",
        });
      }
    });
  });
  footer(slide, spec.number);
}

function addNextSlide(pptx: Pres, number: number) {
  const slide = pptx.addSlide({ masterName: "SNAP_CONTENT" });
  kicker(slide, "IMPLICATIONS & NEXT STEPS", M, 0.32, 12);
  slide.addText("Fill these in with the room", {
    x: M,
    y: 0.58,
    w: 12.3,
    h: 0.4,
    fontFace: FONT,
    fontSize: 32,
    bold: true,
    color: INK,
    margin: 0,
  });
  slide.addText("These rows stay blank until the readout. Type the recommendation, owner, and due date.", {
    x: M,
    y: 1.02,
    w: 12.3,
    h: 0.26,
    fontFace: FONT,
    fontSize: 14,
    color: MUTED,
    margin: 0,
  });

  const header = ["", "Next step", "Owner", "Due"].map((text, index) => ({
    text,
    options: {
      fill: { color: NAVY },
      color: WHITE,
      bold: true,
      align: (index === 0 ? "center" : "left") as "center" | "left",
    },
  }));
  const rows = NEXT_STEP_PROMPTS.map((item, index) => [
    {
      text: String(index + 1).padStart(2, "0"),
      options: {
        align: "center" as const,
        color: BLUE,
        bold: true,
        fill: { color: WHITE },
      },
    },
    {
      text: item.step,
      options: {
        align: "left" as const,
        color: MUTED,
        italic: true,
        fill: { color: WHITE },
      },
    },
    {
      text: item.owner,
      options: {
        align: "left" as const,
        color: MUTED,
        italic: true,
        fill: { color: WHITE },
      },
    },
    {
      text: item.due,
      options: {
        align: "left" as const,
        color: MUTED,
        italic: true,
        fill: { color: WHITE },
      },
    },
  ]);
  slide.addTable([header, ...rows], {
    x: M,
    y: 1.42,
    w: W - M * 2,
    h: 5.45,
    colW: [0.8, 6.53, 2.5, 2.5],
    rowH: 1.05,
    border: [
      { pt: 0, color: PAPER },
      { pt: 0, color: PAPER },
      { pt: 0.5, color: LINE },
      { pt: 0, color: PAPER },
    ],
    fontFace: FONT,
    fontSize: 16,
    color: INK,
    valign: "middle",
    align: "left",
  });
  footer(slide, number);
}

function addAppendixSlide(pptx: Pres, spec: AppendixSlide) {
  const slide = pptx.addSlide({ masterName: "SNAP_CONTENT" });
  kicker(slide, "APPENDIX", M, 0.32, 8);
  slide.addText("Sources and method", {
    x: M,
    y: 0.58,
    w: 12.3,
    h: 0.42,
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
      y: 1.12,
      w: 12.3,
      h: 0.28,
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
  slide.addShape("rect", {
    x: M,
    y: 1.56,
    w: 7.4,
    h: 5.35,
    fill: { color: WHITE },
  });
  slide.addText("REELS IN THIS DECK", {
    x: 0.68,
    y: 1.7,
    w: 6.9,
    h: 0.22,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: BLUE,
    margin: 0,
    charSpacing: 0.8,
  });
  const sources = spec.sources;
  const listTop = 2.02;
  const listH = 4.7;
  const sourceH = sources.length ? listH / sources.length : listH;
  const showQuote = sources.length > 0 && sources.length <= 3;
  sources.forEach((source, index) => {
    const y = listTop + index * sourceH;
    const blockH = sourceH - 0.08;
    const blockY = y;
    slide.addShape("rect", {
      x: 0.68,
      y: blockY + 0.08,
      w: 0.08,
      h: Math.max(0.2, blockH - 0.16),
      fill: { color: hexColor(source.studyBg) },
    });
    slide.addText(String(index + 1).padStart(2, "0"), {
      x: 0.88,
      y: blockY,
      w: 0.46,
      h: showQuote ? 0.36 : blockH,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: BLUE,
      margin: 0,
      valign: "middle",
    });
    const headH = showQuote
      ? sources.length === 1
        ? 1.05
        : Math.min(0.85, blockH * 0.4)
      : blockH * 0.64;
    slide.addText(source.headline, {
      x: 1.38,
      y: blockY + (showQuote ? 0.12 : 0),
      w: 6.2,
      h: headH,
      fontFace: FONT,
      fontSize: sources.length > 5 ? 12 : sources.length === 1 ? 20 : 16,
      bold: true,
      color: INK,
      margin: 0,
      valign: showQuote ? "top" : "bottom",
      fit: "shrink",
    });
    const soloQuote = source.quote.trim();
    const soloQuoteLines = soloQuote
      ? quoteLineCount(soloQuote, 5.7, 18)
      : 0;
    const soloQuoteH =
      sources.length === 1
        ? Math.max(2.6, 6.42 - (blockY + 0.22 + headH))
        : 0.55;
    if (showQuote && soloQuote) {
      if (sources.length === 1) {
        slide.addShape("rect", {
          x: 1.38,
          y: blockY + 0.22 + headH,
          w: 6.15,
          h: soloQuoteH,
          fill: { color: NAVY },
        });
      }
      slide.addText("“" + soloQuote + "”", {
        x: sources.length === 1 ? 1.54 : 1.38,
        y: blockY + (sources.length === 1 ? 0.3 : 0.18) + headH,
        w: sources.length === 1 ? 5.85 : 6.2,
        h: sources.length === 1 ? soloQuoteH - 0.12 : 0.55,
        fontFace: FONT,
        fontSize: sources.length === 1 ? 28 : 13,
        italic: true,
        color: sources.length === 1 ? WHITE : MUTED,
        margin: 0,
        fit: "shrink",
        valign: sources.length === 1 ? "middle" : "top",
      });
    }
    slide.addText(source.study, {
      x: 1.38,
      y: showQuote
        ? blockY + 0.22 + headH + (sources.length === 1 ? soloQuoteH + 0.08 : 0.58)
        : blockY + blockH * 0.66,
      w: 6.2,
      h: 0.3,
      fontFace: FONT,
      fontSize: 12,
      color: MUTED,
      margin: 0,
      valign: "top",
      fit: "shrink",
    });
  });
  if (!sources.length) {
    slide.addText("No reels in this deck.", {
      x: 0.68,
      y: 2.2,
      w: 6.8,
      h: 0.3,
      fontFace: FONT,
      fontSize: 14,
      color: MUTED,
      margin: 0,
    });
  }

  slide.addShape("rect", {
    x: 8.2,
    y: 1.56,
    w: 4.63,
    h: 5.35,
    fill: { color: WHITE },
  });
  slide.addText("STUDIES", {
    x: 8.42,
    y: 1.72,
    w: 4.2,
    h: 0.22,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: BLUE,
    margin: 0,
    charSpacing: 0.8,
  });
  slide.addTable([header, ...rows], {
    x: 8.36,
    y: 2.0,
    w: 4.3,
    colW: [3.35, 0.95],
    border: [
      { pt: 0, color: WHITE },
      { pt: 0, color: WHITE },
      { pt: 0.5, color: LINE },
      { pt: 0, color: WHITE },
    ],
    fontFace: FONT,
    fontSize: 11,
    color: INK,
    valign: "middle",
  });
  const methodTop = Math.min(5.15, 2.15 + 0.42 * (spec.studies.length + 1));
  slide.addText("METHOD", {
    x: 8.42,
    y: methodTop,
    w: 4.2,
    h: 0.22,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: BLUE,
    margin: 0,
    charSpacing: 0.8,
  });
  const method = [
    "Headlines and quotes come from the selected reels.",
    heardLabel(spec.heardScope) +
      " and " +
      saveLabel(spec.saveScope).toLowerCase() +
      " are the counts this account can read.",
    "A count of zero is left off the slides.",
  ].join("\n\n");
  slide.addText(method, {
    x: 8.42,
    y: methodTop + 0.28,
    w: 4.2,
    h: Math.max(0.8, 6.7 - methodTop - 0.28),
    fontFace: FONT,
    fontSize: 12,
    color: INK,
    margin: 0,
    valign: "top",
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
          y: 7.08,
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

function slideNotes(slide: DeckSlide, sample: boolean) {
  const lines: string[] = [];
  if (slide.kind === "title") {
    lines.push(
      slide.title,
      slide.subtitle,
      slide.date,
      slide.studies.map((study) => study.name).join(" · "),
      "",
      photoCreditNotes([slide.photo.id]),
    );
  } else if (slide.kind === "summary") {
    for (const insight of slide.insights) {
      lines.push(insight.headline);
      if (insight.quote.trim()) lines.push("“" + insight.quote.trim() + "”");
      lines.push("");
    }
  } else if (slide.kind === "glance") {
    lines.push(
      slide.tiles.map((tile) => tile.label + " " + tile.value).join(" · "),
    );
    if (slide.chart) lines.push(slide.chart.title);
  } else if (slide.kind === "section") {
    lines.push(slide.study, slide.reelCount + " reels", photoCreditNotes([slide.photo.id]));
    slide.headlines.forEach((headline, index) => {
      lines.push(headline);
      const quote = slide.quotes[index]?.trim();
      if (quote) lines.push("“" + quote + "”");
    });
  } else if (slide.kind === "quotes") {
    for (const card of slide.quotes) {
      lines.push("“" + card.quote.trim() + "”");
      lines.push([card.speaker, card.study].filter(Boolean).join(" · "));
      lines.push("");
    }
  } else if (slide.kind === "themes") {
    for (const group of slide.groups) {
      lines.push(group.study);
      for (const headline of group.headlines) lines.push(headline);
      lines.push("");
    }
  } else if (slide.kind === "next") {
    lines.push("Editable prompts. Add the recommendation, owner, and due date in the room.");
  } else if (slide.kind === "appendix") {
    lines.push(
      slide.reelCount + " reels",
      "Exported " + slide.date,
      slide.studies.map((study) => study.name + " · " + study.count).join("\n"),
      slide.sources.map((source, index) => index + 1 + ". " + source.headline).join("\n"),
      "",
      photoCreditNotes(slide.photoIds),
    );
  }
  if (sample) lines.push("", "Sample engagement figures for this artifact deck.");
  return lines.filter((line, index, all) => line || all[index - 1]).join("\n").trim();
}

function addSlide(pptx: Pres, slide: DeckSlide, sample: boolean, photos: PhotoBank) {
  if (slide.kind === "title") addTitleSlide(pptx, slide, photos);
  else if (slide.kind === "summary") addSummarySlide(pptx, slide);
  else if (slide.kind === "glance") addGlanceSlide(pptx, slide);
  else if (slide.kind === "section") addSectionSlide(pptx, slide, photos);
  else if (slide.kind === "insight") addInsightSlide(pptx, slide, sample, photos);
  else if (slide.kind === "quotes") addQuoteWall(pptx, slide);
  else if (slide.kind === "themes") addThemesSlide(pptx, slide);
  else if (slide.kind === "next") addNextSlide(pptx, slide.number);
  else addAppendixSlide(pptx, slide);
  if (slide.kind !== "insight") {
    const slides = (pptx as Pres & { slides: Slide[] }).slides;
    slides[slides.length - 1]?.addNotes(slideNotes(slide, sample));
  }
}

async function loadPhotoBank(plan: DeckSlide[]): Promise<PhotoBank> {
  const photos: PhotoBank = new Map();
  for (const slide of plan) {
    if (slide.kind !== "title" && slide.kind !== "section" && slide.kind !== "insight") {
      continue;
    }
    if (photos.has(slide.photo.id)) continue;
    const data = await deckPhotoData(slide.photo.file);
    if (data) photos.set(slide.photo.id, data);
  }
  return photos;
}

/** Client-side readout. Photographs are the curated license-free set, never reel stills. */
export async function buildDeckPptx(
  title: string,
  cards: ExportCard[],
  date = new Date(),
  options: DeckBuildOptions = {},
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
  const plan = deckPlan(title, cards, formatDeckDate(date));
  const photos = await loadPhotoBank(plan);
  for (const slide of plan) addSlide(pptx, slide, Boolean(options.sample), photos);
  return pptx;
}

export async function deckPptxBytes(
  title: string,
  cards: ExportCard[],
  date = new Date(),
  options: DeckBuildOptions = {},
) {
  const pptx = await buildDeckPptx(title, cards, date, options);
  const output = await pptx.write({ outputType: "uint8array" });
  return output as Uint8Array;
}
