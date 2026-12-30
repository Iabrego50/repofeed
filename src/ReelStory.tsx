import { useLayoutEffect, useRef } from "react";
import "./reel-story.css";
import { StudyChip } from "./StudyChip";
import { fitClass, highlightParts, speakerChip, story } from "./lib/reel-story";
import { storyBeatAt } from "./lib/reading";

type Item = {
  title: string;
  topic: string;
  study: string;
  detail: string;
  speaker_type?: string | null;
};

/**
 * Insight, then quote. The insight stays on screen as a small anchor while
 * the quote plays. One progress bar lives on the slide, not in this layer.
 */
export function ReelStory({
  item,
  time,
  duration,
}: {
  item: Item;
  time: number;
  duration: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const beats = story(item);
  const hasQuote = Boolean(beats.quote);
  const phase = storyBeatAt(time, duration, beats.quote);
  const hit = highlightParts(beats.insight);
  const who = beats.speaker ? speakerChip(beats.speaker) : "";

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.dataset.reduced = reduced ? "true" : "false";
  }, [item.title, item.detail]);

  return (
    <div
      className="reelStory kinStory"
      ref={root}
      role="group"
      aria-label={item.title}
      data-beat={phase}
    >
      <div className="rsStage">
        <StudyChip study={beats.study || beats.topic || "Study"} />
        <div
          className={
            "rsBeat rsInsight " +
            fitClass(beats.insight) +
            (phase === "insight" ? " rsOn" : " rsAnchor")
          }
        >
          <h2 className="rsHeadline">
            {hit.before}
            <span className="rsHit">{hit.highlight}</span>
            {hit.after}
          </h2>
        </div>
        {hasQuote ? (
          <div
            className={
              "rsBeat rsQuoteBeat " +
              fitClass(beats.quote) +
              (phase === "quote" ? " rsOn" : "")
            }
            aria-hidden={phase !== "quote"}
          >
            <blockquote className="rsQuote">“{beats.quote}”</blockquote>
            {who ? <cite className="rsSpeaker">{who}</cite> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
