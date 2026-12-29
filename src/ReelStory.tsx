import { useLayoutEffect, useRef } from "react";
import "./reel-story.css";
import {
  fitClass,
  highlightParts,
  speakerChip,
  story,
  storyBeat,
} from "./lib/reel-story";

type Item = { title: string; topic: string; study: string; detail: string };

/**
 * Centered insight → quote overlay. Follows the media/still clock via
 * `progress` so pause and seek stay in sync. Actions stay at the bottom.
 */
export function ReelStory({
  item,
  progress,
}: {
  item: Item;
  progress: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const beats = story(item);
  const hasQuote = Boolean(beats.quote);
  const phase = storyBeat(progress, beats.quote);
  const labelTopic = (beats.topic || "USERS").toUpperCase();
  const hit = highlightParts(beats.insight);
  const chip = beats.speaker ? speakerChip(beats.speaker) : "";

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
      <div className="rsLabel">
        <span className="rsDot" aria-hidden />
        <span className="rsTopic">{labelTopic}</span>
      </div>

      <div className="rsStage">
        <div
          className={
            "rsBeat rsInsight " +
            fitClass(beats.insight) +
            (phase === "insight" ? " rsOn" : "")
          }
          aria-hidden={phase !== "insight"}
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
            <span className="rsQuoteMark" aria-hidden>
              “
            </span>
            <blockquote className="rsQuote">{beats.quote}</blockquote>
            {chip ? <cite className="rsSpeaker">{chip}</cite> : null}
          </div>
        ) : null}
      </div>

      {hasQuote ? (
        <div className="rsSegments" aria-hidden>
          <i className={phase === "insight" ? "on" : ""} />
          <i className={phase === "quote" ? "on" : ""} />
        </div>
      ) : null}
    </div>
  );
}
