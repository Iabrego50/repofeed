import type { Color, PDFDocument, PDFFont, PDFPage } from "pdf-lib";
import type { Snack } from "../data";
import { speakerChip, story } from "./reel-story";
import { studyColor } from "./study-color";

export type ExportCard = {
  id: string;
  headline: string;
  quote: string;
  speaker: string;
  study: string;
  topic: string;
  insight: string;
  image: string | null;
  studyBg: string;
  studyFg: string;
};

/** Fields that go on a slide or a digest page. Never invents a quote. */
export function exportCard(item: Snack, image: string | null = null): ExportCard {
  const beats = story(item);
  return {
    id: item.id,
    headline: beats.insight,
    quote: beats.quote,
    speaker: beats.quote ? speakerChip(beats.speaker) : "",
    study: beats.study || beats.topic,
    topic: beats.topic,
    insight: item.detail.trim(),
    image,
    studyBg: studyColor(beats.study || beats.topic).bg,
    studyFg: studyColor(beats.study || beats.topic).fg,
  };
}

export function safeFilename(title: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return base || "reel";
}

function pdfText(value: string) {
  return value
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/—/g, "-")
    .replace(/…/g, "...")
    .replace(/[^\n\r\t\x20-\x7e]/g, "");
}

function wrap(text: string, font: PDFFont, size: number, width: number) {
  const words = pdfText(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (font.widthOfTextAtSize(next, size) <= width) line = next;
    else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function bytesFromDataUrl(dataUrl: string) {
  const comma = dataUrl.indexOf(",");
  const raw = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function embedImage(
  doc: PDFDocument,
  dataUrl: string,
) {
  const bytes = await bytesFromDataUrl(dataUrl);
  if (dataUrl.startsWith("data:image/png")) return doc.embedPng(bytes);
  return doc.embedJpg(bytes);
}

function drawLines(
  page: PDFPage,
  lines: string[],
  font: PDFFont,
  size: number,
  x: number,
  y: number,
  leading: number,
  color?: Color,
) {
  let cursor = y;
  for (const line of lines) {
    page.drawText(line, { x, y: cursor, size, font, color });
    cursor -= leading;
  }
  return cursor;
}

function addReelSlide(pptx: import("pptxgenjs").default, card: ExportCard) {
  const slide = pptx.addSlide();
  slide.background = { color: "F5F6F8" };
  if (card.image) {
    slide.addImage({
      data: card.image,
      x: 0.45,
      y: 0.45,
      w: 4.3,
      h: 6.6,
    });
  }
  const left = card.image ? 5.05 : 0.7;
  const chipW = Math.min(7.6, Math.max(1.8, card.study.length * 0.11 + 0.36));
  slide.addText(card.study, {
    x: left,
    y: 0.48,
    w: chipW,
    h: 0.38,
    fontFace: "Calibri",
    fontSize: 13,
    bold: true,
    color: card.studyFg.replace("#", ""),
    fill: { color: card.studyBg.replace("#", "") },
    margin: 0,
    valign: "middle",
  });
  slide.addText(card.headline, {
    x: left,
    y: 1.05,
    w: 7.6,
    h: 2.1,
    fontFace: "Calibri",
    fontSize: 28,
    color: "12141A",
    margin: 0,
  });
  if (card.quote) {
    slide.addText("“" + card.quote + "”", {
      x: left,
      y: 3.35,
      w: 7.6,
      h: 1.8,
      fontFace: "Calibri",
      fontSize: 18,
      italic: true,
      color: "12141A",
      margin: 0,
    });
    slide.addText([card.speaker, card.study].filter(Boolean).join("  ·  "), {
      x: left,
      y: 5.3,
      w: 7.6,
      h: 0.4,
      fontFace: "Calibri",
      fontSize: 14,
      color: "4E5563",
      margin: 0,
    });
  }
  slide.addText("Snap Snacks", {
    x: left,
    y: 6.85,
    w: 7.6,
    h: 0.28,
    fontFace: "Calibri",
    fontSize: 11,
    color: "4E5563",
    margin: 0,
  });
}

/** Client-side deck: a title slide, then one slide per reel. */
export async function buildDeckPptx(title: string, cards: ExportCard[]) {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: "WIDE", width: 13.333, height: 7.5 });
  pptx.layout = "WIDE";
  pptx.author = "Snap Snacks";
  pptx.title = title || "Research deck";
  const cover = pptx.addSlide();
  cover.background = { color: "F5F6F8" };
  cover.addText("Snap Snacks", {
    x: 0.7,
    y: 2.4,
    w: 12,
    h: 0.4,
    fontFace: "Calibri",
    fontSize: 16,
    color: "3D5CCF",
    margin: 0,
  });
  cover.addText(title || "Research deck", {
    x: 0.7,
    y: 2.9,
    w: 12,
    h: 1.2,
    fontFace: "Calibri",
    fontSize: 36,
    color: "12141A",
    margin: 0,
  });
  for (const card of cards) addReelSlide(pptx, card);
  return pptx;
}

export async function downloadDeckPptx(title: string, cards: ExportCard[]) {
  const pptx = await buildDeckPptx(title, cards);
  await pptx.writeFile({ fileName: safeFilename(title || "research-deck") + ".pptx" });
}

/** Clean PDF digest of the saved set. One reel per page after a short cover. */
export async function buildSavedPdf(cards: ExportCard[]) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const display = await doc.embedFont(StandardFonts.HelveticaBold);
  const text = await doc.embedFont(StandardFonts.Helvetica);
  const ink = rgb(0.071, 0.078, 0.102);
  const muted = rgb(0.306, 0.333, 0.388);
  const accent = rgb(0.239, 0.361, 0.812);
  const paper = rgb(0.961, 0.965, 0.973);

  const cover = doc.addPage([612, 792]);
  cover.drawRectangle({
    x: 0,
    y: 0,
    width: 612,
    height: 792,
    color: paper,
  });
  cover.drawText("Snap Snacks", {
    x: 56,
    y: 700,
    size: 12,
    font: text,
    color: accent,
  });
  cover.drawText("Saved research digest", {
    x: 56,
    y: 656,
    size: 28,
    font: display,
    color: ink,
  });
  cover.drawText(
    cards.length + (cards.length === 1 ? " saved reel" : " saved reels"),
    { x: 56, y: 624, size: 12, font: text, color: muted },
  );

  for (const card of cards) {
    const page = doc.addPage([612, 792]);
    page.drawRectangle({
      x: 0,
      y: 0,
      width: 612,
      height: 792,
      color: rgb(1, 1, 1),
    });
    let y = 736;
    const chip = pdfText(card.study || card.topic);
    const chipW = Math.min(516, text.widthOfTextAtSize(chip, 11) + 16);
    const chipRgb = (hex: string) => {
      const n = hex.replace("#", "");
      return rgb(
        parseInt(n.slice(0, 2), 16) / 255,
        parseInt(n.slice(2, 4), 16) / 255,
        parseInt(n.slice(4, 6), 16) / 255,
      );
    };
    page.drawRectangle({
      x: 48,
      y: y - 4,
      width: chipW,
      height: 18,
      color: chipRgb(card.studyBg),
    });
    page.drawText(chip, {
      x: 56,
      y,
      size: 11,
      font: text,
      color: chipRgb(card.studyFg),
    });
    y -= 28;
    y = drawLines(
      page,
      wrap(card.headline, display, 22, 516),
      display,
      22,
      48,
      y,
      26,
      ink,
    );
    y -= 12;
    if (card.image) {
      try {
        const image = await embedImage(doc, card.image);
        const maxW = 220;
        const maxH = 280;
        const scale = Math.min(maxW / image.width, maxH / image.height);
        const w = image.width * scale;
        const h = image.height * scale;
        page.drawImage(image, { x: 48, y: y - h, width: w, height: h });
        y -= h + 18;
      } catch {
        // A still that cannot be embedded is omitted; the text still exports.
      }
    }
    if (card.quote) {
      y = drawLines(
        page,
        wrap("“" + card.quote + "”", display, 14, 516),
        display,
        14,
        48,
        y,
        18,
        ink,
      );
      y -= 6;
      page.drawText(pdfText([card.speaker, card.study].filter(Boolean).join("  ·  ")), {
        x: 48,
        y,
        size: 11,
        font: text,
        color: muted,
      });
      y -= 24;
    }
    const insight = card.insight.replace(/[“”"]/g, "").trim();
    const quote = card.quote.replace(/[“”"]/g, "").trim();
    if (insight && insight !== quote) {
      drawLines(
        page,
        wrap(card.insight, text, 11, 516).slice(0, 12),
        text,
        11,
        48,
        y,
        15,
        muted,
      );
    }
  }
  return doc.save();
}

export async function downloadSavedPdf(cards: ExportCard[]) {
  const bytes = await buildSavedPdf(cards);
  const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "snap-snacks-saved.pdf";
  link.click();
  URL.revokeObjectURL(url);
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function rasterize(url: string) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = url;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth || 720;
  canvas.height = image.naturalHeight || 1280;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.86);
}

/** Still, poster frame, or a captured video frame. Null when none can be read. */
export async function posterDataUrl(opts: {
  stillSrc?: string;
  clipSrc?: string;
  posterSrc?: string;
}) {
  const candidates = [opts.stillSrc, opts.posterSrc].filter(Boolean) as string[];
  for (const url of candidates) {
    try {
      if (url.startsWith("data:")) return url;
      const data = await rasterize(url);
      if (data) return data;
    } catch {
      try {
        const res = await fetch(url);
        if (res.ok) return blobToDataUrl(await res.blob());
      } catch {
        /* try the next source */
      }
    }
  }
  if (!opts.clipSrc) return null;
  try {
    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.src = opts.clipSrc;
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error("video"));
    });
    video.currentTime = Math.min(0.2, video.duration || 0.2);
    await new Promise<void>((resolve) => {
      video.onseeked = () => resolve();
    });
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 1280;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.86);
  } catch {
    return null;
  }
}
