import { useState } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { SlidePreview } from "./SlidePreview";
import type { ExportCard } from "./lib/export-reel";
import { moveDeckId, reorderDeckIds, type DeckState } from "./lib/deck";

export function DeckView({
  deck,
  cards,
  exporting,
  onChange,
  onExport,
  close,
}: {
  deck: DeckState;
  cards: ExportCard[];
  exporting: boolean;
  onChange: (deck: DeckState) => void;
  onExport: () => void;
  close: () => void;
}) {
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const byId = new Map(cards.map((card) => [card.id, card]));
  return (
    <div className="deckView" role="dialog" aria-label="Deck">
      <div className="deckBar">
        <button type="button" className="icon" aria-label="Close deck" onClick={close}>
          <X />
        </button>
        <label>
          Deck title
          <input
            value={deck.title}
            maxLength={80}
            onChange={(e) => onChange({ ...deck, title: e.target.value })}
          />
        </label>
        <button
          type="button"
          className="primary"
          disabled={!deck.ids.length || exporting}
          onClick={onExport}
        >
          {exporting ? "Preparing PowerPoint…" : "Export PowerPoint"}
        </button>
      </div>
      <div className="deckBody">
        <SlidePreview title={deck.title} />
        {deck.ids.length ? (
          deck.ids.map((id, index) => {
            const card = byId.get(id);
            return (
              <div
                className="deckRow"
                key={id}
                draggable
                onDragStart={() => setDragFrom(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragFrom == null) return;
                  onChange(reorderDeckIds(deck, dragFrom, index));
                  setDragFrom(null);
                }}
              >
                <SlidePreview card={card} />
                <div className="deckRowActions">
                  <span>{index + 1}</span>
                  <button
                    type="button"
                    aria-label={"Move slide " + (index + 1) + " up"}
                    disabled={index === 0}
                    onClick={() => onChange(moveDeckId(deck, id, -1))}
                  >
                    <ChevronUp size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label={"Move slide " + (index + 1) + " down"}
                    disabled={index === deck.ids.length - 1}
                    onClick={() => onChange(moveDeckId(deck, id, 1))}
                  >
                    <ChevronDown size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...deck,
                        ids: deck.ids.filter((item) => item !== id),
                      })
                    }
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <p className="deckEmpty">Add reels with Add to PPT, then export the deck.</p>
        )}
      </div>
    </div>
  );
}
