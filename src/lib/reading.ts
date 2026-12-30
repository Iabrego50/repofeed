/** Minimum on-screen time so an insight can be read. */
export const INSIGHT_MIN_S = 4;
/** Minimum on-screen time so a quote can be read. */
export const QUOTE_MIN_S = 5;
/** Playback is real time. */
export const PLAYBACK_RATE = 1;

/** How long a reel stays on screen. Video may be shorter; we hold or loop. */
export function readingDuration(mediaSeconds: number, hasQuote: boolean) {
  const floor = hasQuote ? INSIGHT_MIN_S + QUOTE_MIN_S : INSIGHT_MIN_S;
  const media =
    Number.isFinite(mediaSeconds) && mediaSeconds > 0 ? mediaSeconds : 0;
  return Math.max(media, floor);
}

/** Seconds the insight stays the primary beat. Quote always gets QUOTE_MIN_S. */
export function insightHoldSeconds(total: number, hasQuote: boolean) {
  if (!hasQuote) return total;
  const preferred = Math.max(INSIGHT_MIN_S, total * 0.45);
  return Math.min(preferred, Math.max(INSIGHT_MIN_S, total - QUOTE_MIN_S));
}

export function storyBeatAt(
  time: number,
  total: number,
  quote: string,
): "insight" | "quote" {
  if (!quote) return "insight";
  return time >= insightHoldSeconds(total, true) ? "quote" : "insight";
}
