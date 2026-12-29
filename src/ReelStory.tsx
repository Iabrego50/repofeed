import { useLayoutEffect, useRef } from "react";
import "./reel-story.css";
import { fitClass, story, storyBeat } from "./lib/reel-story";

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
  const labelStudy = beats.study || beats.topic;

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
        <span className="rsTopic">{labelTopic}</span>
        {labelStudy ? (
          <>
            <span className="rsPipe" aria-hidden>
              |
            </span>
            <span className="rsStudy">{labelStudy}</span>
          </>
        ) : null}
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
          <h2 className="rsHeadline">{beats.insight}</h2>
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
            <blockquote className="rsQuote">
              <span className="rsMark" aria-hidden>
                “
              </span>
              {beats.quote}
              <span className="rsMark" aria-hidden>
                ”
              </span>
            </blockquote>
            {beats.speaker ? (
              <cite className="rsSpeaker">{beats.speaker}</cite>
            ) : null}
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
