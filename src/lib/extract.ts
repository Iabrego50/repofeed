// Client-side text extraction for research source files.

/** Formats with a dedicated reader. Shown in the upload UI as the headline list. */
export const ACCEPTED_EXTENSIONS = [
  "txt", "md", "csv", "tsv", "json", "vtt", "srt", "pdf", "docx", "pptx", "xlsx",
  "xls", "html", "rtf", "odt", "odp", "ods",
] as const;

/**
 * Anything else is sniffed: Office/OpenDocument/PDF files with the wrong (or no)
 * extension are routed to the right reader, and any file that decodes as plain
 * text (logs, YAML, XML, code, exports from other tools) is read as text.
 * Only genuinely binary files are refused, with a reason the user can act on.
 */
const AUDIO_VIDEO = ["mp3", "m4a", "wav", "aac", "ogg", "flac", "mp4", "mov", "m4v", "webm", "avi", "mkv"];
const IMAGES = ["png", "jpg", "jpeg", "gif", "webp", "heic", "bmp", "tif", "tiff"];
const LEGACY_OFFICE: Record<string, string> = { doc: ".docx", ppt: ".pptx", pages: ".docx or PDF", key: ".pptx or PDF", numbers: ".xlsx or CSV" };

/** A reason this kind of file can't be read, or null if it is worth trying. */
export function unsupportedReason(ext: string): string | null {
  if (AUDIO_VIDEO.includes(ext)) {
    return "Audio and video can't be read yet. Upload the transcript instead (.vtt, .srt, .txt or .docx).";
  }
  if (IMAGES.includes(ext)) {
    return "Images can't be read yet. Upload the text, or a PDF that has selectable text.";
  }
  if (ext in LEGACY_OFFICE) {
    return `.${ext} is an older format. Save it as ${LEGACY_OFFICE[ext]} and upload that.`;
  }
  return null;
}

export const MAX_FILE_BYTES = 25 * 1024 * 1024;

export function extensionOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i < 0 ? "" : name.slice(i + 1).toLowerCase();
}

/** Strips cue numbers and timestamps from subtitle files, keeping spoken text. */
export function cleanSubtitles(text: string): string {
  return text
    .replace(/^WEBVTT.*$/m, "")
    .split(/\r?\n/)
    .filter(
      (line) =>
        !/^\d+$/.test(line.trim()) &&
        !/-->/.test(line) &&
        !/^(NOTE|STYLE|REGION)\b/.test(line.trim()),
    )
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function extractPdf(buf: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pages.push(
      content.items
        .map((it) => ("str" in it ? it.str + (it.hasEOL ? "\n" : " ") : ""))
        .join(""),
    );
  }
  return pages.join("\n\n");
}

async function extractDocx(buf: ArrayBuffer): Promise<string> {
  const mammoth = await import("mammoth");
  const res = await mammoth.extractRawText({ arrayBuffer: buf });
  return res.value;
}

const decodeXml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

async function extractPptx(buf: ArrayBuffer): Promise<string> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(buf);
  const slideNum = (p: string) => Number(p.match(/(\d+)\.xml$/)?.[1] ?? 0);
  const slides = Object.keys(zip.files)
    .filter((p) => /^ppt\/(slides|notesSlides)\/(slide|notesSlide)\d+\.xml$/.test(p))
    .sort((a, b) => slideNum(a) - slideNum(b) || a.localeCompare(b));
  const out: string[] = [];
  for (const path of slides) {
    const xml = await zip.files[path].async("string");
    const paras = xml.split(/<\/a:p>/).map((p) =>
      Array.from(p.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g), (m) => decodeXml(m[1])).join(""),
    );
    const text = paras.filter(Boolean).join("\n");
    if (text) out.push(`${path.includes("notes") ? "Notes" : "Slide"} ${slideNum(path)}:\n${text}`);
  }
  return out.join("\n\n");
}

/** Visible text of an HTML document, without scripts, styles or markup. */
export function htmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script, style, noscript, template, svg, head").forEach((el) => el.remove());
  doc.querySelectorAll("br").forEach((el) => el.replaceWith("\n"));
  doc
    .querySelectorAll("p, div, li, tr, h1, h2, h3, h4, h5, h6, section, article, blockquote, table")
    .forEach((el) => el.append("\n"));
  return (doc.body?.textContent ?? "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const RTF_SKIPPED_GROUPS = new Set([
  "fonttbl", "colortbl", "stylesheet", "info", "pict", "themedata", "datastore", "generator",
  "listtable", "listoverridetable", "rsidtbl", "latentstyles", "header", "footer", "footnote",
  "object", "fldinst", "xmlnstbl", "colorschememapping",
]);

/** Plain text of an RTF document: body text only, without control words or metadata groups. */
export function rtfToText(rtf: string): string {
  let out = "";
  let i = 0;
  const n = rtf.length;
  /** Skips the rest of the group we are inside (opening brace already consumed). */
  const skipGroup = () => {
    let depth = 1;
    while (i < n && depth > 0) {
      const c = rtf[i];
      if (c === "\\") i += 2;
      else {
        if (c === "{") depth++;
        else if (c === "}") depth--;
        i++;
      }
    }
  };
  while (i < n) {
    const c = rtf[i];
    if (c === "{") {
      i++;
      // A group that opens with \* or a known destination holds no body text.
      const m = /^\\(\*)?\\?([a-zA-Z]+)?/.exec(rtf.slice(i, i + 40));
      if (m && (m[1] || (m[2] && RTF_SKIPPED_GROUPS.has(m[2])))) skipGroup();
    } else if (c === "}") {
      i++;
    } else if (c === "\\") {
      const next = rtf[i + 1];
      if (next === "\\" || next === "{" || next === "}") {
        out += next;
        i += 2;
      } else if (next === "'") {
        out += String.fromCharCode(parseInt(rtf.slice(i + 2, i + 4), 16) || 32);
        i += 4;
      } else if (next === "~") {
        out += " ";
        i += 2;
      } else {
        const m = /^\\([a-zA-Z]+)(-?\d+)? ?/.exec(rtf.slice(i, i + 40));
        if (!m) {
          i += 2;
          continue;
        }
        i += m[0].length;
        const word = m[1];
        if (word === "par" || word === "line" || word === "sect" || word === "row") out += "\n";
        else if (word === "tab" || word === "cell") out += "\t";
        else if (word === "u" && m[2]) {
          const code = Number(m[2]);
          out += String.fromCharCode(code < 0 ? code + 65536 : code);
          // \uN is followed by one fallback character for old readers.
          if (rtf[i] === "?") i++;
        }
      }
    } else if (c === "\r" || c === "\n") {
      i++;
    } else {
      out += c;
      i++;
    }
  }
  return out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Text of an OpenDocument file (.odt, .odp, .ods): paragraphs from content.xml. */
async function extractOpenDocument(buf: ArrayBuffer): Promise<string> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(buf);
  const entry = zip.files["content.xml"];
  if (!entry) throw new Error("content.xml is missing");
  const xml = await entry.async("string");
  return xml
    .replace(/<text:tab\s*\/>/g, "\t")
    .replace(/<text:line-break\s*\/>/g, "\n")
    .replace(/<\/(text:p|text:h|table:table-row)>/g, "\n")
    .replace(/<\/table:table-cell>/g, "\t")
    .replace(/<[^>]+>/g, "")
    .split("\n")
    .map((line) => decodeXml(line).replace(/\t+$/g, "").trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

type Sniffed = "pdf" | "docx" | "pptx" | "xlsx" | "odf" | "xls" | "text" | "binary";

const startsWith = (bytes: Uint8Array, sig: number[]) => sig.every((b, i) => bytes[i] === b);

/** Decodes bytes as text if they really are text; null for binary data. */
export function decodeIfText(buf: ArrayBuffer): string | null {
  const bytes = new Uint8Array(buf);
  if (bytes.length >= 2 && ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff))) {
    return new TextDecoder(bytes[0] === 0xff ? "utf-16le" : "utf-16be").decode(bytes);
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Not UTF-8. Accept legacy single-byte text only if it has no control bytes.
    const sample = bytes.subarray(0, 65536);
    let control = 0;
    for (const b of sample) if (b === 0 || (b < 9) || (b > 13 && b < 32)) control++;
    if (control > 0) return null;
    return new TextDecoder("windows-1252").decode(bytes);
  }
  const sample = text.slice(0, 65536);
  let control = 0;
  for (let i = 0; i < sample.length; i++) {
    const c = sample.charCodeAt(i);
    if (c === 0 || c < 9 || (c > 13 && c < 32)) control++;
  }
  return control > sample.length * 0.01 ? null : text;
}

/** Works out what a file really is from its first bytes and, for zips, its contents. */
async function sniff(buf: ArrayBuffer): Promise<Sniffed> {
  const bytes = new Uint8Array(buf.slice(0, 8));
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46])) return "pdf";
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0])) return "xls";
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    try {
      const { default: JSZip } = await import("jszip");
      const zip = await JSZip.loadAsync(buf);
      const names = Object.keys(zip.files);
      if (names.some((n) => n.startsWith("word/"))) return "docx";
      if (names.some((n) => n.startsWith("ppt/"))) return "pptx";
      if (names.some((n) => n.startsWith("xl/"))) return "xlsx";
      if (names.includes("content.xml")) return "odf";
    } catch {
      return "binary";
    }
    return "binary";
  }
  return "text";
}

async function extractXlsx(buf: ArrayBuffer): Promise<string> {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(buf, { type: "array" });
  return wb.SheetNames.map((name) => {
    const csv = XLSX.utils.sheet_to_csv(wb.Sheets[name], { blankrows: false });
    return `Sheet: ${name}\n${csv}`;
  }).join("\n\n");
}

class UnreadableFileError extends Error {}

/** Reads a file and returns its text, or throws an Error with a readable reason. */
export async function extractText(file: File): Promise<string> {
  const ext = extensionOf(file.name);
  const refused = unsupportedReason(ext);
  if (refused) throw new Error(refused);
  if (file.size > MAX_FILE_BYTES) throw new Error("File is larger than 25 MB");
  if (file.size === 0) throw new Error("File is empty");
  let text: string;
  try {
    switch (ext) {
      case "pdf":
        text = await extractPdf(await file.arrayBuffer());
        break;
      case "docx":
        text = await extractDocx(await file.arrayBuffer());
        break;
      case "pptx":
        text = await extractPptx(await file.arrayBuffer());
        break;
      case "xlsx":
      case "xls":
        text = await extractXlsx(await file.arrayBuffer());
        break;
      case "odt":
      case "odp":
      case "ods":
        text = await extractOpenDocument(await file.arrayBuffer());
        break;
      case "html":
      case "htm":
        text = htmlToText(await file.text());
        break;
      case "rtf":
        text = rtfToText(await file.text());
        break;
      case "vtt":
      case "srt":
        text = cleanSubtitles(await file.text());
        break;
      case "json": {
        const raw = await file.text();
        try {
          text = JSON.stringify(JSON.parse(raw), null, 1);
        } catch {
          text = raw;
        }
        break;
      }
      case "txt":
      case "md":
      case "csv":
      case "tsv":
        text = await file.text();
        break;
      default: {
        // Unknown or missing extension: decide from the bytes, not the name.
        const buf = await file.arrayBuffer();
        const kind = await sniff(buf);
        if (kind === "pdf") text = await extractPdf(buf);
        else if (kind === "docx") text = await extractDocx(buf);
        else if (kind === "pptx") text = await extractPptx(buf);
        else if (kind === "xlsx" || kind === "xls") text = await extractXlsx(buf);
        else if (kind === "odf") text = await extractOpenDocument(buf);
        else {
          const decoded = kind === "text" ? decodeIfText(buf) : null;
          if (decoded === null) {
            throw new UnreadableFileError(
              `.${ext || "?"} files can't be read. Export the content as text, PDF, Word, PowerPoint or Excel and upload that.`,
            );
          }
          text = /^\s*<(!doctype html|html)[\s>]/i.test(decoded) ? htmlToText(decoded) : decoded;
        }
      }
    }
  } catch (err) {
    if (err instanceof UnreadableFileError) throw err;
    const reason = err instanceof Error ? err.message : "unknown error";
    throw new Error(`Couldn't read this file (${reason}). It may be damaged or password-protected.`, { cause: err });
  }
  // Strip NUL characters that some extractors leave behind.
  text = text.split(String.fromCharCode(0)).join("").trim();
  if (!text) {
    throw new Error(
      ext === "pdf"
        ? "No text found. This PDF may be scanned images; export it with text and try again."
        : "No readable text found in this file",
    );
  }
  return text;
}
