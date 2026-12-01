import { Fragment, useRef, useState } from "react";
import type { FeedReel } from "@/lib/api/mappers";
import {
  DEFAULT_DIVISION_SLUGS,
  channelCodeForSlug,
  channelHint,
  channelLabel,
  type DivisionSlug,
} from "@/lib/divisions.ts";
import { cn } from "@/lib/utils.ts";
import { CHANNEL_SCENE_CAP, type ChannelInfo } from "./channel-info.ts";

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? `${words[0]![0]}${words[1]![0]}` : (words[0] ?? "R").slice(0, 2);
  return letters.toUpperCase();
}

/** The line a scene opens on: its hook, or the scene title when there is none. */
function hookOf(reel: FeedReel): string {
  const hook = reel.scenes?.find((s) => s.type === "hook" && s.text?.trim())?.text;
  return (hook ?? reel.title ?? "").trim();
}

/** Scene text marks emphasis as *word*. */
function Emphasis({ text }: { text: string }) {
  const parts = text.split(/(\*[^*]+\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
          <span key={i} className="text-amber-300">
            {part.slice(1, -1)}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/**
 * A phone playing the viewer's own team's published scenes. Nothing here is
 * sample content: the lines, sources and footage all come from their feed.
 * Footage plays only after a tap.
 */
export function TeamReelVisual({
  reels,
  teamName,
  reduced,
  className,
}: {
  reels: FeedReel[];
  teamName: string;
  reduced: boolean;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reel = reels[Math.min(index, reels.length - 1)]!;
  const footage = reel.footage?.url ? reel.footage : null;
  const isVideo = footage?.media === "video";
  const source = reel.sourceNames?.[0];

  const go = (delta: number) => {
    setIndex((i) => (i + delta + reels.length) % reels.length);
    setPlaying(false);
  };

  const play = () => {
    setPlaying(true);
    try {
      const started = videoRef.current?.play();
      if (started && typeof started.catch === "function") started.catch(() => undefined);
    } catch {
      /* Some browsers refuse; the still frame stays. */
    }
  };

  return (
    <div className={cn("relative mx-auto flex w-full max-w-[360px] flex-col items-center gap-4", className)}>
      <article
        aria-label={`Scenes from ${teamName}`}
        className={cn("slop-card slop-card-beam w-[320px] max-w-full overflow-hidden rounded-[36px] p-0", !reduced && "story-phone-rise")}
      >
        <div className="relative flex min-h-[520px] flex-col justify-between gap-5 overflow-hidden rounded-[34px] bg-[#020617] p-4 text-white">
          {footage && isVideo ? (
            <video
              key={reel._id}
              ref={videoRef}
              src={`${footage.url}#t=0.1`}
              muted
              playsInline
              loop
              preload="metadata"
              aria-hidden
              className="pointer-events-none absolute inset-0 size-full object-cover"
            />
          ) : footage ? (
            <img src={footage.url} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            <div
              aria-hidden
              className="absolute inset-0"
              style={{ background: "radial-gradient(120% 80% at 20% 10%, #4338ca 0%, #7e22ce 40%, #020617 100%)" }}
            />
          )}
          {isVideo && !playing && (
            <button
              type="button"
              onClick={play}
              className="absolute inset-x-0 top-[17%] z-10 flex h-[34%] cursor-pointer flex-col items-center justify-center gap-2.5 border-0 bg-transparent text-white"
              aria-label="Tap to play this scene"
            >
              <span className="grid size-14 place-items-center rounded-full border border-white/40 bg-[rgba(2,6,23,.7)]">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
              <span className="text-[12px] font-bold tracking-[0.12em] uppercase">Tap to play</span>
            </button>
          )}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(2,6,23,.78) 0%, rgba(2,6,23,.3) 26%, rgba(2,6,23,.5) 48%, rgba(2,6,23,.92) 74%)",
            }}
          />

          <div className="relative flex flex-col gap-3">
            <div aria-hidden className="flex gap-1">
              {reels.map((r, i) => (
                <span key={r._id ?? i} className="h-[3px] flex-1 overflow-hidden rounded-sm bg-white/30">
                  <span
                    className="block h-full bg-white transition-[width] duration-300"
                    style={{ width: i <= index ? "100%" : "0%" }}
                  />
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden
                className="grid size-[38px] shrink-0 place-items-center rounded-full border-2 border-white text-[13px] font-extrabold"
                style={{ background: "linear-gradient(135deg, #f59e0b, #ec4899, #7e22ce)" }}
              >
                {initials(teamName)}
              </span>
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate text-[15px] font-bold">{teamName}</span>
                <span className="text-[12px] font-medium" aria-live="polite">
                  Scene {index + 1} of {reels.length}
                </span>
              </span>
            </div>
          </div>

          <div className="relative z-20 flex flex-col gap-4">
            <div className="flex items-end gap-3">
              <div className="flex min-w-0 flex-1 flex-col items-start gap-2.5">
                <p className="m-0 text-[23px] font-extrabold leading-[1.18] tracking-tight" data-testid="story-scene-hook">
                  <Emphasis text={hookOf(reel)} />
                </p>
                {reel.studyTitle ? <span className="text-[13px] font-medium text-white/85">{reel.studyTitle}</span> : null}
                {source ? <span className="slop-badge slop-badge-ai max-w-full whitespace-normal [overflow-wrap:anywhere]">Cut from {source}</span> : null}
              </div>
              {/* What the real feed offers. Shown, not wired: nothing here is saved. */}
              <div aria-hidden className="flex shrink-0 flex-col gap-2.5">
                {["♥", "💬", "✓", "+"].map((icon) => (
                  <span
                    key={icon}
                    className="grid size-10 place-items-center rounded-full bg-[rgba(2,6,23,.55)] text-[15px] font-bold"
                  >
                    {icon}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                aria-label="Previous scene"
                disabled={reels.length < 2}
                onClick={() => go(-1)}
                className="flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-[rgba(2,6,23,.55)] text-white disabled:opacity-40"
              >
                ↑
              </button>
              <span className="text-[13px] font-semibold">
                {reels.length > 1 ? "Swipe for the next scene" : "One scene so far"}
              </span>
              <button
                type="button"
                aria-label="Next scene"
                disabled={reels.length < 2}
                onClick={() => go(1)}
                className="flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-[rgba(2,6,23,.55)] text-white disabled:opacity-40"
              >
                ↓
              </button>
            </div>
          </div>
        </div>
      </article>

      <p className="m-0 w-full text-center text-[14px] text-slate-300">
        In the feed you can like a scene, ask the researcher about it, flag what you’ve heard before, and pull the
        best ones into a deck.
      </p>
    </div>
  );
}

/** TV-guide style picker: the five channels, what is on each, and which one to open. */
export function ChannelGuideVisual({
  channels,
  selected,
  onSelect,
  className,
}: {
  /** Undefined while the feed is still being checked. */
  channels: ChannelInfo[] | undefined;
  selected: DivisionSlug | null;
  onSelect: (slug: DivisionSlug) => void;
  className?: string;
}) {
  const slugs: DivisionSlug[] =
    channels && channels.length > 0 ? channels.map((c) => c.slug) : [...DEFAULT_DIVISION_SLUGS];
  return (
    <div className={cn("slop-card slop-card-beam mx-auto w-full max-w-[460px] p-5", className)}>
      <div className="flex items-baseline justify-between font-mono text-[12px] tracking-[0.14em] text-slate-400 uppercase">
        <span className="text-slate-50">Channel guide</span>
        <span>{channels ? "On now" : "Checking…"}</span>
      </div>
      <div role="radiogroup" aria-label="Channel to start on" className="mt-4 flex flex-col gap-2.5">
        {slugs.map((slug) => {
          const info = channels?.find((c) => c.slug === slug);
          const live = (info?.count ?? 0) > 0;
          const on = selected === slug;
          const status = !channels
            ? ""
            : live
              ? `${info!.count >= CHANNEL_SCENE_CAP ? `${CHANNEL_SCENE_CAP}+` : info!.count} ${info!.count === 1 ? "scene" : "scenes"}`
              : "Nothing yet";
          return (
            <button
              key={slug}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onSelect(slug)}
              className={cn(
                "flex min-h-[60px] w-full cursor-pointer items-center gap-3 rounded-2xl border px-4 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300",
                on
                  ? "border-purple-300 bg-purple-500/25 text-white shadow-[0_0_28px_rgba(168,85,247,.35)]"
                  : "border-white/12 bg-white/[0.04] text-slate-100 hover:border-white/30 hover:bg-white/[0.08]",
              )}
            >
              <span className="w-12 shrink-0 font-mono text-[11px] tracking-[0.12em] text-cyan-300">
                {channelCodeForSlug(slug)}
              </span>
              <span className="flex min-w-0 flex-1 flex-col leading-tight">
                <span className="text-[17px] font-bold">{channelLabel(slug)}</span>
                {channelHint(slug) && channelHint(slug) !== channelLabel(slug) ? (
                  <span className="text-[13px] text-slate-300">{channelHint(slug)}</span>
                ) : null}
              </span>
              <span className={cn("flex shrink-0 items-center gap-1.5 text-[13px] font-semibold", live ? "text-emerald-300" : "text-slate-400")}>
                {live ? <span aria-hidden className="size-2 rounded-full bg-emerald-400" /> : null}
                {status}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
