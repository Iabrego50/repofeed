import type { ReactNode } from "react";
import type { DeckSlide, EvidenceTile } from "./lib/deck-slides";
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

function Evidence({
  tiles,
  filler,
}: {
  tiles: EvidenceTile[];
  filler?: { bg: string; fg: string; label: string };
}) {
  if (!tiles.length) return null;
  const shown = tiles.slice(0, 6);
  const showFill = Boolean(filler) && shown.length === 5;
  return (
    <ul
      className="deckEvidence"
      data-count={shown.length}
      data-fill={showFill ? "study" : undefined}
    >
      {shown.map((tile) => (
        <li key={tile.key} data-key={tile.key}>
          <i aria-hidden="true" />
          <strong>{tile.value}</strong>
          <span>{tile.label}</span>
        </li>
      ))}
      {showFill && filler ? (
        <li
          className="deckEvidenceFill"
          style={{ background: filler.bg, color: filler.fg }}
        >
          <small>Study</small>
          <b>{filler.label}</b>
        </li>
      ) : null}
    </ul>
  );
}

function Speaker({ speaker, study }: { speaker: string; study: string }) {
  if (!speaker) return null;
  return (
    <p className="deckWho">
      <i aria-hidden="true" />
      <span>
        <small>Who said it</small>
        <b>{speaker}</b>
        <em>{study}</em>
      </span>
    </p>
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
          {slide.insights.length === 1 ? (
            <div className="deckSummarySolo">
              <aside>
                <span className="deckQuoteMark">“</span>
                {slide.insights[0].quote ? (
                  <blockquote>{slide.insights[0].quote}</blockquote>
                ) : null}
                <Speaker
                  speaker={slide.insights[0].speaker}
                  study=""
                />
              </aside>
              <div>
                <b>01</b>
                <span
                  className="deckChip"
                  style={{
                    background: slide.insights[0].studyBg,
                    color: slide.insights[0].studyFg,
                  }}
                >
                  {slide.insights[0].study}
                </span>
                <strong>{slide.insights[0].headline}</strong>
                {slide.insights[0].evidence.length ? (
                  <Evidence
                    tiles={slide.insights[0].evidence}
                    filler={{
                      bg: slide.insights[0].studyBg,
                      fg: slide.insights[0].studyFg,
                      label: slide.insights[0].study,
                    }}
                  />
                ) : (
                  <div className="deckSoloSpeaker">
                    <Speaker speaker={slide.insights[0].speaker} study="" />
                  </div>
                )}
                <span
                  className="deckStudyBand"
                  style={{
                    background: slide.insights[0].studyBg,
                    color: slide.insights[0].studyFg,
                  }}
                >
                  {slide.insights[0].study}
                </span>
              </div>
            </div>
          ) : (
            <div
              className="deckInsightCards"
              data-count={Math.min(slide.insights.length, 5)}
            >
              {slide.insights.map((insight, index) => (
                <article
                  key={insight.headline + insight.study}
                  style={{ borderTopColor: insight.studyBg }}
                >
                  <b>{String(index + 1).padStart(2, "0")}</b>
                  <i className="deckInsightIcon" aria-hidden="true">
                    “
                  </i>
                  <strong>{insight.headline}</strong>
                  {insight.quote ? (
                    <em>{"“" + insight.quote + "”"}</em>
                  ) : null}
                  {insight.speaker ? <small>{insight.speaker}</small> : null}
                  <span
                    className="deckChip"
                    style={{ background: insight.studyBg, color: insight.studyFg }}
                  >
                    {slide.insights.length <= 3 && insight.speaker ? (
                      <>
                        <b>{insight.speaker}</b>
                        <span>{insight.study}</span>
                      </>
                    ) : (
                      insight.study
                    )}
                  </span>
                </article>
              ))}
            </div>
          )}
          <Footer number={slide.number} />
        </div>
      </Frame>
    );
  }

  if (slide.kind === "glance") {
    const max = Math.max(
      1,
      ...(slide.chart?.series.flatMap((series) => series.values) ?? [1]),
    );
    return (
      <Frame>
        <div className="deckSlide deckGlance" aria-label="At a glance">
          <p className="deckKicker">At a glance</p>
          <h3>The readout in numbers</h3>
          <div className="deckGlanceBody">
            <div className="deckGlanceStats">
              <ul className="deckTiles">
                {slide.tiles
                  .filter((tile) =>
                    ["reels", "studies", "quotes", "speakers"].includes(tile.key),
                  )
                  .map((tile, index) => (
                    <li key={tile.key} className={index % 2 === 0 ? "isDark" : ""}>
                      <strong>{tile.value}</strong>
                      <span>{tile.label}</span>
                    </li>
                  ))}
              </ul>
              {slide.tiles.some(
                (tile) =>
                  !["reels", "studies", "quotes", "speakers"].includes(tile.key),
              ) ? (
                <ul className="deckEngage">
                  {slide.tiles
                    .filter(
                      (tile) =>
                        !["reels", "studies", "quotes", "speakers"].includes(
                          tile.key,
                        ),
                    )
                    .map((tile) => (
                      <li key={tile.key}>
                        <strong>{tile.value}</strong>
                        <span>{tile.label}</span>
                      </li>
                    ))}
                </ul>
              ) : null}
            </div>
            {slide.chart ? (
              <div className="deckChart">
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
                                style={{
                                  height:
                                    series.values[index] > 0
                                      ? Math.max(
                                          8,
                                          (series.values[index] / max) * 100,
                                        ) + "%"
                                      : "0%",
                                }}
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
                {slide.chart.series.length > 1 ? (
                  <ul className="deckLegend">
                    {slide.chart.series.map((series) => (
                      <li key={series.name}>{series.name}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </div>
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
          style={{ background: slide.studyBg, color: slide.studyFg }}
        >
          <img className="deckPhotoFill" src={slide.photo.src} alt="" />
          <div
            className="deckPhotoScrim deckPhotoScrimStudy"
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
            {slide.headlines.map((headline, index) => (
              <li key={headline}>
                {headline}
                {slide.quotes[index] ? <em>“{slide.quotes[index]}”</em> : null}
              </li>
            ))}
          </ol>
          <Footer number={slide.number} dark />
        </div>
      </Frame>
    );
  }

  if (slide.kind === "insight") {
    const card = slide.card;
    const quote = card.quote.trim();
    return (
      <Frame>
        <div
          className={"deckSlide deckInsight deckLayout" + slide.layout}
          aria-label={card.headline}
        >
          {slide.layout === 0 ? (
            <>
              <aside>
                <img className="deckPhotoFill" src={slide.photo.src} alt="" />
                <div className="deckPhotoScrim" aria-hidden="true" />
                <span className="deckQuoteMark">“</span>
                {quote ? <blockquote>“{quote}”</blockquote> : null}
                <Speaker speaker={card.speaker} study={card.study} />
              </aside>
              <div className="deckSlideCopy">
                <span
                  className="deckChip"
                  style={{ background: card.studyBg, color: card.studyFg }}
                >
                  {card.study}
                </span>
                <p className="deckKicker">
                  Insight {String(slide.insightIndex).padStart(2, "0")}
                </p>
                <Headline text={card.headline} />
                {quote && !slide.evidence.length ? (
                  <blockquote className="deckFillQuote">“{quote}”</blockquote>
                ) : null}
                {slide.evidence.length ? null : (
                  <span
                    className="deckStudyBand"
                    style={{ background: card.studyBg, color: card.studyFg }}
                  >
                    {card.study}
                  </span>
                )}
                <Evidence
                  tiles={slide.evidence}
                  filler={{
                    bg: card.studyBg,
                    fg: card.studyFg,
                    label: card.study,
                  }}
                />
              </div>
            </>
          ) : null}
          {slide.layout === 1 ? (
            <div className="deckSlideCopy">
              <span
                className="deckChip"
                style={{ background: card.studyBg, color: card.studyFg }}
              >
                {card.study}
              </span>
              <Headline text={card.headline} />
              <div
                className={
                  "deckLayout1Body" +
                  (slide.evidence.length ? "" : " isSolo")
                }
              >
                <img
                  className="deckPhotoPanel"
                  src={slide.photo.src}
                  alt=""
                />
                {quote ? (
                  <blockquote>
                    <span className="deckQuoteMark">“</span>
                    “{quote}”
                    <Speaker speaker={card.speaker} study="" />
                  </blockquote>
                ) : (
                  <Speaker speaker={card.speaker} study={card.study} />
                )}
                {slide.evidence.length ? (
                  <div className="deckLayout1Side">
                    <Evidence tiles={slide.evidence} />
                    {slide.evidence.length === 1 ? (
                      <div
                        className="deckStudyPanel"
                        style={{
                          background: card.studyBg,
                          color: card.studyFg,
                        }}
                      >
                        <strong>{card.study}</strong>
                        {card.speaker ? <span>{card.speaker}</span> : null}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
          {slide.layout === 2 ? (
            <>
              <aside style={{ background: card.studyBg, color: card.studyFg }}>
                <img className="deckPhotoFill" src={slide.photo.src} alt="" />
                <div
                  className="deckPhotoScrim deckPhotoScrimStudy"
                  style={{ background: card.studyBg }}
                  aria-hidden="true"
                />
                <strong>{String(slide.insightIndex).padStart(2, "0")}</strong>
                <p>{card.study}</p>
                <span className="deckQuoteMark">“</span>
                {quote ? <blockquote>“{quote}”</blockquote> : null}
                <Speaker speaker={card.speaker} study="" />
              </aside>
              <div className="deckSlideCopy">
                <Headline text={card.headline} />
                {!slide.evidence.length ? (
                  <blockquote className="deckFillQuote deckQuietQuote">
                    {quote ? "“" + quote + "”" : card.insight}
                    <span>{card.study}</span>
                  </blockquote>
                ) : null}
                <Evidence
                  tiles={slide.evidence}
                  filler={{
                    bg: card.studyBg,
                    fg: card.studyFg,
                    label: card.study,
                  }}
                />
              </div>
            </>
          ) : null}
          <Footer number={slide.number} />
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
                <Speaker
                  speaker={slide.quotes[0].speaker}
                  study=""
                />
              </aside>
              <blockquote>
                <span>{slide.quotes[0].quote}</span>
                <i
                  className="deckChip"
                  style={{
                    background: slide.quotes[0].studyBg,
                    color: slide.quotes[0].studyFg,
                  }}
                >
                  {slide.quotes[0].study}
                </i>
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
                    {card.quote}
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
          <Footer number={slide.number} />
        </div>
      </Frame>
    );
  }

  if (slide.kind === "themes") {
    return (
      <Frame>
        <div className="deckSlide deckThemes" aria-label="Voice of the customer">
          <p className="deckKicker">Voice of the customer</p>
          <h3>Grouped by study</h3>
          <div
            className="deckThemeGrid"
            data-count={Math.min(slide.groups.length, 6)}
          >
            {slide.groups.map((group) => (
              <article key={group.study}>
                <div
                  className="deckThemeHead"
                  style={{ background: group.studyBg, color: group.studyFg }}
                >
                  {group.study}
                </div>
                <ul>
                  {group.headlines.map((headline, index) => (
                    <li key={headline}>
                      {headline}
                      {group.quotes[index] ? (
                        <em>“{group.quotes[index]}”</em>
                      ) : null}
                      {group.headlines.length === 1 && group.speakers[index] ? (
                        <small>{group.speakers[index]}</small>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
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
          <Footer number={slide.number} />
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
        <Footer number={slide.number} />
      </div>
    </Frame>
  );
}
