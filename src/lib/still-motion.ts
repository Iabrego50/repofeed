export type StillMotion = {
  /** CSS animation name suffix (kb0…kb5). */
  variant: number;
  origin: string;
  dx: number;
  dy: number;
};

/** Start zoomed so a slight pan never reveals empty edges. */
export const STILL_ZOOM_START = 1.08;
export const STILL_ZOOM_END = 1.2;

/**
 * Pan extents stay inside the minimum overflow from STILL_ZOOM_START:
 * (1.08 - 1) / 2 = 4% of the frame on each side — keep |pan| ≤ 2%.
 */
const VARIANTS: Omit<StillMotion, "variant">[] = [
  { origin: "center center", dx: -1.5, dy: -1.2 },
  { origin: "center center", dx: 1.5, dy: -1 },
  { origin: "center center", dx: -1.2, dy: 1.5 },
  { origin: "center center", dx: 1.4, dy: 1.2 },
  { origin: "center center", dx: -1.8, dy: 0.6 },
  { origin: "center center", dx: 1.6, dy: -0.8 },
];

/** Stable Ken Burns pan/zoom variant from a reel id. */
export function stillMotionForId(id: string): StillMotion {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  const variant = hash % VARIANTS.length;
  return { variant, ...VARIANTS[variant]! };
}

/**
 * Wall-clock seconds for a still to finish at the same perceived pace as
 * video at 0.5× (dwell advances 0.5 duration-units per real second).
 */
export function stillWallSeconds(duration: number): number {
  const d = Number.isFinite(duration) && duration > 0 ? duration : 5;
  return d * 2;
}

/** CSS transform for progress in [0, 1]: zoom STILL_ZOOM_START → END plus a slight pan. */
export function stillTransform(motion: StillMotion, progress: number): string {
  const p = Math.min(1, Math.max(0, progress));
  const scale = STILL_ZOOM_START + (STILL_ZOOM_END - STILL_ZOOM_START) * p;
  const x = motion.dx * p;
  const y = motion.dy * p;
  return `translate3d(0,0,0) scale(${scale}) translate(${x}%, ${y}%)`;
}
