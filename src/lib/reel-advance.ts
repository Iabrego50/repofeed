/** One tick of the no-video dwell clock used by the feed auto-advance loop. */
export type NoVideoDwellState = {
  src: string;
  advancing: boolean;
  listLen: number;
  nextId: string;
  time: number;
  duration: number;
};

export type NoVideoDwellResult = {
  time: number;
  advancing: boolean;
  /** Advance to nextId, loop the same reel, or keep dwelling. */
  action: "none" | "advance" | "loop";
};

/**
 * Step the no-video dwell timer.
 * Single-reel feeds loop forever: `advancing` clears on each loop so the next
 * dwell can fire. Multi-reel advances leave `advancing` true until the effect
 * remounts on the next reel.
 */
export function stepNoVideoDwell(
  state: NoVideoDwellState,
  step = 0.05,
): NoVideoDwellResult {
  if (state.src) {
    return { time: state.time, advancing: state.advancing, action: "none" };
  }
  const next = Math.min(state.duration, state.time + step);
  if (next < state.duration || state.advancing) {
    return { time: next, advancing: state.advancing, action: "none" };
  }
  if (state.listLen > 1 && state.nextId) {
    return { time: 0, advancing: true, action: "advance" };
  }
  // Single reel (or empty next): loop and clear the gate for another dwell.
  return { time: 0, advancing: false, action: "loop" };
}
