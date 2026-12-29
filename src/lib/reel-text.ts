export type RichPart = { text: string; em: boolean };

/**
 * Splits copy into plain / emphasized runs.
 * Emphasizes `*asterisk*` spans (old RepoFeed) and quoted passages (curly or straight).
 */
export function parseRichText(text: string): RichPart[] {
  if (!text) return [];
  const parts: RichPart[] = [];
  const pattern =
    /(\*[^*\n]+\*|“[^”]+”|"[^"\n]+"|‘[^’]+’|'[^'\n]{3,}')/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    if (match.index > last) {
      parts.push({ text: text.slice(last, match.index), em: false });
    }
    const raw = match[0];
    const starred = raw.startsWith("*") && raw.endsWith("*");
    parts.push({
      text: starred ? raw.slice(1, -1) : raw,
      em: true,
    });
    last = match.index + raw.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), em: false });
  return parts.length ? parts : [{ text, em: false }];
}

/** Words (and glued punctuation) for staggered title reveals. */
export type WordToken = { word: string; em: boolean; index: number };

const STOP = new Set([
  "about",
  "after",
  "again",
  "being",
  "could",
  "every",
  "from",
  "have",
  "their",
  "there",
  "these",
  "those",
  "through",
  "under",
  "what",
  "when",
  "where",
  "which",
  "while",
  "would",
  "your",
]);

/**
 * Tokenizes a title into words. Content words that also appear in the
 * evidence/detail (length ≥ 4, not stop words) are highlighted — the old
 * RepoFeed key-phrase emphasis, adapted for snacks without *asterisk* markup.
 */
export function titleTokens(title: string, detail = ""): WordToken[] {
  const rich = parseRichText(title);
  const hay = detail
    .toLowerCase()
    .replace(/[“”"‘’']/g, " ")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP.has(w));
  const hits = new Set(hay);
  const tokens: WordToken[] = [];
  let index = 0;
  for (const part of rich) {
    const words = part.text.split(/(\s+)/);
    for (const word of words) {
      if (!word) continue;
      if (/^\s+$/.test(word)) {
        tokens.push({ word, em: false, index: index++ });
        continue;
      }
      const bare = word
        .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
        .toLowerCase();
      const fromDetail =
        bare.length >= 4 && !STOP.has(bare) && hits.has(bare);
      tokens.push({ word, em: part.em || fromDetail, index: index++ });
    }
  }
  return tokens;
}

/** Short teaser for the collapsed overlay (keeps the video readable). */
export function teaser(detail: string, title: string, max = 110): string {
  const text = detail.trim();
  if (!text || text === title) return "";
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const at = Math.max(cut.lastIndexOf(" "), cut.lastIndexOf("…"));
  return (at > 40 ? cut.slice(0, at) : cut).trimEnd() + "…";
}
