import { useEffect, useRef, useState } from "react";
import { GuestDismissed, useFeedActions } from "../_lib/use-feed-data.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Play, Plus } from "lucide-react";
import type { ReactionType } from "@/schema/validators.ts";
import { toast } from "sonner";
import ReelCanvas from "@/components/reel/reel-canvas.tsx";
import { track } from "@/lib/analytics";
import { useWorkspace } from "@/hooks/use-workspace.ts";
import { cn } from "@/lib/utils.ts";
import { useDeckSelection } from "@/pages/share/_lib/deck-selection.ts";
import type { FeedReel } from "../_lib/types";
import type { PanelTab } from "./reel-panel";
import SceneActions from "./scene-actions.tsx";

interface FeedSlideProps {
  reel: FeedReel;
  active: boolean;
  index?: number;
  total?: number;
  onEnded: () => void;
  onOpenPanel: (tab: PanelTab) => void;
  /** Members only — omit for share-link viewers / pure viewers without export. */
  onExport?: () => void;
  channelName?: string;
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return Boolean(el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable));
}

/**
 * One full-height scene — Slop channel artboard chrome (progress bars, avatar,
 * quote, source badge, action rail, swipe hint) over the real ReelCanvas.
 */
export default function FeedSlide({
  reel,
  active,
  index = 0,
  total = 1,
  onEnded,
  onOpenPanel,
  onExport,
  channelName,
}: FeedSlideProps) {
  const queryClient = useQueryClient();
  const { current: workspace } = useWorkspace();
  const deck = useDeckSelection();
  const { react: reactOnFeed } = useFeedActions();
  const [paused, setPaused] = useState(false);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const playing = active && !paused;

  // The server toggles: sending the same reaction again removes it.
  // Like → `true`; Heard this before → `surprised` (existing kinds; stream labels only).
  const [mine, setMine] = useState<ReactionType | null>(null);
  const reactMutation = useMutation({
    mutationFn: (kind: ReactionType) => reactOnFeed(reel._id, kind),
    onSuccess: (result, kind) => {
      setMine(result === null ? null : kind);
      queryClient.invalidateQueries({ queryKey: ["feed"] });
      queryClient.invalidateQueries({ queryKey: ["insights"] });
      track("heart", { reelId: reel._id, workspaceId: reel.workspaceId, kind });
    },
    onError: (err: unknown) => {
      if (err instanceof GuestDismissed) return;
      toast.error(err instanceof Error ? err.message : "Couldn’t add your reaction. Try again.");
    },
  });

  const { mutate: react } = reactMutation;
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector("[role=dialog]")) return;
      const key = e.key.toLowerCase();
      if (key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
        return;
      }
      if (key === "c") {
        onOpenPanel("discussion");
        return;
      }
      if (key === "l") react("true");
      if (key === "h") react("surprised");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, react, onOpenPanel]);

  const channel = channelName || workspace?.name || "Channel";
  const initials =
    channel
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "RF";
  const sourceLabel =
    reel.sourceNames && reel.sourceNames.length > 0
      ? `Cut from ${reel.sourceNames[0]}`
      : reel.studyTitle
        ? `From ${reel.studyTitle}`
        : null;

  const barCount = Math.min(Math.max(total, 1), 8);
  const progress = Array.from({ length: barCount }, (_, i) => {
    if (i < index) return 1;
    if (i === index) return active ? 1 : 0.35;
    return 0;
  });

  const showDeck = Boolean(onExport && deck);

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#020617] contain-paint">
      <div className="relative h-full w-full overflow-hidden lg:aspect-[9/16] lg:w-auto lg:rounded-[28px] lg:shadow-[0_0_0_1px_rgba(255,255,255,.08),0_24px_64px_rgba(0,0,0,.55)]">
        <ReelCanvas
          reel={{
            title: reel.title,
            track: reel.track,
            trackIndex: reel.trackIndex,
            studyTitle: reel.studyTitle || "",
            scenes: reel.scenes || [],
            footage: reel.footage,
          }}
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

        {/* Slop gradient scrim */}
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
          {/* Top: segment bars + channel header */}
          <div className="relative flex flex-col gap-3">
            <div aria-hidden className="flex gap-1">
              {progress.map((w, i) => (
                <span key={i} className="h-[3px] flex-1 overflow-hidden rounded-sm bg-white/30">
                  <span
                    className="block h-full bg-white transition-[width] duration-300"
                    style={{ width: `${Math.round(w * 100)}%` }}
                  />
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden
                className="flex size-[38px] shrink-0 items-center justify-center rounded-full border-2 border-white text-[13px] font-extrabold"
                style={{ background: "linear-gradient(135deg, #f59e0b, #ec4899, #7e22ce)" }}
              >
                {initials}
              </span>
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate text-[15px] font-bold">{channel}</span>
                <span className="text-xs font-medium text-white/80">
                  Insight scene {index + 1} of {total}
                </span>
              </span>
            </div>
          </div>

          {/* Bottom: quote + rail + swipe hint */}
          <div className="relative flex flex-col gap-3">
            <div className="flex items-end gap-3">
              <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
                <blockquote className="m-0 text-[22px] font-extrabold leading-[1.18] tracking-[-0.02em] sm:text-[25px]">
                  {reel.title}
                </blockquote>
                {reel.studyTitle ? (
                  <span className="text-[13px] font-medium text-white/85">{reel.studyTitle}</span>
                ) : null}
                {sourceLabel ? (
                  <span className="inline-flex max-w-full items-center rounded-full border border-violet-400/40 bg-violet-500/20 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-violet-100 uppercase backdrop-blur-sm">
                    {sourceLabel}
                  </span>
                ) : null}
              </div>

              <div
                className="pointer-events-auto flex shrink-0 flex-col items-center gap-3"
                data-tour={active ? "scene-actions" : undefined}
              >
                <SceneActions
                  liked={mine === "true"}
                  likePending={reactMutation.isPending}
                  onLike={() => react("true")}
                  commentCount={reel.commentCount ?? 0}
                  onComment={() => onOpenPanel("discussion")}
                  heardBefore={mine === "surprised"}
                  heardPending={reactMutation.isPending}
                  onHeardBefore={() => react("surprised")}
                />
                {showDeck ? (
                  <span className="flex flex-col items-center gap-1 text-[11px] font-semibold text-white">
                    <button
                      type="button"
                      onClick={() => {
                        deck!.toggle(reel._id);
                        onExport?.();
                      }}
                      aria-label={deck!.isSelected(reel._id) ? "Remove from PowerPoint" : "Add to PPT"}
                      aria-pressed={deck!.isSelected(reel._id)}
                      className={cn(
                        "flex size-11 cursor-pointer items-center justify-center rounded-full border-0 transition-colors",
                        deck!.isSelected(reel._id)
                          ? "bg-amber-400 text-slate-900"
                          : "bg-[rgba(2,6,23,.45)] text-white",
                      )}
                    >
                      <Plus className="size-5" strokeWidth={2.2} />
                    </button>
                    <span aria-hidden>Deck</span>
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span
                aria-hidden
                className="flex size-11 items-center justify-center rounded-full bg-[rgba(2,6,23,.45)]"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 15 6-6 6 6" />
                </svg>
              </span>
              <span className="text-[13px] font-semibold text-white/90">Swipe for the next scene</span>
              <span
                aria-hidden
                className="flex size-11 items-center justify-center rounded-full bg-[rgba(2,6,23,.45)]"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </span>
            </div>

            {/* Keep the timed progress bar for autoplay advancement UX */}
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
              <div
                ref={progressBarRef}
                className="h-full bg-white"
                style={{ width: active ? undefined : "0%" }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
