import { useLayoutEffect, useRef } from "react";
import "./reel-story.css";
import { story } from "./lib/kin-story";

type Item = { title: string; topic: string; study: string; detail: string };

const clamp = (n: number) => Math.max(0, Math.min(1, n));

export function ReelStory({
  item,
  progress,
}: {
  item: Item;
  progress: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const fraction = useRef(progress);
  useLayoutEffect(() => {
    fraction.current = progress;
  }, [progress]);
  const { beats } = story(item);
  useLayoutEffect(() => {
    const root = ref.current!;
    const video = root.closest("article")?.querySelector("video");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const stroke = root.querySelector<SVGPathElement>(".kinStroke");
    const scenes = Array.from(
      root.querySelectorAll<HTMLElement>(".kinScene"),
    ).map((el) => ({
      el,
      lines: Array.from(el.querySelectorAll<HTMLElement>(".kinInk")),
    }));
    let id = 0,
      prev = -1;
    const draw = () => {
      const p =
        video && video.duration > 0 && !video.error
          ? video.currentTime / video.duration
          : fraction.current;
      const u = Math.min(0.999999, clamp(p));
      if (u !== prev) {
        prev = u;
        const n = scenes.length,
          phase = u * n,
          which = Math.floor(phase),
          t = phase - which;
        if (stroke)
          stroke.style.strokeDashoffset = String(
            reduced.matches ? 0 : (1 - clamp((t - 0.145) / 0.165)) ** 2,
          );
        scenes.forEach(({ el, lines }, i) => {
          el.hidden = i !== which;
          if (i !== which) return;
          const exit =
            reduced.matches || n === 1 || i === n - 1
              ? 0
              : clamp((t - 0.913) / 0.087) ** 2;
          el.style.opacity = String(1 - exit);
          el.style.transform = "translateY(" + -exit * 12 + "%)";
          lines.forEach((line, j) => {
            const incoming =
              reduced.matches || (video?.paused && u === 0)
                ? 1
                : clamp((t - j * 0.043) / 0.205);
            const rest = (1 - incoming) ** 4;
            const x = 0;
            line.style.transform =
              "translate3d(" +
              x +
              "%," +
              (i === 1 ? 45 : 110) * rest +
              "%,0) scale(" +
              (1 - rest * 0.045) +
              ")";
            line.style.opacity = String(clamp(incoming * 3.6));
          });
        });
      }
      id = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(id);
  }, [item.title, item.study, item.detail]);
  return (
    <div className="kinStory" ref={ref} role="group" aria-label={item.title}>
      {beats.map((beat, i) => {
        const lines = beat.split("|"),
          max = Math.max(...lines.map((l) => l.length));
        const size =
          lines.length === 1
            ? Math.min(10, Math.sqrt(2100 / Math.max(1, max)))
            : Math.min(14.6, 159 / max);
        return (
          <div
            className={"kinScene " + (lines.length === 1 ? "kinAuto" : "")}
            key={i}
            hidden={i !== 0}
            style={{ fontSize: size + "cqw" }}
          >
            {lines.map((line, j) => (
              <span key={j} className="kinMask">
                <span
                  className={
                    "kinInk " +
                    (j === lines.length - 1 && j > 0 ? "kinAccent" : "")
                  }
                >
                  {i === 0 && j === lines.length - 1 && j > 0 ? (
                    <span className="kinMarked">
                      {line}
                      <svg
                        viewBox="0 0 240 14"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <path
                          className="kinStroke"
                          d="M3 11 Q104 -2 237 6"
                          stroke="currentColor"
                          strokeWidth="3.3"
                          strokeLinecap="round"
                          fill="none"
                          pathLength="1"
                          strokeDasharray="1"
                        />
                      </svg>
                    </span>
                  ) : (
                    line
                  )}
                </span>
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
