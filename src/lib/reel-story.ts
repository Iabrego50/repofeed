type Item = { title: string; topic: string; study: string; detail: string };

/** Headline beat occupies the first 44% of the clip; then the quote/summary. */
export const HEADLINE_UNTIL = 0.44;

const edits = [
  [
    "Make participant safety a product-quality requirement",
    "Better research starts with safety.",
    "People only tell us the truth when the truth feels safe to say.",
  ],
  [
    "Say the safety frame out loud in every opening",
    "Say it out loud.",
    "Tell people they can skip a question or stop and still get paid.",
  ],
  [
    "Reframe mistakes as design issues, not participant failures",
    "When someone apologizes, point to the design.",
    "This is really helpful. It shows us where the design isn't working.",
  ],
  [
    "Use recruiting and consent to remove surprises before the session",
    "Remove surprises before the session.",
    "Explain what to expect and guarantee payment even if someone stops early.",
  ],
  [
    "Define safety as freedom to be honest, struggle, skip, or stop",
    "Can they comfortably disagree?",
    "People need room to struggle, skip a question or stop without penalty.",
  ],
  [
    "Reduce power imbalances and pressure points",
    "Who holds the power?",
    "Researchers choose the questions, the observers and what gets reported.",
  ],
  [
    "Have a written distress protocol ready before the first session",
    "Plan for distress before you recruit.",
    "If someone becomes distressed, stop the task and recording. Offer a break or an exit.",
  ],
  [
    "Watch for self-blame as an early warning sign",
    "Listen for self-blame.",
    "An apology or a long silence can mean someone feels judged.",
  ],
];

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

/** Complete, short quotations, keeping any nested quotation inside them. */
function quotes(detail: string) {
  const found: string[] = [];
  let depth = 0,
    start = 0;
  for (let i = 0; i < detail.length; i++) {
    if (detail[i] === "“") {
      if (!depth++) start = i + 1;
    } else if (detail[i] === "”" && depth && !--depth) {
      const text = detail.slice(start, i).trim();
      if (text && text.length <= 108) found.push(text);
    }
  }
  return found;
}

export function story(r: Item) {
  const edit =
    r.study === "Psychological Safety" &&
    edits.find(([title]) => title === r.title);
  if (edit)
    return {
      headline: edit[1],
      support: edit[2],
      quote: r.detail.includes("“" + edit[2] + "”"),
    };
  const fresh = (text: string) => !repeats(r.title, text);
  const quote = quotes(r.detail).find(fresh);
  const sentence = r.detail.trim().match(/^.{1,106}?[.!?](?=\s|$)/u)?.[0];
  const support = quote || (sentence && fresh(sentence) ? sentence : "");
  return { headline: r.title, support, quote: !!quote };
}

/** Which overlay beat is showing for a given progress (0–1 through the clip). */
export function storyBeat(
  progress: number,
  support: string,
): "headline" | "support" {
  return support && progress >= HEADLINE_UNTIL ? "support" : "headline";
}

/** Size class for a beat; longer copy starts smaller. */
export function fitClass(line: string) {
  const n = line.length;
  return n > 110 ? "snXDense" : n > 78 ? "snDense" : n > 46 ? "snLong" : "";
}

export const MIN_FIT_SCALE = 0.6;

/** Next font scale while shrinking a beat into its box, or the floor. */
export function nextFitScale(scale: number) {
  return Math.max(MIN_FIT_SCALE, Math.round((scale - 0.05) * 100) / 100);
}
