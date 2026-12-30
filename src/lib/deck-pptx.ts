import type PptxGenJS from "pptxgenjs";
import {
  DECK_FONT,
  DECK_LAYOUT,
  NEXT_STEP_PROMPTS,
  balanceHeadline,
  deckPlan,
  formatDeckDate,
  headlinePointSize,
  heardLabel,
  hexColor,
  highlightRuns,
  insightNotes,
  quotePointSize,
  saveLabel,
  studyPointSize,
  titlePointSize,
  type AppendixSlide,
  type CloseSlide,
  type DeckSlide,
  type GlanceSlide,
  type InsightSlide,
  type QuoteWallSlide,
  type SectionSlide,
  type SignalSlide,
  type SummarySlide,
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

function footer(
  slide: Slide,
  number: number,
  deckTitle: string,
  dark = false,
  x: number = M,
  right: number = W - M,
) {
  const color = dark ? WHITE : MUTED;
  slide.addShape("rect", {
    x,
    y: 7.18,
    w: 0.12,
    h: 0.12,
    fill: { color: dark ? ICE : NAVY },
  });
  slide.addText("SNAP SNACKS", {
    x: x + 0.2,
    y: 7.14,
    w: 1.45,
    h: 0.22,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: dark ? ICE : NAVY,
    margin: 0,
    charSpacing: 0.6,
  });
  const titleX = x + 1.78;
  const pageX = right - 0.55;
  const titleW = Math.max(1.15, pageX - 0.12 - titleX);
  slide.addText(deckTitle, {
    x: titleX,
    y: 7.12,
    w: titleW,
    h: 0.24,
    fontFace: FONT,
    fontSize: 12,
    color,
    margin: 0,
    fit: "shrink",
  });
  slide.addText(String(number), {
    x: pageX,
    y: 7.12,
    w: 0.55,
    h: 0.24,
    fontFace: FONT,
    fontSize: 12,
    color,
    align: "right",
    margin: 0,
  });
}

/** One series stays one color. Extra colors are only for extra series. */
function seriesColors(count: number) {
  if (count <= 1) return [BLUE];
  if (count === 2) return [BLUE, NAVY];
  return [BLUE, NAVY, ICE];
}

function gradePhoto(slide: Slide, x: number, y: number, w: number, h: number) {
  slide.addShape("rect", {
    x,
    y,
    w,
    h,
    fill: { color: NAVY, transparency: 32 },
  });
}

/** Horizontal bars plot the first category at the bottom, so callers pass labels top-to-bottom. */
function addRankedBarChart(
  slide: Slide,
  pptx: Pres,
  series: { name: string; values: number[] }[],
  captions: string[],
  box: { x: number; y: number; w: number; h: number },
  options: {
    stacked?: boolean;
    colors: string[];
    labelColor: string;
    valueLabels: "ctr" | "outEnd";
    valueLabelColor: string;
  },
) {
  const longest = Math.max(0, ...captions.map((caption) => caption.length));
  const labelW = Math.min(
    box.w - 6.2,
    longest > 100 ? 5.45 : longest > 64 ? 4.95 : 4.25,
  );
  const gap = 0.14;
  const chartX = box.x + labelW + gap;
  const chartW = box.w - labelW - gap;
  const rankedLabels = [...captions].reverse();
  slide.addChart(
    pptx.ChartType.bar,
    series.map((item) => ({
      name: item.name,
      labels: rankedLabels,
      values: [...item.values].reverse(),
    })),
    {
      x: chartX,
      y: box.y,
      w: chartW,
      h: box.h,
      barDir: "bar",
      barGrouping: options.stacked ? "stacked" : "clustered",
      barGapWidthPct: options.stacked ? 40 : 50,
      showLegend: true,
      legendPos: "b",
      legendFontSize: 12,
      legendFontFace: FONT,
      legendColor: MUTED,
      showValue: true,
      dataLabelPosition: options.valueLabels,
      dataLabelColor: options.valueLabelColor,
      dataLabelFontSize: 12,
      dataLabelFontFace: FONT,
      dataLabelFontBold: true,
      showTitle: false,
      chartColors: options.colors,
      chartArea: { fill: { color: PAPER } },
      plotArea: { fill: { color: PAPER } },
      catAxisHidden: true,
      catAxisLabelColor: options.labelColor,
      valAxisLabelColor: MUTED,
      catAxisLabelFontSize: 12,
      valAxisLabelFontSize: 12,
      catAxisLabelFontFace: FONT,
      valAxisLabelFontFace: FONT,
      valAxisMajorUnit: 1,
      ...(Math.max(0, ...series.flatMap((item) => item.values)) <= 4
        ? {
            valAxisMaxVal:
              Math.max(1, ...series.flatMap((item) => item.values)) + 1,
          }
        : {}),
      dataBorder: { pt: 0, color: PAPER },
      valGridLine: { color: LINE, size: 0.5 },
      catGridLine: { style: "none" },
    },
  );
  const plotTop = box.y + 0.02;
  const plotBottom = box.y + box.h - 0.7;
  const slot = (plotBottom - plotTop) / Math.max(1, captions.length);
  captions.forEach((caption, index) => {
    slide.addText(caption, {
      x: box.x,
      y: plotTop + index * slot,
      w: labelW,
      h: slot,
      fontFace: FONT,
      fontSize: 12,
      color: options.labelColor,
      margin: 0,
      valign: "middle",
    });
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
    gradePhoto(slide, 0, 0, W, H);
    slide.addShape("rect", {
      x: 0,
      y: 0,
      w: 8.55,
      h: H,
      fill: { color: NAVY, transparency: 34 },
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
    y: 0.56,
    w: 9.4,
    h: 0.46,
    fontFace: FONT,
    fontSize: 32,
    bold: true,
    color: INK,
    margin: 0,
  });
  if (spec.orderedBySignal) {
    slide.addText("Ordered by heard this before plus agree", {
      x: 8.3,
      y: 0.66,
      w: 4.5,
      h: 0.28,
      fontFace: FONT,
      fontSize: 12,
      color: MUTED,
      align: "right",
      margin: 0,
    });
  }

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
    footer(slide, spec.number, spec.deckTitle);
    return;
  }

  if (cards.length === 1) {
    const insight = cards[0];
    slide.addShape("rect", {
      x: 0,
      y: 1.22,
      w: 5.15,
      h: 5.8,
      fill: { color: NAVY },
    });
    slide.addText("“", {
      x: 0.38,
      y: 1.42,
      w: 0.7,
      h: 0.62,
      fontFace: FONT,
      fontSize: 54,
      color: ICE,
      margin: 0,
    });
    if (insight.quote.trim()) {
      slide.addText(insight.quote.trim() + "”", {
        x: 0.72,
        y: 2.15,
        w: 4.05,
        h: 3.15,
        fontFace: FONT,
        fontSize: quotePointSize(insight.quote),
        italic: true,
        color: WHITE,
        margin: 0,
        fit: "shrink",
        valign: "middle",
      });
    }
    if (insight.speaker) {
      personMark(slide, 0.42, 5.48, ICE, 0.28);
      slide.addText(insight.speaker, {
        x: 0.82,
        y: 5.42,
        w: 3.9,
        h: 0.28,
        fontFace: FONT,
        fontSize: 16,
        bold: true,
        color: WHITE,
        margin: 0,
        fit: "shrink",
      });
      slide.addText(insight.study, {
        x: 0.82,
        y: 5.7,
        w: 3.9,
        h: 0.24,
        fontFace: FONT,
        fontSize: 12,
        color: "C5CAD3",
        margin: 0,
        fit: "shrink",
      });
    }
    const chipW = Math.min(7.2, chipWidth(insight.study, 7.2));
    slide.addShape("roundRect", {
      x: 5.5,
      y: 1.42,
      w: chipW,
      h: 0.34,
      fill: { color: hexColor(insight.studyBg) },
      rectRadius: 0.08,
    });
    slide.addText(insight.study, {
      x: 5.5,
      y: 1.42,
      w: chipW,
      h: 0.34,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: hexColor(insight.studyFg),
      align: "center",
      valign: "middle",
      margin: 0,
      fit: "shrink",
    });
    addBalancedHeadline(slide, insight.headline, 5.5, 1.96, 7.25, 2.4, false);
    if (insight.soWhat) {
      slide.addText(insight.soWhat, {
        x: 5.5,
        y: 4.55,
        w: 7.25,
        h: 0.7,
        fontFace: FONT,
        fontSize: 16,
        color: NAVY,
        margin: 0,
      });
    }
    footer(slide, spec.number, spec.deckTitle);
    return;
  }

  const cols = cards.length;
  const gap = 0.16;
  const top = 1.22;
  const cardW = (W - M * 2 - gap * (cols - 1)) / cols;
  const cardH = 5.68;
  cards.forEach((insight, index) => {
    const x = M + index * (cardW + gap);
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
      h: 0.08,
      fill: { color: hexColor(insight.studyBg) },
    });
    slide.addText(String(index + 1).padStart(2, "0"), {
      x: x + 0.2,
      y: top + 0.24,
      w: 0.7,
      h: 0.28,
      fontFace: FONT,
      fontSize: 14,
      bold: true,
      color: BLUE,
      margin: 0,
    });
    const chipW = Math.min(cardW - 0.4, chipWidth(insight.study, cardW - 0.4));
    slide.addShape("roundRect", {
      x: x + 0.2,
      y: top + 0.6,
      w: chipW,
      h: insight.study.length > 28 ? 0.46 : 0.32,
      fill: { color: hexColor(insight.studyBg) },
      rectRadius: 0.08,
    });
    slide.addText(insight.study, {
      x: x + 0.2,
      y: top + 0.6,
      w: chipW,
      h: insight.study.length > 28 ? 0.46 : 0.32,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: hexColor(insight.studyFg),
      align: "center",
      valign: "middle",
      margin: 0,
      fit: "shrink",
    });
    const headTop = top + (insight.study.length > 28 ? 1.2 : 1.06);
    const reserve = insight.soWhat ? 0.78 : 0.28;
    const headMax = Math.max(1.6, top + cardH - reserve - headTop);
    addBalancedHeadline(
      slide,
      insight.headline,
      x + 0.2,
      headTop,
      cardW - 0.4,
      headMax,
      false,
      32,
    );
    if (insight.soWhat) {
      slide.addText(insight.soWhat, {
        x: x + 0.2,
        y: top + cardH - 0.62,
        w: cardW - 0.4,
        h: 0.48,
        fontFace: FONT,
        fontSize: 12,
        color: NAVY,
        margin: 0,
        fit: "shrink",
      });
    }
  });
  footer(slide, spec.number, spec.deckTitle);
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
  const dense =
    (spec.chart?.labels.length ?? 0) > 5 &&
    Boolean(spec.chart?.labels.some((label) => /^\d{2}\s/.test(label)));
  const tileGap = 0.12;
  const tileTop = 1.16;
  let chartTop = 2.78;

  if (dense) {
    const band = [...primary, ...secondary];
    const bandH = 0.7;
    const bandW =
      (W - M * 2 - tileGap * (Math.max(1, band.length) - 1)) /
      Math.max(1, band.length);
    band.forEach((tile, index) => {
      const x = M + index * (bandW + tileGap);
      slide.addShape("rect", {
        x,
        y: tileTop,
        w: bandW,
        h: bandH,
        fill: { color: WHITE },
      });
      slide.addShape("rect", {
        x,
        y: tileTop,
        w: bandW,
        h: 0.05,
        fill: { color: index < primary.length ? (index === 0 ? NAVY : BLUE) : NAVY },
      });
      slide.addText(String(tile.value), {
        x: x + 0.1,
        y: tileTop + 0.1,
        w: bandW - 0.18,
        h: 0.34,
        fontFace: FONT,
        fontSize: 22,
        bold: true,
        color: NAVY,
        margin: 0,
      });
      slide.addText(tile.label, {
        x: x + 0.1,
        y: tileTop + 0.42,
        w: bandW - 0.18,
        h: 0.22,
        fontFace: FONT,
        fontSize: 12,
        color: MUTED,
        margin: 0,
        fit: "shrink",
      });
    });
    chartTop = 2.02;
  } else {
    const tileH = 1.42;
    const tileW =
      (W - M * 2 - tileGap * (Math.max(1, primary.length) - 1)) /
      Math.max(1, primary.length);

    primary.forEach((tile, index) => {
      const x = M + index * (tileW + tileGap);
      slide.addShape("rect", {
        x,
        y: tileTop,
        w: tileW,
        h: tileH,
        fill: { color: WHITE },
      });
      slide.addShape("rect", {
        x,
        y: tileTop,
        w: tileW,
        h: 0.06,
        fill: { color: index === 0 ? NAVY : BLUE },
      });
      slide.addText(String(tile.value), {
        x: x + 0.2,
        y: tileTop + 0.22,
        w: tileW - 0.32,
        h: 0.66,
        fontFace: FONT,
        fontSize: 36,
        bold: true,
        color: NAVY,
        margin: 0,
      });
      slide.addText(tile.label, {
        x: x + 0.2,
        y: tileTop + 0.94,
        w: tileW - 0.32,
        h: 0.32,
        fontFace: FONT,
        fontSize: 14,
        color: MUTED,
        margin: 0,
        fit: "shrink",
      });
    });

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
  }

  if (spec.chart) {
    slide.addText(spec.chart.title, {
      x: M,
      y: chartTop,
      w: W - M * 2,
      h: 0.26,
      fontFace: FONT,
      fontSize: 14,
      bold: true,
      color: NAVY,
      margin: 0,
    });
    const horizontal = spec.chart.labels.some((label) => label.length > 8);
    const chartBox = {
      x: M,
      y: chartTop + 0.28,
      w: W - M * 2,
      h: 6.98 - (chartTop + 0.28),
    };
    if (horizontal && spec.chart.labels.some((label) => label.length > 28)) {
      addRankedBarChart(
        slide,
        pptx,
        spec.chart.series,
        spec.chart.labels,
        chartBox,
        {
          colors: seriesColors(spec.chart.series.length),
          labelColor: INK,
          valueLabels: "outEnd",
          valueLabelColor: NAVY,
        },
      );
    } else {
      const chartLabels = horizontal
        ? [...spec.chart.labels].reverse()
        : spec.chart.labels;
      slide.addChart(
        pptx.ChartType.bar,
        spec.chart.series.map((series) => ({
          name: series.name,
          labels: chartLabels,
          values: horizontal ? [...series.values].reverse() : series.values,
        })),
        {
          x: chartBox.x,
          y: chartBox.y,
          w: chartBox.w,
          h: chartBox.h,
          barDir: horizontal ? "bar" : "col",
          barGrouping: "clustered",
          barGapWidthPct: 50,
          showLegend: true,
          legendPos: "b",
          legendFontSize: 12,
          legendFontFace: FONT,
          legendColor: MUTED,
          showValue: true,
          dataLabelPosition: "outEnd",
          dataLabelColor: NAVY,
          dataLabelFontSize: 12,
          dataLabelFontFace: FONT,
          dataLabelFontBold: true,
          showTitle: false,
          chartColors: seriesColors(spec.chart.series.length),
          chartArea: { fill: { color: PAPER } },
          plotArea: { fill: { color: PAPER } },
          catAxisLabelColor: MUTED,
          valAxisLabelColor: MUTED,
          catAxisLabelFontSize: 12,
          valAxisLabelFontSize: 12,
          catAxisLabelFontFace: FONT,
          valAxisLabelFontFace: FONT,
          valAxisMajorUnit: 1,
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
  }
  footer(slide, spec.number, spec.deckTitle);
}

function addSectionSlide(pptx: Pres, spec: SectionSlide, photos: PhotoBank) {
  const slide = pptx.addSlide({ masterName: "SNAP_SECTION" });
  const accent = hexColor(spec.studyBg);
  const hasPhoto = coverPhoto(slide, photos, spec.photo, 0, 0, W, H);
  if (hasPhoto) gradePhoto(slide, 0, 0, W, H);
  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: W,
    h: H,
    fill: { color: hasPhoto ? NAVY : accent, transparency: hasPhoto ? 42 : 0 },
  });
  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: 0.16,
    h: H,
    fill: { color: accent },
  });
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
  const cardGap = 0.12;
  const cardH = Math.max(
    0.78,
    (listBottom - listTop - cardGap * Math.max(0, heads.length - 1)) /
      Math.max(1, heads.length),
  );
  heads.forEach((headline, index) => {
    const y = listTop + index * (cardH + cardGap);
    slide.addShape("rect", {
      x: 0.7,
      y,
      w: 11.15,
      h: cardH,
      fill: { color: WHITE },
    });
    slide.addText(String(index + 1).padStart(2, "0"), {
      x: 0.9,
      y,
      w: 0.56,
      h: cardH,
      fontFace: FONT,
      fontSize: 16,
      bold: true,
      color: hexColor(spec.studyBg),
      margin: 0,
      valign: "middle",
    });
    slide.addText(headline, {
      x: 1.56,
      y: y + 0.1,
      w: 10.0,
      h: cardH - 0.2,
      fontFace: FONT,
      fontSize: headline.length > 110 ? 16 : headline.length > 78 ? 18 : 20,
      bold: true,
      color: INK,
      margin: 0,
      valign: "middle",
      fit: "shrink",
    });
  });
  footer(slide, spec.number, spec.deckTitle, true);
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
    fontSize: 12,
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

function addBalancedHeadline(
  slide: Slide,
  text: string,
  x: number,
  y: number,
  w: number,
  maxH: number,
  onDark: boolean,
  maxSize = 44,
) {
  let size = Math.min(maxSize, headlinePointSize(text));
  let lines = balanceHeadline(text, w, size);
  while (size > 16 && lines.length * (size / 72) * 1.16 > maxH) {
    size -= 1;
    lines = balanceHeadline(text, w, size);
  }
  const highlight = highlightRuns(text).highlight;
  const runs: { text: string; options: { color: string; bold: boolean; breakLine?: boolean } }[] = [];
  lines.forEach((line, lineIndex) => {
    const words = line.split(" ");
    const hitAt = words.findIndex(
      (word) => word.replace(/[^\p{L}\p{N}’']/gu, "") === highlight.replace(/[^\p{L}\p{N}’']/gu, ""),
    );
    const pieces =
      hitAt < 0
        ? [{ text: line, hit: false }]
        : [
            hitAt ? { text: words.slice(0, hitAt).join(" ") + " ", hit: false } : null,
            { text: words[hitAt], hit: true },
            hitAt < words.length - 1
              ? { text: " " + words.slice(hitAt + 1).join(" "), hit: false }
              : null,
          ].filter((piece): piece is { text: string; hit: boolean } => Boolean(piece));
    pieces.forEach((piece, pieceIndex) => {
      runs.push({
        text: piece.text,
        options: {
          color: piece.hit ? (onDark ? ICE : BLUE) : onDark ? WHITE : INK,
          bold: true,
          breakLine: pieceIndex === pieces.length - 1 && lineIndex < lines.length - 1,
        },
      });
    });
  });
  const h = Math.min(maxH, Math.max(0.42, lines.length * (size / 72) * 1.16 + 0.06));
  slide.addText(runs, {
    x,
    y,
    w,
    h,
    fontFace: FONT,
    fontSize: size,
    margin: 0,
    valign: "top",
    fit: "shrink",
  });
  return h;
}

function evidenceStrip(
  slide: Slide,
  tiles: InsightSlide["evidence"],
  x: number,
  y: number,
  w: number,
  dark = false,
) {
  if (!tiles.length) return 0;
  const gap = 0.1;
  const h = 0.86;
  const tileW = (w - gap * (tiles.length - 1)) / tiles.length;
  tiles.forEach((tile, index) => {
    const tx = x + index * (tileW + gap);
    slide.addShape("rect", {
      x: tx,
      y,
      w: tileW,
      h,
      fill: { color: dark ? "123E66" : WHITE },
    });
    metricMark(slide, tile.key, tx + 0.12, y + 0.16, 0.2, ICE);
    slide.addText(String(tile.value), {
      x: tx + 0.38,
      y: y + 0.08,
      w: tileW - 0.48,
      h: 0.4,
      fontFace: FONT,
      fontSize: 22,
      bold: true,
      color: dark ? WHITE : NAVY,
      margin: 0,
      valign: "middle",
    });
    slide.addText(tile.label, {
      x: tx + 0.12,
      y: y + 0.5,
      w: tileW - 0.22,
      h: 0.28,
      fontFace: FONT,
      fontSize: 12,
      color: dark ? WHITE : MUTED,
      margin: 0,
      fit: "shrink",
    });
  });
  return h;
}

function reactionBar(
  slide: Slide,
  parts: InsightSlide["reactions"],
  x: number,
  y: number,
  w: number,
  dark = false,
) {
  if (!parts.length) return 0;
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const colors = { agree: ICE, surprised: BLUE, pushBack: "8AA0B8" };
  let cursor = x;
  parts.forEach((part) => {
    const pw = Math.max(0.12, (part.value / total) * w);
    slide.addShape("rect", {
      x: cursor,
      y,
      w: Math.min(pw, x + w - cursor),
      h: 0.16,
      fill: { color: colors[part.key] },
    });
    cursor += pw;
  });
  slide.addText(
    parts.map((part) => part.label + " " + part.value).join("    "),
    {
      x,
      y: y + 0.22,
      w,
      h: 0.24,
      fontFace: FONT,
      fontSize: 12,
      color: dark ? WHITE : MUTED,
      margin: 0,
      fit: "shrink",
    },
  );
  return 0.5;
}

function quoteOnNavy(
  slide: Slide,
  quote: string,
  speaker: string,
  study: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  slide.addShape("rect", {
    x,
    y,
    w,
    h,
    fill: { color: NAVY },
  });
  slide.addText("“", {
    x: x + 0.18,
    y: y + 0.16,
    w: 0.48,
    h: 0.56,
    fontFace: FONT,
    fontSize: 48,
    color: ICE,
    margin: 0,
  });
  if (quote) {
    slide.addText(quote + "”", {
      x: x + 0.62,
      y: y + 0.28,
      w: w - 0.9,
      h: Math.max(1.1, h - 1.2),
      fontFace: FONT,
      fontSize: quotePointSize(quote),
      italic: true,
      color: WHITE,
      margin: 0,
      fit: "shrink",
      valign: "middle",
    });
  }
  if (speaker) {
    personMark(slide, x + 0.28, y + h - 0.58, ICE, 0.26);
    slide.addText(speaker, {
      x: x + 0.64,
      y: y + h - 0.62,
      w: w - 0.92,
      h: 0.24,
      fontFace: FONT,
      fontSize: 14,
      bold: true,
      color: WHITE,
      margin: 0,
      fit: "shrink",
    });
    slide.addText(study, {
      x: x + 0.64,
      y: y + h - 0.38,
      w: w - 0.92,
      h: 0.22,
      fontFace: FONT,
      fontSize: 12,
      color: "C5CAD3",
      margin: 0,
      fit: "shrink",
    });
  }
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
  const chip = card.study || "Study";

  if (spec.layout === 2) {
    const hasPhoto = coverPhoto(slide, photos, spec.photo, 0, 0, W, H);
    if (hasPhoto) gradePhoto(slide, 0, 0, W, H);
    slide.addShape("rect", {
      x: 0,
      y: 0,
      w: W,
      h: H,
      fill: { color: NAVY, transparency: hasPhoto ? 28 : 0 },
    });
    slide.addShape("rect", {
      x: 0.48,
      y: 0.36,
      w: 8.55,
      h: 6.58,
      fill: { color: NAVY },
    });
    slide.addText("INSIGHT  " + String(spec.insightIndex).padStart(2, "0"), {
      x: 0.78,
      y: 0.54,
      w: 5.2,
      h: 0.24,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: ICE,
      margin: 0,
      charSpacing: 1,
    });
    slide.addText(chip, {
      x: 0.78,
      y: 0.84,
      w: 7.9,
      h: 0.28,
      fontFace: FONT,
      fontSize: 14,
      bold: true,
      color: ICE,
      margin: 0,
      fit: "shrink",
    });
    const headH = addBalancedHeadline(slide, card.headline, 0.78, 1.22, 7.95, 1.85, true);
    let y = 1.22 + headH + 0.16;
    if (quote) {
      slide.addText("“", {
        x: 0.7,
        y: y - 0.06,
        w: 0.4,
        h: 0.4,
        fontFace: FONT,
        fontSize: 36,
        color: ICE,
        margin: 0,
      });
      slide.addText(quote + "”", {
        x: 1.12,
        y,
        w: 7.5,
        h: 1.45,
        fontFace: FONT,
        fontSize: quotePointSize(quote),
        italic: true,
        color: WHITE,
        margin: 0,
        fit: "shrink",
      });
      y += 1.72;
    }
    if (card.speaker) {
      slide.addText(card.speaker + (card.study ? "  ·  " + card.study : ""), {
        x: 0.78,
        y,
        w: 7.9,
        h: 0.26,
        fontFace: FONT,
        fontSize: 13,
        color: "C5CAD3",
        margin: 0,
        fit: "shrink",
      });
      y += 0.34;
    }
    const block = (spec.evidence.length ? 0.98 : 0) + (spec.reactions.length ? 0.5 : 0);
    const pinned = Math.max(y, 6.42 - block);
    const stripH = evidenceStrip(slide, spec.evidence, 0.78, pinned, 7.9, true);
    reactionBar(
      slide,
      spec.reactions,
      0.78,
      pinned + (stripH ? stripH + 0.12 : 0),
      7.9,
      true,
    );
  } else {
    const photoLeft = spec.layout === 0;
    const photoX = photoLeft ? 0 : 7.55;
    const photoW = 5.78;
    const photoH = 7.02;
    const hasPhoto = coverPhoto(slide, photos, spec.photo, photoX, 0, photoW, photoH);
    if (hasPhoto) gradePhoto(slide, photoX, 0, photoW, photoH);
    quoteOnNavy(
      slide,
      quote,
      card.speaker,
      card.study,
      photoX,
      3.05,
      photoW,
      photoH - 3.05,
    );
    const copyX = photoLeft ? 6.08 : 0.48;
    const copyW = 6.7;
    slide.addText("INSIGHT  " + String(spec.insightIndex).padStart(2, "0"), {
      x: copyX,
      y: 0.32,
      w: copyW,
      h: 0.22,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: BLUE,
      margin: 0,
      charSpacing: 1,
    });
    const chipW = Math.min(copyW, chipWidth(chip, copyW));
    const chipH = chip.length > 36 ? 0.46 : 0.32;
    slide.addShape("roundRect", {
      x: copyX,
      y: 0.6,
      w: chipW,
      h: chipH,
      fill: { color: hexColor(card.studyBg) },
      rectRadius: 0.08,
    });
    slide.addText(chip, {
      x: copyX,
      y: 0.6,
      w: chipW,
      h: chipH,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: hexColor(card.studyFg),
      align: "center",
      valign: "middle",
      margin: 0,
      fit: "shrink",
    });
    const headTop = 0.6 + chipH + 0.16;
    const headH = addBalancedHeadline(slide, card.headline, copyX, headTop, copyW, 2.35, false);
    const afterHead = headTop + headH + 0.22;
    const block = (spec.evidence.length ? 0.98 : 0) + (spec.reactions.length ? 0.5 : 0);
    let y = Math.max(afterHead, 6.48 - block);
    const stripH = evidenceStrip(slide, spec.evidence, copyX, y, copyW);
    if (stripH) y += stripH + 0.14;
    reactionBar(slide, spec.reactions, copyX, y, copyW);
    if (
      !spec.evidence.length &&
      !spec.reactions.length &&
      card.insight.trim() &&
      card.insight.trim() !== card.headline.trim()
    ) {
      slide.addText(card.insight.trim(), {
        x: copyX,
        y: afterHead,
        w: copyW,
        h: 1.4,
        fontFace: FONT,
        fontSize: 15,
        color: MUTED,
        margin: 0,
        fit: "shrink",
      });
    }
  }

  footer(slide, spec.number, spec.deckTitle, spec.layout === 2);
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
    footer(slide, spec.number, spec.deckTitle);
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
    slide.addText(card.quote.replace(/[”"]\s*$/, "") + "”", {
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
    footer(slide, spec.number, spec.deckTitle, false, 5.25);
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
  const heights = naturalHeights.map((height) => height + spare / rows);
  const rowGap = gap;
  const cursor = top;

  spec.quotes.forEach((card, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = M + col * (colW + gap);
    let y = cursor;
    for (let r = 0; r < row; r += 1) y += heights[r] + rowGap;
    const bandH = bandHFor(row);
    const h = heights[row];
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
    slide.addText(card.quote.replace(/[”"]\s*$/, "") + "”", {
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
      fontSize: 12,
      color: hexColor(card.studyFg),
      margin: 0,
      fit: "shrink",
    });
  });
  footer(slide, spec.number, spec.deckTitle);
}

function addSignalSlide(pptx: Pres, spec: SignalSlide) {
  const slide = pptx.addSlide({ masterName: "SNAP_CONTENT" });
  kicker(slide, "SIGNAL STRENGTH", M, 0.32, 8);
  slide.addText("Where the response is strongest", {
    x: M,
    y: 0.56,
    w: 12.3,
    h: 0.42,
    fontFace: FONT,
    fontSize: 32,
    bold: true,
    color: INK,
    margin: 0,
  });
  slide.addText(
    "Ranked by " + spec.heardLabel.toLowerCase() + " plus agree. Counts come only from this deck.",
    {
      x: M,
      y: 1.04,
      w: 12.3,
      h: 0.26,
      fontFace: FONT,
      fontSize: 14,
      color: MUTED,
      margin: 0,
    },
  );
  addRankedBarChart(
    slide,
    pptx,
    [
      { name: spec.heardLabel, values: spec.rows.map((row) => row.heard) },
      { name: "Agree", values: spec.rows.map((row) => row.agree) },
    ],
    spec.rows.map(
      (row) => String(row.rank).padStart(2, "0") + "  " + row.headline,
    ),
    { x: M, y: 1.42, w: W - M * 2, h: 5.52 },
    {
      stacked: true,
      colors: [BLUE, NAVY],
      labelColor: INK,
      valueLabels: "ctr",
      valueLabelColor: WHITE,
    },
  );
  footer(slide, spec.number, spec.deckTitle);
}

function addCloseSlide(pptx: Pres, spec: CloseSlide, photos: PhotoBank) {
  const slide = pptx.addSlide({ masterName: "SNAP_TITLE" });
  const panelW = 7.15;
  const hasPhoto = coverPhoto(slide, photos, spec.photo, panelW, 0, W - panelW, H);
  if (hasPhoto) gradePhoto(slide, panelW, 0, W - panelW, H);
  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: panelW,
    h: H,
    fill: { color: NAVY },
  });
  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: 0.16,
    h: H,
    fill: { color: BLUE },
  });
  slide.addText("SNAP SNACKS", {
    x: 0.62,
    y: 0.48,
    w: 6,
    h: 0.24,
    fontFace: FONT,
    fontSize: 13,
    bold: true,
    color: ICE,
    margin: 0,
    charSpacing: 1.4,
  });
  slide.addText("Thank you", {
    x: 0.62,
    y: 1.7,
    w: 6.2,
    h: 0.9,
    fontFace: FONT,
    fontSize: 54,
    bold: true,
    color: WHITE,
    margin: 0,
  });
  slide.addText("Questions", {
    x: 0.62,
    y: 2.62,
    w: 6.2,
    h: 0.5,
    fontFace: FONT,
    fontSize: 28,
    color: ICE,
    margin: 0,
  });
  slide.addText(spec.deckTitle, {
    x: 0.62,
    y: 3.28,
    w: 6.2,
    h: 0.56,
    fontFace: FONT,
    fontSize: 16,
    color: "C5CAD3",
    margin: 0,
    fit: "shrink",
  });
  let x = 0.62;
  let y = 4.12;
  for (const study of spec.studies) {
    const w = chipWidth(study.name, 4.2);
    if (x + w > 6.85) {
      x = 0.62;
      y += 0.44;
    }
    if (y > 6.5) break;
    slide.addShape("roundRect", {
      x,
      y,
      w,
      h: 0.34,
      fill: { color: hexColor(study.bg) },
      rectRadius: 0.08,
    });
    slide.addText(study.name, {
      x,
      y,
      w,
      h: 0.34,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: hexColor(study.fg),
      align: "center",
      valign: "middle",
      margin: 0,
      fit: "shrink",
    });
    x += w + 0.12;
  }
  footer(slide, spec.number, spec.deckTitle, true, 0.62);
}

function addNextSlide(pptx: Pres, number: number, deckTitle: string) {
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
  footer(slide, number, deckTitle);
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
    fontSize: 12,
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
    fontSize: 12,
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
    fontSize: 12,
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
    fontSize: 12,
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
  footer(slide, spec.number, spec.deckTitle);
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
  } else if (slide.kind === "signal") {
    lines.push(slide.heardLabel + " plus agree");
    for (const row of slide.rows) {
      lines.push(row.rank + ". " + row.headline + " · " + row.score);
    }
  } else if (slide.kind === "next") {
    lines.push("Editable prompts. Add the recommendation, owner, and due date in the room.");
  } else if (slide.kind === "close") {
    lines.push("Thank you", "Questions", slide.deckTitle, photoCreditNotes([slide.photo.id]));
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
  else if (slide.kind === "signal") addSignalSlide(pptx, slide);
  else if (slide.kind === "section") addSectionSlide(pptx, slide, photos);
  else if (slide.kind === "insight") addInsightSlide(pptx, slide, sample, photos);
  else if (slide.kind === "quotes") addQuoteWall(pptx, slide);
  else if (slide.kind === "next") addNextSlide(pptx, slide.number, slide.deckTitle);
  else if (slide.kind === "close") addCloseSlide(pptx, slide, photos);
  else addAppendixSlide(pptx, slide);
  if (slide.kind !== "insight") {
    const slides = (pptx as Pres & { slides: Slide[] }).slides;
    slides[slides.length - 1]?.addNotes(slideNotes(slide, sample));
  }
}

async function loadPhotoBank(plan: DeckSlide[]): Promise<PhotoBank> {
  const photos: PhotoBank = new Map();
  for (const slide of plan) {
    if (
      slide.kind !== "title" &&
      slide.kind !== "section" &&
      slide.kind !== "insight" &&
      slide.kind !== "close"
    ) {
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
