import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion.ts";
import { useIsDesktop } from "@/hooks/use-is-desktop.ts";
import SlopShell, { SlopBrand, SlopPill } from "@/components/slop/slop-shell.tsx";
import {
  ChannelPhoneVisual,
  CrtTvVisual,
  ScatteredFilesVisual,
} from "@/components/story-onboarding/story-visuals.tsx";
import { DIVISION_HOME_PATH, DIVISION_LABELS, divisionFeedPath, type DivisionSlug } from "@/lib/divisions.ts";
import { markViewerOnboardingComplete } from "@/lib/story-onboarding.ts";
import { cn } from "@/lib/utils.ts";
import { firstLiveChannel, type ChannelInfo } from "./channel-info.ts";
import { ChannelGuideVisual, TeamReelVisual } from "./stakeholder-visuals.tsx";
import "@/components/story-onboarding/story-onboarding.css";

const HISTORY_KEY = "repofeed_stakeholder_step";

type StepId = "then" | "problem" | "onair" | "channels";
const STEP_IDS: StepId[] = ["then", "problem", "onair", "channels"];
const PILL_DOTS = ["purple", "amber", "green", "cyan"] as const;

/** `*word*` → serif emphasis; `*on air*` → gradient. Plain text stays as raw nodes so the heading reads naturally. */
function Title({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*[^*]+\*)/g).map((part, i) => {
        if (!(part.startsWith("*") && part.endsWith("*"))) return <Fragment key={i}>{part}</Fragment>;
        const inner = part.slice(1, -1);
        return (
          <span
            key={i}
            className={inner.toLowerCase() === "on air" ? "slop-text-gradient" : "slop-serif-emphasis slop-text-gradient-hot"}
          >
            {inner}
          </span>
        );
      })}
    </>
  );
}

export type StakeholderStoryProps = {
  /** The research team whose feed this is. */
  workspaceName?: string;
  /** What is on each channel. Undefined while it is still loading. */
  channels: ChannelInfo[] | undefined;
  /** A researcher looking at what their stakeholders get. */
  preview?: boolean;
  /** Called with the path to open: the chosen channel, or the channel list when nothing is on yet. */
  onDone: (path: string) => void;
};

/**
 * The stakeholder's version of the product story, in the same shell as the
 * researcher one. Four scenes: shared TV, buried research, their own team's
 * scenes playing on a phone, then a channel guide to pick where to start.
 * It sells nothing and asks for nothing: it ends in the feed.
 */
export default function StakeholderStory({ workspaceName, channels, preview = false, onDone }: StakeholderStoryProps) {
  const reduced = useReducedMotion();
  const isDesktop = useIsDesktop();
  const team = workspaceName?.trim() || "Your research team";
  const [index, setIndex] = useState(0);
  const [filesOpened, setFilesOpened] = useState(0);
  const [picked, setPicked] = useState<DivisionSlug | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const live = firstLiveChannel(channels);
  const selected = picked ?? live;
  const featured = channels?.find((c) => c.slug === live)?.reels.slice(0, 3) ?? [];
  const hasScenes = featured.length > 0;
  const stepId = STEP_IDS[index]!;
  const last = index === STEP_IDS.length - 1;

  useEffect(() => {
    headingRef.current?.focus();
  }, [index]);

  useEffect(() => {
    try {
      window.history.replaceState({ ...window.history.state, [HISTORY_KEY]: 0 }, "");
    } catch {
      /* ignore */
    }
  }, []);

  // Browser Back steps through the story instead of leaving it.
  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const raw = (event.state as Record<string, unknown> | null)?.[HISTORY_KEY];
      if (typeof raw === "number" && raw >= 0 && raw < STEP_IDS.length) setIndex(raw);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const goTo = useCallback((nextIndex: number) => {
    const clamped = Math.min(STEP_IDS.length - 1, Math.max(0, nextIndex));
    setIndex(clamped);
    try {
      window.history.pushState({ [HISTORY_KEY]: clamped }, "");
    } catch {
      /* ignore */
    }
  }, []);

  const finish = useCallback(() => {
    markViewerOnboardingComplete();
    onDone(selected ? divisionFeedPath(selected) : DIVISION_HOME_PATH);
  }, [onDone, selected]);

  const next = useCallback(() => {
    if (last) finish();
    else goTo(index + 1);
  }, [finish, goTo, index, last]);

  const back = useCallback(() => {
    if (index > 0) goTo(index - 1);
  }, [goTo, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "BUTTON" || tag === "INPUT") return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        if (!last) goTo(index + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        back();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [back, goTo, index, last]);

  const digLine =
    filesOpened === 0
      ? "Five files. Tap one to start digging."
      : filesOpened >= 5
        ? "All five opened. It was one line on a page you skimmed."
        : filesOpened >= 3
          ? `${filesOpened} opened, nothing found. Nobody digs past this.`
          : `${filesOpened} opened. Still not it.`;

  const copy: Record<StepId, { eyebrow: string; title: string; body: string; cta: string }> = {
    then: {
      eyebrow: "Then",
      title: "Remember *8pm*?",
      body: "One channel. Everyone watched the same thing, and talked about it the next morning.",
      cta: "Keep watching",
    },
    problem: {
      eyebrow: "The problem",
      title: "Research doesn’t get *watched*.",
      body: `${team} learns something about your customers every week. It ends up in decks and documents nobody has time to open. Somewhere in there is the line that should change your next decision.`,
      cta: filesOpened >= 3 ? "Exactly. Show me better" : filesOpened > 0 ? "Give up digging" : "I’d rather not dig",
    },
    onair: {
      eyebrow: team,
      title: "So they put it *on air*.",
      body: hasScenes
        ? `These are real scenes from ${team}. Each one is a short finding with its source attached, so you can check where it came from.`
        : "Each finding becomes a short scene with its source attached. Nothing is published yet, so this one is a sample.",
      cta: "Show me the channels",
    },
    channels: {
      eyebrow: "Your channels",
      title: "Pick *your* channel.",
      body: "Each channel is its own feed. Start with the one closest to your work. You can switch from the bar at the top of the feed any time.",
      cta: selected ? `Start watching ${DIVISION_LABELS[selected]} 🚀` : "See the channels 🚀",
    },
  };
  const step = copy[stepId];

  const visual =
    stepId === "then" ? (
      <CrtTvVisual reduced={reduced} />
    ) : stepId === "problem" ? (
      <ScatteredFilesVisual reduced={reduced} onOpenedChange={setFilesOpened} />
    ) : stepId === "onair" ? (
      hasScenes ? (
        <TeamReelVisual reels={featured} teamName={team} reduced={reduced} />
      ) : (
        <ChannelPhoneVisual reduced={reduced} />
      )
    ) : (
      <ChannelGuideVisual channels={channels} selected={selected} onSelect={setPicked} />
    );

  const actions = (
    <>
      {index > 0 && (
        <button type="button" className="slop-btn slop-btn-ghost slop-btn-lg" onClick={back}>
          Back
        </button>
      )}
      <button
        type="button"
        className={cn("slop-btn slop-btn-primary slop-btn-lg", !isDesktop && "min-w-0 flex-1")}
        onClick={next}
      >
        {step.cta}
      </button>
    </>
  );

  return (
    <SlopShell className="h-dvh" contentClassName="min-h-0">
      <div
        className="flex min-h-0 flex-1 flex-col"
        onTouchStart={(e) => {
          const t = e.changedTouches[0];
          if (t) touchStart.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          const start = touchStart.current;
          const t = e.changedTouches[0];
          touchStart.current = null;
          if (!start || !t) return;
          const dx = t.clientX - start.x;
          const dy = t.clientY - start.y;
          if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return;
          if (dx < 0) {
            if (!last) goTo(index + 1);
          } else back();
        }}
      >
        <div className="relative z-20 flex gap-1.5 px-6 pt-3.5" aria-hidden>
          {STEP_IDS.map((id, i) => (
            <span
              key={id}
              className="h-1 flex-1 rounded-sm"
              style={{
                background: i <= index ? "#c084fc" : "rgba(255,255,255,0.12)",
                transition: reduced ? undefined : "background .4s ease",
              }}
            />
          ))}
        </div>

        <header className="slop-navbar relative z-20 shrink-0">
          <div className="slop-navbar-inner" style={{ flexWrap: "wrap", padding: "8px 24px" }}>
            <SlopBrand />
            <div className="slop-row">
              <span className="slop-status max-sm:hidden">
                <span className="slop-dot slop-dot-green" />
                {preview ? "Stakeholder preview" : "You’re in"}
              </span>
              {!last && (
                <button type="button" className="slop-btn slop-btn-ghost min-h-11" onClick={finish}>
                  Skip the story
                </button>
              )}
            </div>
          </div>
        </header>

        <div className="relative z-0 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <main className="mx-auto flex min-h-full w-full max-w-[1200px] flex-col flex-wrap items-center gap-8 px-6 py-6 lg:flex-row lg:gap-x-16">
            <div
              key={`copy-${stepId}`}
              className="rf-rise flex w-full flex-col items-start gap-5 lg:max-w-[520px] lg:flex-[1_1_400px]"
            >
              <SlopPill dot={PILL_DOTS[index]}>{step.eyebrow}</SlopPill>
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="slop-h1 m-0 text-balance outline-none"
                style={{ fontSize: "clamp(40px, 5.2vw, 68px)" }}
              >
                <Title text={step.title} />
              </h1>
              <p className="slop-lead m-0 max-w-[44ch]">{step.body}</p>
              {stepId === "problem" && (
                <p aria-live="polite" className="m-0 text-base font-semibold">
                  {digLine}
                </p>
              )}
              {isDesktop && <div className="slop-row mt-2 flex-wrap gap-2">{actions}</div>}
            </div>

            <div
              className={cn(
                "relative flex min-h-[280px] w-full min-w-0 shrink-0 items-center justify-center lg:min-h-[440px] lg:flex-[1_1_440px]",
              )}
            >
              <div key={`visual-${stepId}`} className="rf-rise relative z-0 w-full">
                {visual}
              </div>
            </div>
          </main>
        </div>

        {/* On a phone the visual sits below the copy, so the buttons stay pinned in reach. */}
        {!isDesktop && (
          <footer className="relative z-20 flex shrink-0 gap-2 border-t border-white/10 bg-[#020617]/90 px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
            {actions}
          </footer>
        )}
      </div>
    </SlopShell>
  );
}
