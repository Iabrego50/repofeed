import { useState } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { SlidePreview } from "./SlidePreview";
import { deckPlan } from "./lib/deck-slides";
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
  const ordered = deck.ids
    .map((id) => byId.get(id))
    .filter((card): card is ExportCard => Boolean(card));
  const slides = deckPlan(deck.title, ordered);
  const insightIds = slides
    .filter((slide) => slide.kind === "insight")
    .map((slide) => (slide.kind === "insight" ? slide.card.id : ""));

  return (
    <div className="deckView" role="dialog" aria-label="Deck">
      <div className="deckBar">
        <button
          type="button"
          className="icon"
          aria-label="Close deck"
          onClick={close}
        >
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
        {ordered.length ? (
          slides.map((slide) => {
            if (slide.kind !== "insight") {
              return (
                <SlidePreview key={slide.kind + slide.number} slide={slide} />
              );
            }
            const index = insightIds.indexOf(slide.card.id);
            const deckIndex = deck.ids.indexOf(slide.card.id);
            return (
              <div
                className="deckRow"
                key={slide.card.id}
                draggable
                onDragStart={() => setDragFrom(deckIndex)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragFrom == null) return;
                  onChange(reorderDeckIds(deck, dragFrom, deckIndex));
                  setDragFrom(null);
                }}
              >
                <SlidePreview slide={slide} />
                <div className="deckRowActions">
                  <span>
                    Insight {index + 1} of {insightIds.length}
                  </span>
                  <button
                    type="button"
                    aria-label={"Move slide " + (index + 1) + " up"}
                    disabled={deckIndex <= 0}
                    onClick={() =>
                      onChange(moveDeckId(deck, slide.card.id, -1))
                    }
                  >
                    <ChevronUp size={18} />
                  </button>
                  <button
                    type="button"
                    aria-label={"Move slide " + (index + 1) + " down"}
                    disabled={deckIndex === deck.ids.length - 1}
                    onClick={() => onChange(moveDeckId(deck, slide.card.id, 1))}
                  >
                    <ChevronDown size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...deck,
                        ids: deck.ids.filter((item) => item !== slide.card.id),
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
          <>
            <SlidePreview slide={slides[0]} />
            <p className="deckEmpty">
              Add reels with Add to PPT, then export the deck.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
