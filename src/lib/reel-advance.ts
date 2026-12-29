/** Gates for advancing to the next reel when the current clip ends (or dwell elapses). */
export type AdvanceGate = {
  /** Inline reel text is expanded (detail / evidence open on the overlay). */
  expanded: boolean;
  /** Any overlay modal: tour, comments, detail dialog, search, etc. Empty = none. */
  modal: string;
  /** Document / tab is visible. */
  foreground: boolean;
  /** There is a next reel after the current one. */
  hasNext: boolean;
};

/**
 * Auto-advance only when the viewer is free to move on.
 * Manual swipe / arrows always work regardless of this gate.
 */
export function shouldAutoAdvance(gate: AdvanceGate): boolean {
  if (!gate.foreground) return false;
  if (gate.expanded) return false;
  if (gate.modal) return false;
  if (!gate.hasNext) return false;
  return true;
}

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

/**
 * Dwell for reels with no playable video (still generating / failed / artwork only).
 * Scales with readable text length so longer insights stay longer; capped for phones.
 */
export function dwellMsForText(text: string): number {
  const words = text
    .replace(/\*/g, "")
    .split(/\s+/)
    .filter(Boolean).length;
  return clamp(3200 + words * 260, 4500, 14000);
}
