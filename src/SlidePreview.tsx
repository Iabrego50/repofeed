import type { ReactNode } from "react";
import type { DeckSlide } from "./lib/deck-slides";
import { highlightRuns, NEXT_STEP_PROMPTS } from "./lib/deck-slides";

function Frame({ children }: { children: ReactNode }) {
  return <div className="deckSlideFrame">{children}</div>;
}

function Footer({ number, dark }: { number: number; dark?: boolean }) {
  return (
    <div className={"deckFooter" + (dark ? " isDark" : "")}>
      <span>Snap Snacks</span>
      <span>{number}</span>
    </div>
  );
}

function Headline({ text }: { text: string }) {
  const hit = highlightRuns(text);
  return (
    <h3>
      {hit.before}
      {hit.highlight ? <em>{hit.highlight}</em> : null}
      {hit.after}
    </h3>
  );
}

/** 16:9 HTML stand-in for the PowerPoint slide the export writes. */
export function SlidePreview({ slide }: { slide: DeckSlide }) {
  if (slide.kind === "title") {
    return (
      <Frame>
        <div className="deckSlide deckTitle" aria-label={slide.title}>
          <p className="deckKicker">Snap Snacks</p>
          <h3>{slide.title}</h3>
          <p className="deckSubtitle">{slide.subtitle}</p>
          <p className="deckDate">{slide.date}</p>
          <p className="deckStudies">
            {slide.studies.length
              ? slide.studies.join("  ·  ")
              : "No studies in this deck"}
          </p>
        </div>
      </Frame>
    );
  }

  if (slide.kind === "summary") {
    return (
      <Frame>
        <div className="deckSlide deckSummary" aria-label="Executive summary">
          <p className="deckKicker">Executive summary</p>
          <div className="deckSummaryHead">
            <h3>What we heard</h3>
            <ul className="deckMetrics">
              <li>
                <strong>{slide.reelCount}</strong>
                <span>{slide.reelCount === 1 ? "Reel" : "Reels"}</span>
              </li>
              <li>
                <strong>{slide.studyCount}</strong>
                <span>{slide.studyCount === 1 ? "Study" : "Studies"}</span>
              </li>
              <li>
                <strong>{slide.quoteCount}</strong>
                <span>{slide.quoteCount === 1 ? "Quote" : "Quotes"}</span>
              </li>
            </ul>
          </div>
          <ol>
            {slide.insights.map((insight) => (
              <li key={insight.headline + insight.study}>
                <strong>{insight.headline}</strong>
                <span>{insight.study}</span>
              </li>
            ))}
          </ol>
          <Footer number={slide.number} />
        </div>
      </Frame>
    );
  }

  if (slide.kind === "section") {
    return (
      <Frame>
        <div
          className="deckSlide deckSection"
          aria-label={slide.study}
          style={{ ["--study-accent" as string]: slide.studyBg }}
        >
          <p className="deckKicker">
            Study {String(slide.sectionIndex).padStart(2, "0")} /{" "}
            {String(slide.sectionCount).padStart(2, "0")}
          </p>
          <h3>{slide.study}</h3>
          <p>
            {slide.reelCount} {slide.reelCount === 1 ? "reel" : "reels"} in this
            study
          </p>
          <Footer number={slide.number} dark />
        </div>
      </Frame>
    );
  }

  if (slide.kind === "insight") {
    const card = slide.card;
    return (
      <Frame>
        <div
          className={"deckSlide deckInsight" + (card.image ? " hasImage" : "")}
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
            <Headline text={card.headline} />
            {card.quote ? <blockquote>“{card.quote}”</blockquote> : null}
            {card.quote ? (
              <p className="deckSpeaker">
                {[card.speaker, card.study].filter(Boolean).join(" · ")}
              </p>
            ) : null}
            <Footer number={slide.number} />
          </div>
        </div>
      </Frame>
    );
  }

  if (slide.kind === "quotes") {
    return (
      <Frame>
        <div className="deckSlide deckQuotes" aria-label="Quote wall">
          <p className="deckKicker">Quote wall</p>
          <h3>In their words</h3>
          {slide.quotes.length ? (
            <div
              className="deckQuoteGrid"
              data-count={Math.min(slide.quotes.length, 8)}
            >
              {slide.quotes.map((card) => (
                <figure key={card.id} style={{ borderColor: card.studyBg }}>
                  <blockquote>“{card.quote}”</blockquote>
                  <figcaption>
                    {[card.speaker, card.study].filter(Boolean).join(" · ")}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <p className="deckEmptyQuotes">
              No participant quotes in this deck.
            </p>
          )}
          <Footer number={slide.number} />
        </div>
      </Frame>
    );
  }

  if (slide.kind === "next") {
    return (
      <Frame>
        <div
          className="deckSlide deckNext"
          aria-label="Implications and next steps"
        >
          <p className="deckKicker">Implications & next steps</p>
          <h3>Editable prompts for the room</h3>
          <ol>
            {NEXT_STEP_PROMPTS.map((item, index) => (
              <li key={index}>
                <b>{String(index + 1).padStart(2, "0")}</b>
                <em>{item.prompt}</em>
                <span>{item.meta}</span>
              </li>
            ))}
          </ol>
          <Footer number={slide.number} />
        </div>
      </Frame>
    );
  }

  return (
    <Frame>
      <div className="deckSlide deckAppendix" aria-label="Appendix sources">
        <p className="deckKicker">Appendix</p>
        <h3>Sources</h3>
        <p className="deckDate">
          {slide.reelCount} {slide.reelCount === 1 ? "reel" : "reels"} ·
          Exported {slide.date}
        </p>
        <table>
          <thead>
            <tr>
              <th>Study</th>
              <th>Reels</th>
            </tr>
          </thead>
          <tbody>
            {slide.studies.map((study) => (
              <tr key={study.name}>
                <td>{study.name}</td>
                <td>{study.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Footer number={slide.number} />
      </div>
    </Frame>
  );
}
