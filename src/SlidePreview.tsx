import type { ReactNode } from "react";
import type { DeckSlide, InsightSlide } from "./lib/deck-slides";
import {
  balanceHeadline,
  headlinePointSize,
  highlightRuns,
  NEXT_STEP_PROMPTS,
  quotePointSize,
} from "./lib/deck-slides";

function Frame({ children }: { children: ReactNode }) {
  return <div className="deckSlideFrame">{children}</div>;
}

function Footer({
  number,
  title,
  dark,
}: {
  number: number;
  title: string;
  dark?: boolean;
}) {
  return (
    <div className={"deckFooter" + (dark ? " isDark" : "")}>
      <span className="deckBrand">
        <i aria-hidden="true" />
        Snap Snacks
      </span>
      <span className="deckFooterTitle">{title}</span>
      <span>{number}</span>
    </div>
  );
}

function Headline({
  text,
  widthIn,
  fontPt,
}: {
  text: string;
  widthIn: number;
  fontPt: number;
}) {
  const hit = highlightRuns(text);
  const lines = balanceHeadline(text, widthIn, fontPt);
  return (
    <h3 style={{ fontSize: fontPt }}>
      {lines.map((line, index) => {
        const words = line.split(" ");
        const at = words.findIndex(
          (word) =>
            word.replace(/[^\p{L}\p{N}’']/gu, "") ===
            hit.highlight.replace(/[^\p{L}\p{N}’']/gu, ""),
        );
        return (
          <span key={line + index}>
            {at < 0 ? (
              line
            ) : (
              <>
                {at ? words.slice(0, at).join(" ") + " " : ""}
                <em>{words[at]}</em>
                {at < words.length - 1 ? " " + words.slice(at + 1).join(" ") : ""}
              </>
            )}
            {index < lines.length - 1 ? <br /> : null}
          </span>
        );
      })}
    </h3>
  );
}

function EvidenceStrip({ tiles }: { tiles: InsightSlide["evidence"] }) {
  if (!tiles.length) return null;
  return (
    <ul className="deckStrip" data-count={tiles.length}>
      {tiles.map((tile) => (
        <li key={tile.key}>
          <i aria-hidden="true" />
          <strong>{tile.value}</strong>
          <span>{tile.label}</span>
        </li>
      ))}
    </ul>
  );
}

function ReactionBar({ parts }: { parts: InsightSlide["reactions"] }) {
  if (!parts.length) return null;
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  return (
    <div className="deckReactions">
      <div className="deckReactionTrack">
        {parts.map((part) => (
          <i
            key={part.key}
            data-key={part.key}
            style={{ width: (part.value / total) * 100 + "%" }}
          />
        ))}
      </div>
      <p>
        {parts.map((part) => part.label + " " + part.value).join("   ")}
      </p>
    </div>
  );
}

function QuotePanel({
  quote,
  speaker,
  study,
}: {
  quote: string;
  speaker: string;
  study: string;
}) {
  return (
    <div className="deckQuotePanel">
      <span className="deckQuoteMark" aria-hidden="true">
        “
      </span>
      {quote ? (
        <blockquote style={{ fontSize: quotePointSize(quote) }}>
          {quote}”
        </blockquote>
      ) : null}
      {speaker ? (
        <p className="deckWho">
          <i aria-hidden="true" />
          <span>
            <b>{speaker}</b>
            <em>{study}</em>
          </span>
        </p>
      ) : null}
    </div>
  );
}

/** 16:9 HTML stand-in for the PowerPoint slide the export writes. */
export function SlidePreview({ slide }: { slide: DeckSlide }) {
  if (slide.kind === "title") {
    return (
      <Frame>
        <div className="deckSlide deckTitle" aria-label={slide.title}>
          <img className="deckPhotoFill" src={slide.photo.src} alt="" />
          <div className="deckPhotoScrim" aria-hidden="true" />
          <div className="deckMotif" aria-hidden="true">
            <span className="deckDots" />
          </div>
          <p className="deckKicker">Snap Snacks</p>
          <h3>{slide.title}</h3>
          <p className="deckSubtitle">{slide.subtitle}</p>
          <p className="deckDate">{slide.date}</p>
          <ul className="deckStudyChips">
            {(slide.studies.length
              ? slide.studies
              : [{ name: "No studies in this deck", bg: "#3D5CCF", fg: "#fff" }]
            ).map((study) => (
              <li
                key={study.name}
                style={{ background: study.bg, color: study.fg }}
              >
                {study.name}
              </li>
            ))}
          </ul>
        </div>
      </Frame>
    );
  }

  if (slide.kind === "summary") {
    return (
      <Frame>
        <div className="deckSlide deckSummary" aria-label="Executive summary">
          <p className="deckKicker">Executive summary</p>
          <h3>What we heard</h3>
          {slide.orderedBySignal ? (
            <p className="deckDate">Ordered by heard this before plus agree</p>
          ) : null}
          {slide.insights.length === 1 ? (
            <div className="deckSummarySolo">
              <QuotePanel
                quote={slide.insights[0].quote}
                speaker={slide.insights[0].speaker}
                study={slide.insights[0].study}
              />
              <div>
                <span
                  className="deckChip"
                  style={{
                    background: slide.insights[0].studyBg,
                    color: slide.insights[0].studyFg,
                  }}
                >
                  {slide.insights[0].study}
                </span>
                <Headline
                  text={slide.insights[0].headline}
                  widthIn={7.2}
                  fontPt={headlinePointSize(slide.insights[0].headline)}
                />
                {slide.insights[0].soWhat ? (
                  <p className="deckSoWhat">{slide.insights[0].soWhat}</p>
                ) : null}
              </div>
            </div>
          ) : (
            <div
              className="deckInsightCards"
              data-count={Math.min(slide.insights.length, 3)}
            >
              {slide.insights.map((insight, index) => (
                <article
                  key={insight.id}
                  style={{ borderTopColor: insight.studyBg }}
                >
                  <b>{String(index + 1).padStart(2, "0")}</b>
                  <span
                    className="deckChip"
                    style={{ background: insight.studyBg, color: insight.studyFg }}
                  >
                    {insight.study}
                  </span>
                  <Headline
                    text={insight.headline}
                    widthIn={slide.insights.length === 2 ? 5.4 : 3.5}
                    fontPt={
                      insight.headline.length > 96
                        ? 22
                        : insight.headline.length > 64
                          ? 26
                          : 30
                    }
                  />
                  {insight.soWhat ? <p>{insight.soWhat}</p> : null}
                </article>
              ))}
            </div>
          )}
          <Footer number={slide.number} title={slide.deckTitle} />
        </div>
      </Frame>
    );
  }

  if (slide.kind === "glance") {
    const max = Math.max(
      1,
      ...(slide.chart?.series.flatMap((series) => series.values) ?? [1]),
    );
    const horizontal = Boolean(
      slide.chart?.labels.some((label) => label.length > 8),
    );
    const dense =
      (slide.chart?.labels.length ?? 0) > 5 &&
      Boolean(slide.chart?.labels.some((label) => /^\d{2}\s/.test(label)));
    const primaryKeys = ["reels", "studies", "quotes", "speakers"];
    return (
      <Frame>
        <div className="deckSlide deckGlance" aria-label="At a glance">
          <p className="deckKicker">At a glance</p>
          <h3>The readout in numbers</h3>
          <div className="deckGlanceBody">
            <div className="deckGlanceStats">
              {dense ? (
                <ul className="deckTiles isDense">
                  {slide.tiles.map((tile) => (
                    <li key={tile.key}>
                      <strong>{tile.value}</strong>
                      <span>{tile.label}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <>
                  <ul className="deckTiles">
                    {slide.tiles
                      .filter((tile) => primaryKeys.includes(tile.key))
                      .map((tile) => (
                        <li key={tile.key}>
                          <strong>{tile.value}</strong>
                          <span>{tile.label}</span>
                        </li>
                      ))}
                  </ul>
                  {slide.tiles.some((tile) => !primaryKeys.includes(tile.key)) ? (
                    <ul className="deckEngage">
                      {slide.tiles
                        .filter((tile) => !primaryKeys.includes(tile.key))
                        .map((tile) => (
                          <li key={tile.key}>
                            <strong>{tile.value}</strong>
                            <span>{tile.label}</span>
                          </li>
                        ))}
                    </ul>
                  ) : null}
                </>
              )}
            </div>
            {slide.chart ? (
              <div className={"deckChart" + (horizontal ? " isHorizontal" : "")}>
                <p>{slide.chart.title}</p>
                <div className="deckBars">
                  {slide.chart.labels.map((label, index) => (
                    <div key={label + index} className="deckBarGroup">
                      <div className="deckBarCols">
                        {slide.chart!.series.map((series, s) => (
                          <span key={series.name} className="deckBarCol">
                            <span className="deckBarTrack">
                              <b>
                                {series.values[index] > 0
                                  ? series.values[index]
                                  : ""}
                              </b>
                              <i
                                data-series={s}
                                style={
                                  horizontal
                                    ? {
                                        width:
                                          series.values[index] > 0
                                            ? Math.max(
                                                8,
                                                (series.values[index] / max) *
                                                  100,
                                              ) + "%"
                                            : "0%",
                                      }
                                    : {
                                        height:
                                          series.values[index] > 0
                                            ? Math.max(
                                                8,
                                                (series.values[index] / max) *
                                                  100,
                                              ) + "%"
                                            : "0%",
                                      }
                                }
                                title={series.name + " " + series.values[index]}
                              />
                            </span>
                          </span>
                        ))}
                      </div>
                      <span>{label}</span>
                    </div>
                  ))}
                </div>
                <ul className="deckLegend">
                  {slide.chart.series.map((series) => (
                    <li key={series.name}>{series.name}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          <Footer number={slide.number} title={slide.deckTitle} />
        </div>
      </Frame>
    );
  }

  if (slide.kind === "signal") {
    const max = Math.max(1, ...slide.rows.map((row) => row.score));
    return (
      <Frame>
        <div className="deckSlide deckSignal" aria-label="Signal strength">
          <p className="deckKicker">Signal strength</p>
          <h3>Where the response is strongest</h3>
          <p className="deckDate">
            Ranked by {slide.heardLabel.toLowerCase()} plus agree. Counts come
            only from this deck.
          </p>
          <ol className="deckSignalRows">
            {slide.rows.map((row) => (
              <li key={row.insightIndex}>
                <span>
                  {String(row.rank).padStart(2, "0")} {row.headline}
                </span>
                <div className="deckSignalTrack">
                  <i
                    style={{ width: (row.heard / max) * 100 + "%" }}
                    title={slide.heardLabel + " " + row.heard}
                  />
                  <em
                    style={{ width: (row.agree / max) * 100 + "%" }}
                    title={"Agree " + row.agree}
                  />
                </div>
                <small>
                  {row.heard} · {row.agree}
                </small>
              </li>
            ))}
          </ol>
          <ul className="deckLegend">
            <li>{slide.heardLabel}</li>
            <li>Agree</li>
          </ul>
          <Footer number={slide.number} title={slide.deckTitle} />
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
          style={{ background: slide.studyBg, color: slide.studyFg }}
        >
          <img className="deckPhotoFill" src={slide.photo.src} alt="" />
          <div className="deckPhotoScrim" aria-hidden="true" />
          <i
            className="deckSectionRail"
            style={{ background: slide.studyBg }}
            aria-hidden="true"
          />
          <p className="deckKicker">
            Study {String(slide.sectionIndex).padStart(2, "0")} /{" "}
            {String(slide.sectionCount).padStart(2, "0")}
          </p>
          <strong className="deckSectionCount">
            {String(slide.sectionIndex).padStart(2, "0")}
          </strong>
          <h3>{slide.study}</h3>
          <p>{slide.reelCount} reels</p>
          <ol className="deckSectionHeads">
            {slide.headlines.map((headline) => (
              <li key={headline}>{headline}</li>
            ))}
          </ol>
          <Footer number={slide.number} title={slide.deckTitle} dark />
        </div>
      </Frame>
    );
  }

  if (slide.kind === "insight") {
    const card = slide.card;
    const quote = card.quote.trim();
    const photoSide = slide.layout === 1 ? " isRight" : "";
    return (
      <Frame>
        <div
          className={
            "deckSlide deckInsight deckLayout" + slide.layout + photoSide
          }
          aria-label={card.headline}
        >
          {slide.layout === 2 ? (
            <>
              <img className="deckPhotoFill" src={slide.photo.src} alt="" />
              <div className="deckPhotoScrim" aria-hidden="true" />
              <article className="deckNavyCard">
                <p className="deckKicker">
                  Insight {String(slide.insightIndex).padStart(2, "0")}
                </p>
                <span className="deckStudyName">{card.study}</span>
                <Headline
                  text={card.headline}
                  widthIn={7.9}
                  fontPt={headlinePointSize(card.headline)}
                />
                {quote ? (
                  <blockquote style={{ fontSize: quotePointSize(quote) }}>
                    <span className="deckQuoteMark">“</span>
                    {quote}”
                  </blockquote>
                ) : null}
                {card.speaker ? (
                  <p className="deckWho">
                    <i aria-hidden="true" />
                    <span>
                      <b>{card.speaker}</b>
                      <em>{card.study}</em>
                    </span>
                  </p>
                ) : null}
                <EvidenceStrip tiles={slide.evidence} />
                <ReactionBar parts={slide.reactions} />
              </article>
            </>
          ) : (
            <>
              <aside>
                <img className="deckPhotoFill" src={slide.photo.src} alt="" />
                <div className="deckPhotoScrim" aria-hidden="true" />
                <QuotePanel
                  quote={quote}
                  speaker={card.speaker}
                  study={card.study}
                />
              </aside>
              <div className="deckSlideCopy">
                <p className="deckKicker">
                  Insight {String(slide.insightIndex).padStart(2, "0")}
                </p>
                <span
                  className="deckChip"
                  style={{ background: card.studyBg, color: card.studyFg }}
                >
                  {card.study}
                </span>
                <Headline
                  text={card.headline}
                  widthIn={6.6}
                  fontPt={headlinePointSize(card.headline)}
                />
                {!slide.evidence.length &&
                !slide.reactions.length &&
                card.insight.trim() &&
                card.insight.trim() !== card.headline.trim() ? (
                  <p className="deckInsightBody">{card.insight.trim()}</p>
                ) : null}
                <EvidenceStrip tiles={slide.evidence} />
                <ReactionBar parts={slide.reactions} />
              </div>
            </>
          )}
          <Footer
            number={slide.number}
            title={slide.deckTitle}
            dark={slide.layout === 2}
          />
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
          {slide.quotes.length === 1 ? (
            <div className="deckQuoteSolo">
              <aside>
                <span className="deckQuoteMark">“</span>
                <strong>{slide.quotes[0].study}</strong>
              </aside>
              <blockquote>
                <span>{slide.quotes[0].quote.replace(/[”"]\s*$/, "")}”</span>
              </blockquote>
            </div>
          ) : slide.quotes.length ? (
            <div
              className="deckQuoteMasonry"
              data-count={Math.min(slide.quotes.length, 8)}
            >
              {slide.quotes.map((card) => (
                <figure key={card.id} style={{ borderColor: card.studyBg }}>
                  <blockquote>
                    <span className="deckQuoteMark">“</span>
                    {card.quote.replace(/[”"]\s*$/, "")}”
                  </blockquote>
                  <figcaption
                    style={{ background: card.studyBg, color: card.studyFg }}
                  >
                    <strong>{card.speaker}</strong>
                    <span>{card.study}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <p className="deckEmptyQuotes">
              No participant quotes in this deck.
            </p>
          )}
          <Footer number={slide.number} title={slide.deckTitle} />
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
          <h3>Fill these in with the room</h3>
          <p className="deckDate">
            These rows stay blank until the readout. Type the recommendation,
            owner, and due date.
          </p>
          <table>
            <thead>
              <tr>
                <th />
                <th>Next step</th>
                <th>Owner</th>
                <th>Due</th>
              </tr>
            </thead>
            <tbody>
              {NEXT_STEP_PROMPTS.map((item, index) => (
                <tr key={index}>
                  <td>{String(index + 1).padStart(2, "0")}</td>
                  <td>{item.step}</td>
                  <td>{item.owner}</td>
                  <td>{item.due}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Footer number={slide.number} title={slide.deckTitle} />
        </div>
      </Frame>
    );
  }

  if (slide.kind === "close") {
    return (
      <Frame>
        <div className="deckSlide deckClose" aria-label="Thank you">
          <div className="deckCloseCopy">
            <p className="deckKicker">Snap Snacks</p>
            <h3>Thank you</h3>
            <p className="deckSubtitle">Questions</p>
            <p className="deckDate">{slide.deckTitle}</p>
            <ul className="deckStudyChips">
              {slide.studies.map((study) => (
                <li
                  key={study.name}
                  style={{ background: study.bg, color: study.fg }}
                >
                  {study.name}
                </li>
              ))}
            </ul>
          </div>
          <div className="deckClosePhoto">
            <img className="deckPhotoFill" src={slide.photo.src} alt="" />
            <div className="deckPhotoScrim" aria-hidden="true" />
          </div>
          <Footer number={slide.number} title={slide.deckTitle} dark />
        </div>
      </Frame>
    );
  }

  return (
    <Frame>
      <div className="deckSlide deckAppendix" aria-label="Appendix sources">
        <p className="deckKicker">Appendix</p>
        <h3>Sources and method</h3>
        <p className="deckDate">
          {slide.reelCount} {slide.reelCount === 1 ? "reel" : "reels"} · Exported{" "}
          {slide.date}
        </p>
        <div className="deckAppendixBody">
          <ol className="deckSourceList">
            {slide.sources.map((source, index) => (
              <li key={source.headline + index}>
                <i style={{ background: source.studyBg }} />
                <b>{String(index + 1).padStart(2, "0")}</b>
                <span>
                  <strong>{source.headline}</strong>
                  {slide.sources.length <= 3 && source.quote ? (
                    <q>{source.quote}</q>
                  ) : null}
                  <em>{source.study}</em>
                </span>
              </li>
            ))}
          </ol>
          <aside>
            <p className="deckKicker">Studies</p>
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
            <p className="deckKicker">Method</p>
            <p>Headlines and quotes come from the selected reels.</p>
            <p>
              Engagement counts are the figures this account can read. A count
              of zero is left off the slides.
            </p>
          </aside>
        </div>
        <Footer number={slide.number} title={slide.deckTitle} />
      </div>
    </Frame>
  );
}
