import { stillMotionForId, stillWallSeconds } from "./lib/still-motion";

/** Continuous CSS Ken Burns still — remount via key on reel id from the parent. */
export function StillKenBurns({
  id,
  src,
  duration,
  playing,
  seekProgress = 0,
  onError,
}: {
  id: string;
  src: string;
  duration: number;
  playing: boolean;
  /** 0–1 progress used as a negative animation delay after seeking. */
  seekProgress?: number;
  onError?: () => void;
}) {
  const wall = stillWallSeconds(duration);
  const p = Math.min(1, Math.max(0, seekProgress));
  return (
    <img
      key={String(p)}
      className={"reelStill kb" + stillMotionForId(id).variant}
      src={src}
      alt=""
      draggable={false}
      data-shown="true"
      style={{
        animationDuration: wall + "s",
        animationDelay: -p * wall + "s",
        animationPlayState: playing ? "running" : "paused",
      }}
      onError={onError}
    />
  );
}
