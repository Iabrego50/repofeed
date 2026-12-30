import type { ExportCard } from "./lib/export-reel";

/** 16:9 HTML stand-in for the PowerPoint slide the export writes. */
export function SlidePreview({
  card,
  title,
}: {
  card?: ExportCard;
  title?: string;
}) {
  if (!card) {
    return (
      <div className="deckSlide deckCover" aria-label={title || "Deck title"}>
        <p>Snap Snacks</p>
        <h3>{title || "Research deck"}</h3>
      </div>
    );
  }
  return (
    <div
      className={"deckSlide" + (card.image ? " hasImage" : "")}
      aria-label={card.headline}
    >
      {card.image ? <img src={card.image} alt="" /> : null}
      <div className="deckSlideCopy">
        <span
          className="deckChip"
          style={{ background: card.studyBg, color: card.studyFg }}
        >
          {card.study}
        </span>
        <h3>{card.headline}</h3>
        {card.quote ? <blockquote>“{card.quote}”</blockquote> : null}
        {card.quote ? (
          <p className="deckSpeaker">
            {[card.speaker, card.study].filter(Boolean).join(" · ")}
          </p>
        ) : null}
        <small>Snap Snacks</small>
      </div>
    </div>
  );
}
