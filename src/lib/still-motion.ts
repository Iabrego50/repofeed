export type StillMotion = {
  origin: string;
  dx: number;
  dy: number;
};

const VARIANTS: StillMotion[] = [
  { origin: "center center", dx: -2.5, dy: -2 },
  { origin: "top left", dx: 3, dy: 2 },
  { origin: "top right", dx: -3, dy: 2.5 },
  { origin: "bottom left", dx: 2.5, dy: -3 },
  { origin: "bottom right", dx: -2, dy: -2.5 },
  { origin: "center top", dx: 2, dy: 3 },
];

/** Stable Ken Burns pan/zoom variant from a reel id. */
export function stillMotionForId(id: string): StillMotion {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return VARIANTS[hash % VARIANTS.length]!;
}

/** CSS transform for progress in [0, 1]: zoom 1 → 1.12 plus a slight pan. */
export function stillTransform(motion: StillMotion, progress: number): string {
  const p = Math.min(1, Math.max(0, progress));
  const scale = 1 + 0.12 * p;
  const x = motion.dx * p;
  const y = motion.dy * p;
  return `translate3d(0,0,0) scale(${scale}) translate(${x}%, ${y}%)`;
}
