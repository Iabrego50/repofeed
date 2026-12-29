import { useEffect, useState } from "react";
import type { Snack } from "./data";
import { fetchStoryFrame } from "./media";

const VISUAL = new Set(["scene", "icons", "diagram", "shapes", "contrast"]);

function family(motif: string) {
  const value = motif.toLowerCase();
  if (/\b(price|cost|pay|payday|receipt|money|checkout)\b/.test(value)) return "pay";
  if (/\b(safe|safety|trust|ethics|consent|people)\b/.test(value)) return "care";
  if (/\b(story|decision|evidence|claim|strategy)\b/.test(value)) return "path";
  return "spark";
}

function Glyph({ name }: { name: string }) {
  if (name === "receipt")
    return (
      <g>
        <rect x="8" y="4" width="20" height="28" rx="3" />
        <path d="M12 12h12M12 18h12M12 24h8" />
      </g>
    );
  if (name === "clock")
    return (
      <g>
        <circle cx="18" cy="18" r="12" />
        <path d="M18 11v8l5 3" />
      </g>
    );
  if (name === "shield")
    return <path d="M18 4l12 5v8c0 8-6 13-12 15C12 30 6 25 6 17V9z" />;
  if (name === "path")
    return <path d="M6 26c6-2 6-14 12-16s6 8 12 6" />;
  if (name === "people")
    return (
      <g>
        <circle cx="13" cy="13" r="4" />
        <circle cx="23" cy="13" r="4" />
        <path d="M6 28c1-6 5-8 7-8s6 2 7 8M16 28c1-6 5-8 7-8s6 2 7 8" />
      </g>
    );
  if (name === "check")
    return <path d="M8 18l6 6 14-14" />;
  if (name === "alert")
    return (
      <g>
        <path d="M18 6l13 24H5z" />
        <path d="M18 15v7" />
      </g>
    );
  return <path d="M18 4l3 10 10 3-10 3-3 10-3-10-10-3 10-3z" />;
}

function Motif({
  type,
  motif,
  icons,
}: {
  type: string;
  motif: string;
  icons?: string[];
}) {
  const kind = family(motif);
  const marks = icons?.length ? icons : kind === "pay" ? ["receipt", "clock", "check"] : kind === "care" ? ["shield", "people", "check"] : ["path", "spark", "check"];
  return (
    <svg className={"storyMotif " + kind} viewBox="0 0 220 160" aria-hidden="true">
      <circle className="storyOrb" cx="168" cy="42" r="28" />
      <circle className="storyOrb delay" cx="48" cy="118" r="18" />
      {type === "diagram" || type === "contrast" ? (
        <>
          <rect className="storyPanel" x="18" y="38" width="78" height="84" rx="18" />
          <rect className="storyPanel alt" x="124" y="38" width="78" height="84" rx="18" />
          <path className="storyLink" d="M96 80h28" />
        </>
      ) : type === "shapes" ? (
        <>
          <rect className="storyPanel" x="36" y="34" width="64" height="64" rx="16" />
          <circle className="storyPanel alt" cx="150" cy="96" r="34" />
        </>
      ) : (
        marks.slice(0, 3).map((name, index) => (
          <g key={name + index} className="storyGlyph" transform={`translate(${28 + index * 58} 58)`}>
            <Glyph name={name} />
          </g>
        ))
      )}
    </svg>
  );
}

export function Story({ item, time }: { item: Snack; time: number }) {
  const beats = (item.storyboard?.beats ?? []).filter(
    (beat) => VISUAL.has(beat.type) && !beat.text && !beat.sub && !beat.items,
  );
  const current = [...beats].reverse().find((beat) => time >= beat.at) ?? beats[0];
  const [loaded, setLoaded] = useState<{ image: string; url: string } | null>(null);
  useEffect(() => {
    let active = true;
    let url = "";
    const image = current?.image;
    if (!image) return;
    fetchStoryFrame(image)
      .then((blob) => {
        if (!active || !blob) return;
        url = URL.createObjectURL(blob);
        setLoaded({ image, url });
      })
      .catch(() => {
        if (active) setLoaded(null);
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [current?.image]);
  const frame = loaded && loaded.image === current?.image ? loaded.url : "";
  if (!current) return null;
  return (
    <div className={"storyVisual " + current.type} aria-hidden="true">
      {frame ? (
        <img className="storyFrame" src={frame} alt="" />
      ) : (
        <Motif type={current.type} motif={current.motif || item.topic} icons={current.icons} />
      )}
    </div>
  );
}
