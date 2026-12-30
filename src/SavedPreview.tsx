import { X } from "lucide-react";
import type { ExportCard } from "./lib/export-reel";

export function SavedPreview({
  cards,
  exporting,
  onExport,
  close,
}: {
  cards: ExportCard[];
  exporting: boolean;
  onExport: () => void;
  close: () => void;
}) {
  return (
    <div className="deckView" role="dialog" aria-label="Saved PDF preview">
      <div className="deckBar">
        <button type="button" className="icon" aria-label="Close preview" onClick={close}>
          <X />
        </button>
        <strong>Saved research digest</strong>
        <button
          type="button"
          className="primary"
          disabled={!cards.length || exporting}
          onClick={onExport}
        >
          {exporting ? "Preparing PDF…" : "Export PDF"}
        </button>
      </div>
      <div className="deckBody savedPages">
        {cards.map((card) => (
          <div className="savedPage" key={card.id}>
            <span
              className="deckChip"
              style={{ background: card.studyBg, color: card.studyFg }}
            >
              {card.study}
            </span>
            <h3>{card.headline}</h3>
            {card.image ? <img src={card.image} alt="" /> : null}
            {card.quote ? <blockquote>“{card.quote}”</blockquote> : null}
            {card.speaker ? <p>{card.speaker}</p> : null}
          </div>
        ))}
      </div>
    </div>
  );
}
