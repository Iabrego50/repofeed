import "./reel-story.css";
import { useLayoutEffect, useRef } from "react";
import {
  MIN_FIT_SCALE,
  fitClass,
  nextFitScale,
  story,
  storyBeat,
} from "./lib/reel-story";

type Item = { title: string; topic: string; study: string; detail: string };

/** Shrinks the beat until it fits its box; clamps with an ellipsis at the floor. */
function fit(stage: HTMLElement, box: HTMLElement) {
  const text = box.firstElementChild as HTMLElement | null;
  if (!text) return;
  box.style.removeProperty("--fit");
  text.classList.remove("snClamp");
  text.style.removeProperty("--lines");
  const style = getComputedStyle(stage);
  const room =
    stage.clientHeight -
    parseFloat(style.paddingTop) -
    parseFloat(style.paddingBottom);
  if (!(room > 0)) return;
  let scale = 1;
  while (box.offsetHeight > room + 1 && scale > MIN_FIT_SCALE) {
    scale = nextFitScale(scale);
    box.style.setProperty("--fit", String(scale));
  }
  if (box.offsetHeight > room + 1) {
    const line = parseFloat(getComputedStyle(text).lineHeight);
    text.style.setProperty(
      "--lines",
      String(Math.max(1, Math.floor(room / line))),
    );
    text.classList.add("snClamp");
  }
}

export function ReelStory({
  item,
  progress,
}: {
  item: Item;
  progress: number;
}) {
  const { headline, support, quote } = story(item);
  const second = storyBeat(progress, support) === "support";
  const line = second ? support : headline;
  const stage = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const s = stage.current,
      b = box.current;
    if (!s || !b) return;
    let live = true;
    const run = () => live && fit(s, b);
    run();
    void document.fonts?.ready.then(run);
    const watch =
      typeof ResizeObserver === "function" ? new ResizeObserver(run) : null;
    watch?.observe(s);
    return () => {
      live = false;
      watch?.disconnect();
    };
  }, [line, second]);
  return (
    <section className="snStory" aria-label={item.title}>
      <div className="snMeta">
        <b>{item.topic}</b>
        <span>{item.study}</span>
      </div>
      <div className="snStage" ref={stage}>
        <div
          key={second ? "support" : "headline"}
          ref={box}
          className={"snLine " + (second ? "snSupport " : "") + fitClass(line)}
        >
          {second ? quote ? <q>{line}</q> : <p>{line}</p> : <h1>{line}</h1>}
        </div>
      </div>
      <div className="snBeats" aria-hidden="true">
        {(support ? [false, true] : [false]).map((v) => (
          <i key={+v} className={v === second ? "active" : ""} />
        ))}
      </div>
    </section>
  );
}
