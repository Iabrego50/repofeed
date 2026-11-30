import { useRef, useState } from "react";
import { Play } from "lucide-react";
import ReelCanvas from "@/components/reel/reel-canvas.tsx";
import type { PanelTab } from "@/pages/feed/_components/reel-panel.tsx";
import SceneActions from "@/pages/feed/_components/scene-actions.tsx";
import AddToPptButton from "@/pages/share/_components/add-to-ppt-button.tsx";
import type { DemoReel } from "../_lib/demo-interactions.ts";

type Props = {
  reel: DemoReel;
  /** Only the slide in view (and its neighbours) mount a canvas. */
  mounted: boolean;
  active: boolean;
  index?: number;
  total?: number;
  onEnded: () => void;
  liked: boolean;
  heardBefore: boolean;
  commentCount: number;
  onLike: () => void;
  onHeardBefore: () => void;
  onOpenPanel: (tab: PanelTab) => void;
};

/** Demo scene — Slop channel chrome matching the real viewer feed. */
export default function DemoSlide({
  reel,
  mounted,
  active,
  index = 0,
  total = 1,
  onEnded,
  liked,
  heardBefore,
  commentCount,
  onLike,
  onHeardBefore,
  onOpenPanel,
}: Props) {
  const [paused, setPaused] = useState(false);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const playing = active && !paused;

  if (!mounted) return <div className="h-full w-full bg-[#020617]" aria-hidden />;

  const source = reel.sources[0] ? `Cut from ${reel.sources[0]}` : null;
  const barCount = Math.min(Math.max(total, 1), 8);
  const progress = Array.from({ length: barCount }, (_, i) => {
    if (i < index) return 1;
    if (i === index) return active ? 1 : 0.35;
    return 0;
  });

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#020617] contain-paint">
      <div className="relative h-full w-full overflow-hidden lg:aspect-[9/16] lg:w-auto lg:rounded-[28px] lg:shadow-[0_0_0_1px_rgba(255,255,255,.08),0_24px_64px_rgba(0,0,0,.55)]">
        <ReelCanvas
          reel={reel}
          playing={playing}
          stillAt={0.6}
          restartKey={active ? "on" : "off"}
          fit="cover"
          onEnded={onEnded}
          onProgress={(t, totalMs) => {
            const bar = progressBarRef.current;
            if (bar) bar.style.width = `${totalMs ? (t / totalMs) * 100 : 0}%`;
          }}
          className="size-full"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[15]"
          style={{
            background:
              "linear-gradient(180deg, rgba(2,6,23,.72) 0%, rgba(2,6,23,.28) 26%, rgba(2,6,23,.5) 48%, rgba(2,6,23,.92) 74%)",
          }}
        />
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={playing ? "Pause scene" : "Play scene"}
          className="absolute inset-0 z-20 flex cursor-pointer items-center justify-center"
        >
          {active && paused && (
            <span className="grid size-16 place-items-center rounded-full bg-black/50 text-white backdrop-blur">
              <Play className="size-7 translate-x-0.5" />
            </span>
          )}
        </button>

        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between gap-5 p-4 pb-5 text-white sm:p-5">
          <div className="relative flex flex-col gap-3">
            <div aria-hidden className="flex gap-1">
              {progress.map((w, i) => (
                <span key={i} className="h-[3px] flex-1 overflow-hidden rounded-sm bg-white/30">
                  <span className="block h-full bg-white" style={{ width: `${Math.round(w * 100)}%` }} />
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden
                className="flex size-[38px] shrink-0 items-center justify-center rounded-full border-2 border-white text-[13px] font-extrabold"
                style={{ background: "linear-gradient(135deg, #f59e0b, #ec4899, #7e22ce)" }}
              >
                TR
              </span>
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate text-[15px] font-bold">Team research</span>
                <span className="text-xs font-medium text-white/80">
                  Insight scene {index + 1} of {total}
                </span>
              </span>
            </div>
          </div>

          <div className="relative flex flex-col gap-3">
            <div className="flex items-end gap-3">
              <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
                <blockquote className="m-0 text-[22px] font-extrabold leading-[1.18] tracking-[-0.02em] sm:text-[25px]">
                  {reel.title}
                </blockquote>
                {reel.studyTitle ? (
                  <span className="text-[13px] font-medium text-white/85">{reel.studyTitle}</span>
                ) : null}
                {source ? (
                  <span className="inline-flex max-w-full items-center rounded-full border border-violet-400/40 bg-violet-500/20 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-violet-100 uppercase backdrop-blur-sm">
                    {source}
                  </span>
                ) : null}
                <div className="pointer-events-auto">
                  <AddToPptButton reelId={reel.id} />
                </div>
              </div>
              <div className="pointer-events-auto flex shrink-0 flex-col items-center gap-3">
                <SceneActions
                  liked={liked}
                  onLike={onLike}
                  commentCount={commentCount}
                  onComment={() => onOpenPanel("discussion")}
                  heardBefore={heardBefore}
                  onHeardBefore={onHeardBefore}
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <span aria-hidden className="flex size-11 items-center justify-center rounded-full bg-[rgba(2,6,23,.45)]">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 15 6-6 6 6" />
                </svg>
              </span>
              <span className="text-[13px] font-semibold text-white/90">Swipe for the next scene</span>
              <span aria-hidden className="flex size-11 items-center justify-center rounded-full bg-[rgba(2,6,23,.45)]">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
              <div ref={progressBarRef} className="h-full bg-white" style={{ width: active ? undefined : "0%" }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
