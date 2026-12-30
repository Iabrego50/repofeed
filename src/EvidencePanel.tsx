import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { X } from "lucide-react";
import Discussion from "./Discussion";
import type { Snack } from "./data";
import { StudyChip } from "./StudyChip";
import { speakerChip, story } from "./lib/reel-story";

export function EvidenceDrawer({
  item,
  user,
  saved,
  inDeck,
  focusComments,
  onSave,
  onExport,
  close,
}: {
  item: Snack;
  user: string;
  saved: boolean;
  inDeck: boolean;
  focusComments: boolean;
  onSave: () => void;
  onExport: () => void;
  close: () => void;
}) {
  const beats = story(item);
  const panel = useRef<HTMLElement>(null);
  const comments = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; dy: number } | null>(null);

  useEffect(() => {
    const root = panel.current;
    if (!root) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusables = () =>
      [...root.querySelectorAll<HTMLElement>(
        'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])',
      )].filter((el) => !el.hasAttribute("disabled"));
    (focusables()[0] ?? root).focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [close, item.id]);

  useEffect(() => {
    if (!focusComments) return;
    comments.current?.scrollIntoView({ block: "start" });
    comments.current?.querySelector("textarea")?.focus();
  }, [focusComments, item.id]);

  function onHandleDown(e: ReactPointerEvent<HTMLDivElement>) {
    drag.current = { y: e.clientY, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onHandleMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    drag.current.dy = e.clientY - drag.current.y;
  }
  function onHandleUp() {
    if (drag.current && drag.current.dy > 72) close();
    drag.current = null;
  }

  return (
    <div className="evidenceLayer">
      <button
        type="button"
        className="evidenceScrim"
        aria-label="Close evidence"
        onClick={close}
      />
      <aside
        ref={panel}
        className="evidenceDrawer"
        role="dialog"
        aria-modal="true"
        aria-label="Evidence"
        tabIndex={-1}
      >
        <div
          className="evidenceHandle"
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
        >
          <span />
        </div>
        <button className="close icon" aria-label="Close" onClick={close}>
          <X />
        </button>
        <div className="evidenceScroll">
          <StudyChip study={item.study || item.topic} />
          <h2>{beats.insight}</h2>
          {item.detail.replace(/[“”]/g, "").trim() !== beats.quote ? (
            <p className="insightCopy">{item.detail}</p>
          ) : null}
          {beats.quote ? (
            <blockquote className="pulledQuote">
              “{beats.quote}”
              <cite>
                {speakerChip(beats.speaker)}
                {item.study ? " · " + item.study : ""}
              </cite>
            </blockquote>
          ) : null}
          <div className="evidenceActions">
            <button type="button" className="primary" onClick={onSave}>
              {saved ? "Saved" : "Save"}
            </button>
            <button type="button" aria-pressed={inDeck} onClick={onExport}>
              {inDeck ? "In deck" : "Add to PPT"}
            </button>
          </div>
          <div ref={comments} className="evidenceComments">
            <Discussion
              key={item.id}
              title={item.title}
              reel={item.id}
              user={user}
              layout="panel"
              open
              onOpen={() => {}}
              onClose={() => {}}
            />
          </div>
        </div>
      </aside>
    </div>
  );
}
