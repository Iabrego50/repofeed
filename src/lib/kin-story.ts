type Item = { title: string; topic: string; study: string; detail: string };

const scripts: Record<string, string[]> = {
  "Make participant safety a product-quality requirement": [
    "Would you|speak up?",
    "Feeling judged|can make people|hold back.",
    "Invite people|to disagree.",
  ],
  "Say the safety frame out loud in every opening": [
    "A form is easy|to skim.",
    "Say it out loud.|They can stop|at any time.",
    "They still|get paid.",
  ],
  "Reframe mistakes as design issues, not participant failures": [
    "They start|apologizing.",
    "They may think|you’re testing|them.",
    "Ask what they|expected instead.",
  ],
  "Use recruiting and consent to remove surprises before the session": [
    "Surprises start|before the call.",
    "Explain what|will happen.",
    "Ask what help|they need.",
  ],
  "Define safety as freedom to be honest, struggle, skip, or stop": [
    "Is it safe to|disagree?",
    "Give people room|to struggle.",
    "Let them skip|a question or stop.",
  ],
  "Reduce power imbalances and pressure points": [
    "Who holds|the power?",
    "You choose the|questions and|who watches.",
    "Tell people who’s|in the room.",
  ],
  "Have a written distress protocol ready before the first session": [
    "What if someone|gets upset?",
    "Stop the task.|Stop recording.",
    "Offer a break|or a way out.",
  ],
  "Watch for self-blame as an early warning sign": [
    "Listen for|self-blame.",
    "A long pause can|signal pressure.",
    "Give them time.|Stay neutral.",
  ],
};

export function story(item: Item) {
  const script =
    item.study === "Psychological Safety" ? scripts[item.title] : undefined;
  const sentence = item.detail.match(/^.{1,78}?[.!?](?=\s|$)/u)?.[0];
  const beats =
    script ||
    (sentence && sentence !== item.title
      ? [item.title, sentence]
      : [item.title]);
  return { headline: beats[0].replaceAll("|", " "), beats };
}
