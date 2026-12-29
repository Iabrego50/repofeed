import type { Snack } from "./data";

export function Story({ item, time }: { item: Snack; time: number }) {
  const beats = item.storyboard?.beats ?? [];
  if (!beats.length) return null;
  const current =
    [...beats].reverse().find((beat) => time >= beat.at) ?? beats[0];
  return (
    <div className={"storyBeat " + current.type} aria-live="polite">
      {current.type === "quote" ? (
        <blockquote>
          <p>“{current.text.replace(/^["“]|["”]$/g, "")}”</p>
          {current.sub && <cite>{current.sub}</cite>}
        </blockquote>
      ) : current.type === "steps" || current.type === "diagram" ? (
        <div className="storyCard">
          <small>{current.text}</small>
          <ol>
            {(current.items?.length ? current.items : [current.sub || current.text]).map(
              (step) => (
                <li key={step}>{step}</li>
              ),
            )}
          </ol>
        </div>
      ) : current.type === "before_after" ? (
        <div className="storySplit">
          <div>
            <small>Before</small>
            <p>{current.sub || "The old path"}</p>
          </div>
          <div>
            <small>After</small>
            <p>{current.text}</p>
          </div>
        </div>
      ) : current.type === "stat" ? (
        <div className="storyStat">
          <strong>{current.text}</strong>
          {current.sub && <span>{current.sub}</span>}
        </div>
      ) : (
        <p className="storyKinetic">{current.text}</p>
      )}
    </div>
  );
}
