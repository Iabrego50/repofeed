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
  const quote = r.detail.match(/“([^”]{1,108})”/u)?.[1];
  const sentence = r.detail.trim().match(/^.{1,106}?[.!?](?=\s|$)/u)?.[0];
  const support = quote || sentence || "";
  return {
    headline: r.title,
    support: support === r.title ? "" : support,
    quote: !!quote,
  };
}

/** Which overlay beat is showing for a given progress (0–1 through the clip). */
export function storyBeat(
  progress: number,
  support: string,
): "headline" | "support" {
  return support && progress >= HEADLINE_UNTIL ? "support" : "headline";
}
