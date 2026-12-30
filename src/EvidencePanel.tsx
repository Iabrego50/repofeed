import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import Discussion from "./Discussion";
import type { Snack } from "./data";
import { StudyChip } from "./StudyChip";
import { speakerChip, story } from "./lib/reel-story";

export function EvidencePanel({
  item,
  user,
  saved,
  onSave,
  onExport,
  exporting,
}: {
  item: Snack;
  user: string;
  saved: boolean;
  onSave: () => void;
  onExport: () => void;
  exporting: boolean;
}) {
  const beats = story(item);
  return (
    <aside className="evidencePanel" aria-label="Evidence">
      <div className="evidenceBody">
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
          <button type="button" onClick={onExport} disabled={exporting}>
            {exporting ? "Preparing slide…" : "Add to PPT"}
          </button>
        </div>
      </div>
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
    </aside>
  );
}

export function EvidenceSheet({
  item,
  expanded,
  onExpand,
  onExport,
  exporting,
  close,
}: {
  item: Snack;
  expanded: boolean;
  onExpand: () => void;
  onExport: () => void;
  exporting: boolean;
  close: () => void;
}) {
  const beats = story(item);
  const el = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    el.current?.showModal();
  }, []);
  return (
    <dialog
      ref={el}
      className="evidenceSheet"
      aria-label="Evidence"
      onCancel={close}
      onClick={(e) => {
        if (e.target === el.current) close();
      }}
    >
      <button className="close icon" aria-label="Close" onClick={close}>
        <X />
      </button>
      <StudyChip study={item.study || item.topic} />
      {beats.quote ? (
        <blockquote className="pulledQuote">
          “{beats.quote}”
          <cite>
            {speakerChip(beats.speaker)}
            {item.study ? " · " + item.study : ""}
          </cite>
        </blockquote>
      ) : (
        <h2>{beats.insight}</h2>
      )}
      {expanded ? <p className="insightCopy">{item.detail}</p> : null}
      <div className="evidenceActions">
        <button type="button" onClick={onExpand}>
          {expanded ? "Hide full insight" : "View full insight"}
        </button>
        <button type="button" onClick={onExport} disabled={exporting}>
          {exporting ? "Preparing slide…" : "Add to PPT"}
        </button>
      </div>
    </dialog>
  );
}
