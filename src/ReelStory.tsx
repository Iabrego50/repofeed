import "./reel-story.css";
import { story, storyBeat } from "./lib/reel-story";

type Item = { title: string; topic: string; study: string; detail: string };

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
  return (
    <section className="snStory" aria-label={item.title}>
      <div className="snMeta">
        <b>{item.topic}</b>
        <span>{item.study}</span>
      </div>
      <div className="snStage">
        <div
          key={Number(second)}
          className={
            "snLine " +
            (second ? "snSupport " : "") +
            (line.length > 78 ? "snDense" : line.length > 46 ? "snLong" : "")
          }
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
