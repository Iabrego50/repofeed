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
 * Target-feed overlay copy: huge left-aligned insight → quote over a dark
 * scrim. Beat segments live at the top of the reel; actions stay outside.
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
      <div className="rsBeats" aria-hidden>
        <i className={phase === "insight" ? "on" : ""} />
        {hasQuote ? <i className={phase === "quote" ? "on" : ""} /> : null}
        <span className="rsDash" />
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
            <blockquote className="rsQuote">“{beats.quote}”</blockquote>
            {who ? <cite className="rsSpeaker">{who}</cite> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
