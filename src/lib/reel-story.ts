type Item = {
  title: string;
  topic: string;
  study: string;
  detail: string;
  speaker_type?: string | null;
};

/** @deprecated Beat timing now lives in reading.ts. Kept so older imports compile. */
export const HEADLINE_UNTIL = 0.5;

const FILLER = new Set(
  "a an the is are was be to of and or in on for it its that this what".split(
    " ",
  ),
);

function keyWords(text: string) {
  return new Set(
    text
      .toLowerCase()
      .replace(/[’']s\b/g, "")
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w && !FILLER.has(w))
      .map((w) => w.replace(/(?<=\p{L}{3})s$/u, "")),
  );
}

/** True when two beats say essentially the same thing. */
export function repeats(headline: string, support: string) {
  const a = keyWords(headline),
    b = keyWords(support);
  if (!a.size || !b.size)
    return headline.trim().toLowerCase() === support.trim().toLowerCase();
  const shared = [...b].filter((w) => a.has(w)).length;
  return shared / Math.max(a.size, b.size) >= 0.75;
}

/** Complete, short quotations from curly quotes only — never invent. */
function quotes(detail: string) {
  const found: string[] = [];
  let depth = 0,
    start = 0;
  for (let i = 0; i < detail.length; i++) {
    if (detail[i] === "“") {
      if (!depth++) start = i + 1;
    } else if (detail[i] === "”" && depth && !--depth) {
      const text = detail.slice(start, i).trim();
      if (text && text.length <= 140) found.push(text);
    }
  }
  return found;
}

/** Shorten a long insight title at a word boundary. */
export function cleanInsight(title: string, max = 72) {
  const t = title.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const at = cut.lastIndexOf(" ");
  return (at > 40 ? cut.slice(0, at) : cut).trim() + "…";
}

/**
 * Who said the quote. Uses speaker_type when a researcher set it.
 * Topic is a filter, not a speaker, so the fallback is the neutral "Participant".
 */
export function speakerFor(item: Item): { label: string; fallback: boolean } {
  const typed = item.speaker_type?.trim();
  if (typed) return { label: typed, fallback: false };
  return { label: "Participant", fallback: true };
}

export type StoryBeats = {
  /** Real insight title (cleaned). */
  insight: string;
  /** Alias for insight — kept for existing fit/test helpers. */
  headline: string;
  /** Real participant quote text without surrounding marks; empty if none. */
  quote: string;
  /** Same as quote when present (legacy support beat). */
  support: string;
  /** True when support came from a real curly-quoted line. */
  isQuote: boolean;
  speaker: string;
  speakerFallback: boolean;
  topic: string;
  study: string;
};

/** Build overlay copy from reel fields only — never invent quotes or headlines. */
export function story(r: Item): StoryBeats {
  const insight = r.title.replace(/\s+/g, " ").trim();
  const fresh = (text: string) => !repeats(insight, text);
  const quote = quotes(r.detail).find(fresh) ?? "";
  const speaker = quote ? speakerFor(r) : { label: "", fallback: false };
  return {
    insight,
    headline: insight,
    quote,
    support: quote,
    isQuote: Boolean(quote),
    speaker: speaker.label,
    speakerFallback: speaker.fallback,
    topic: r.topic.trim(),
    study: r.study.trim(),
  };
}

/**
 * Which overlay beat is showing.
 * `progress` is 0–1 through the reading window. Insight holds the first
 * portion; see reading.ts for the 5s / 7s minimums.
 */
export function storyBeat(
  progress: number,
  support: string,
): "insight" | "quote" {
  if (!support) return "insight";
  return progress >= 5 / 12 ? "quote" : "insight";
}

/** Size class for a beat; longer copy starts smaller. */
export function fitClass(line: string) {
  const n = line.length;
  return n > 110 ? "snXDense" : n > 78 ? "snDense" : n > 46 ? "snLong" : "";
}

/**
 * Split an insight so ONE key word is highlighted. Deterministic: longest
 * non-filler word; ties prefer the later word (matches a mid-line accent).
 */
export function highlightParts(insight: string): {
  before: string;
  highlight: string;
  after: string;
} {
  const words = insight.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return { before: "", highlight: "", after: "" };
  if (words.length === 1)
    return { before: "", highlight: words[0], after: "" };
  let best = -1;
  let bestLen = -1;
  for (let i = 0; i < words.length; i++) {
    const raw = words[i].replace(/[^\p{L}\p{N}’']/gu, "");
    if (!raw || FILLER.has(raw.toLowerCase())) continue;
    if (raw.length >= bestLen) {
      bestLen = raw.length;
      best = i;
    }
  }
  if (best < 0) best = words.length - 1;
  return {
    before: best ? words.slice(0, best).join(" ") + " " : "",
    highlight: words[best],
    after: best < words.length - 1 ? " " + words.slice(best + 1).join(" ") : "",
  };
}

/** Topics that already name a person or group — show alone, no "CUSTOMER". */
const PERSON_TOPICS = new Set(
  [
    "users",
    "user",
    "researchers",
    "researcher",
    "participants",
    "participant",
    "customers",
    "customer",
    "borrowers",
    "shoppers",
    "members",
    "stakeholders",
    "team",
    "people",
    "employees",
    "managers",
    "designers",
    "engineers",
    "executives",
    "viewers",
    "applicants",
  ].map((w) => w.toUpperCase()),
);

/** True when a topic already describes people (named list or -ers/-ists/-ants/-ees). */
export function isPersonTopic(topic: string) {
  const t = topic.trim().toUpperCase();
  if (!t) return false;
  if (PERSON_TOPICS.has(t)) return true;
  if (/\bCUSTOMER\b/.test(t)) return true;
  // Last token ends in a common person/role suffix.
  const last = t.split(/\s+/).at(-1) ?? t;
  return /(?:ERS|ISTS|ANTS|EES)$/.test(last);
}

/** Speaker label shown on the quote. Does not append CUSTOMER or the topic. */
export function speakerChip(speaker: string) {
  return speaker.trim() || "Participant";
}

export const MIN_FIT_SCALE = 0.6;

/** Next font scale while shrinking a beat into its box, or the floor. */
export function nextFitScale(scale: number) {
  return Math.max(MIN_FIT_SCALE, Math.round((scale - 0.05) * 100) / 100);
}
