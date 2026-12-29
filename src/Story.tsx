import { useEffect, useState } from "react";
import type { Snack } from "./data";
import { fetchStoryFrame } from "./media";

const VISUAL = new Set(["scene", "icons", "diagram", "shapes", "contrast"]);

function family(motif: string) {
  const value = motif.toLowerCase();
  if (/\b(price|cost|pay|payday|receipt|money|checkout)\b/.test(value)) return "pay";
  if (/\b(safe|safety|trust|ethics|consent|people|approval)\b/.test(value)) return "care";
  if (/\b(story|decision|evidence|claim|strategy|support|reminder)\b/.test(value)) return "path";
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
  if (name === "path") return <path d="M6 26c6-2 6-14 12-16s6 8 12 6" />;
  if (name === "people")
    return (
      <g>
        <circle cx="13" cy="13" r="4" />
        <circle cx="23" cy="13" r="4" />
        <path d="M6 28c1-6 5-8 7-8s6 2 7 8M16 28c1-6 5-8 7-8s6 2 7 8" />
      </g>
    );
  if (name === "check") return <path d="M8 18l6 6 14-14" />;
  if (name === "alert")
    return (
      <g>
        <path d="M18 6l13 24H5z" />
        <path d="M18 15v7" />
      </g>
    );
  return <path d="M18 4l3 10 10 3-10 3-3 10-3-10-10-3 10-3z" />;
}

function ScenePicture({ kind }: { kind: string }) {
  if (kind === "pay")
    return (
      <g className="storyScene">
        <circle cx="62" cy="58" r="16" />
        <path d="M38 118c4-28 16-40 24-40s20 12 24 40" />
        <rect x="118" y="42" width="58" height="78" rx="8" />
        <path d="M130 64h34M130 80h34M130 96h22" />
        <circle cx="168" cy="112" r="16" />
        <path d="M168 104v10l7 4" />
      </g>
    );
  if (kind === "care")
    return (
      <g className="storyScene">
        <path d="M110 28l46 18v30c0 28-22 46-46 54-24-8-46-26-46-54V46z" />
        <circle cx="78" cy="78" r="12" />
        <circle cx="142" cy="78" r="12" />
        <path d="M58 118c3-16 12-22 20-22s17 6 20 22M122 118c3-16 12-22 20-22s17 6 20 22" />
      </g>
    );
  if (kind === "path")
    return (
      <g className="storyScene">
        <circle cx="48" cy="108" r="10" />
        <circle cx="110" cy="62" r="10" />
        <circle cx="172" cy="96" r="10" />
        <path d="M58 104c18-8 28-34 42-38s28 18 62 28" />
        <path d="M164 88l10 8-12 6" />
      </g>
    );
  return (
    <g className="storyScene">
      <circle cx="70" cy="78" r="28" />
      <rect x="118" y="48" width="64" height="64" rx="18" />
      <path d="M98 78h20" />
    </g>
  );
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
  const marks =
    icons?.length
      ? icons
      : kind === "pay"
        ? ["receipt", "clock", "check"]
        : kind === "care"
          ? ["shield", "people", "check"]
          : ["path", "spark", "check"];
  return (
    <svg className={"storyMotif " + kind} viewBox="0 0 220 88" aria-hidden="true">
      <circle className="storyOrb" cx="204" cy="16" r="10" />
      <circle className="storyOrb delay" cx="16" cy="72" r="8" />
      {type === "scene" ? (
        <g transform="translate(18 4) scale(0.82)">
          <ScenePicture kind={kind} />
        </g>
      ) : type === "diagram" || type === "contrast" ? (
        <>
          <rect className="storyPanel" x="22" y="12" width="70" height="64" rx="16" />
          <rect className="storyPanel alt" x="128" y="12" width="70" height="64" rx="16" />
          <path className="storyLink" d="M92 44h36" />
          <g className="storyGlyph" transform="translate(39 26) scale(1.15)">
            <Glyph name={marks[0] || "spark"} />
          </g>
          <g className="storyGlyph" transform="translate(145 26) scale(1.15)">
            <Glyph name={marks[2] || "check"} />
          </g>
        </>
      ) : type === "shapes" ? (
        <>
          <rect className="storyPanel" x="38" y="14" width="58" height="58" rx="16" />
          <circle className="storyPanel alt" cx="154" cy="46" r="28" />
        </>
      ) : (
        marks.slice(0, 3).map((name, index) => (
          <g key={name + index} className="storyGlyph" transform={`translate(${34 + index * 58} 22) scale(1.25)`}>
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
  const overClip = Boolean(item.media || item.clip);
  if (frame)
    return (
      <>
        <img className="storyFrame" src={frame} alt="" aria-hidden="true" />
        <div className="storyFrameShade" aria-hidden="true" />
      </>
    );
  return (
    <div className={"storyVisual " + current.type + (overClip ? " overClip" : "")} aria-hidden="true">
      <Motif type={current.type} motif={current.motif || item.topic} icons={current.icons} />
    </div>
  );
}
