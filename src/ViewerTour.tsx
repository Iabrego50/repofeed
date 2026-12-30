import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  MessageCircle,
  Play,
} from "lucide-react";
import { Art } from "./Art";
import type { Snack } from "./data";
import "./viewer-tour.css";

export type TourResult = {
  topic: string;
  id: string;
  saved: string[];
  destination: string;
};
export function ViewerTour({
  items,
  initial,
  saved,
  finish,
}: {
  items: Snack[];
  initial: string;
  saved: string[];
  finish: (result?: TourResult) => void;
}) {
  const [step, go] = useState(0),
    [choice, choose] = useState(initial),
    [index, setIndex] = useState(0);
  const [bookmarks, pin] = useState(saved);
  const [destination, setDestination] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    touch = useRef(0),
    lastWheel = useRef(0);
  const topics = [...new Set(items.map((r) => r.topic))];
  const topic = topics.includes(choice) ? choice : "";
  const matches = items.filter((r) => !topic || r.topic === topic);
  const current = matches[index] ?? matches[0];
  const pos = matches.indexOf(current);
  const kept = current && bookmarks.includes(current.id);
  const practice = step === 1;
  function move(delta: number) {
    if (!practice || matches.length < 2) return;
    setIndex((pos + delta + matches.length) % matches.length);
  }
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    if (dialog.current) dialog.current.scrollTop = 0;
  }, [step]);
  const places = [
    ["", "Watch the reel", Clapperboard],
    ["detail", "Read the evidence", BookOpen],
    ["comments", "Open comments", MessageCircle],
  ] as const;
  return (
    <dialog
      className="viewerTour"
      aria-labelledby="tourHeading"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (step) go(step - 1);
        else finish();
      }}
      onKeyDown={(e) => {
        if (practice && ["ArrowUp", "ArrowDown"].includes(e.key)) {
          e.preventDefault();
          move(e.key === "ArrowUp" ? -1 : 1);
        }
      }}
    >
      <div className="tourGrid">
        <div
          className="tourArt"
          onTouchStart={(e) => (touch.current = e.touches[0].clientY)}
          onTouchEnd={(e) => {
            const d = touch.current - e.changedTouches[0].clientY;
            if (Math.abs(d) > 35) move(Math.sign(d));
          }}
          onWheel={(e) => {
            if (
              Math.abs(e.deltaY) > 10 &&
              Date.now() - lastWheel.current > 420
            ) {
              lastWheel.current = Date.now();
              move(Math.sign(e.deltaY));
            }
          }}
        >
          <div className="tourDeck">
            <div className="tourCard" key={current?.id}>
              {current ? (
                <Art item={current} />
              ) : (
                <img className="tourLogo" src="/mark.svg" alt="" />
              )}
              <div className="tourCover" />
              {current && (
                <div className="tourCaption" aria-live="polite">
                  <span>{current.topic}</span>
                  <strong>{current.title}</strong>
                </div>
              )}
              {practice && current && (
                <button
                  className="tourPin"
                  aria-label={
                    kept ? "Remove preview bookmark" : "Bookmark this reel"
                  }
                  aria-pressed={kept}
                  onClick={() =>
                    pin(
                      kept
                        ? bookmarks.filter((x) => x !== current.id)
                        : [...bookmarks, current.id],
                    )
                  }
                >
                  <Bookmark size={20} fill={kept ? "currentColor" : "none"} />
                </button>
              )}
              {!practice && (
                <span className="tourPlay">
                  {step === 0 ? (
                    <Play size={23} fill="currentColor" />
                  ) : destination === "comments" ? (
                    <MessageCircle />
                  ) : destination === "detail" ? (
                    <BookOpen />
                  ) : (
                    <Clapperboard />
                  )}
                </span>
              )}
            </div>
          </div>
          {practice && matches.length > 1 && (
            <div className="tryArrows">
              <button aria-label="Previous preview" onClick={() => move(-1)}>
                <ChevronUp />
              </button>
              <button aria-label="Next preview" onClick={() => move(1)}>
                <ChevronDown />
              </button>
            </div>
          )}
        </div>
        <div className="tourBody">
          <div className="tourTop">
            <div>
              <img src="/mark.svg" alt="" />
              Snap Snacks
            </div>
            <button onClick={() => finish()}>Skip tour</button>
          </div>
          <div className="tourText">
            <div className="tourProgress">
              <span>Step {step + 1} of 3</span>
              {[0, 1, 2].map((n) => (
                <i key={n} className={step >= n ? "filled" : ""} />
              ))}
            </div>
            <h2 id="tourHeading" tabIndex={-1} ref={heading}>
              {
                [
                  "Welcome to Snap Snacks",
                  "Swipe, pause, and save",
                  "Where would you like to start?",
                ][step]
              }
            </h2>
            {step === 0 ? (
              <>
                <p>
                  Catch up on research one insight at a time. Each reel shows the finding, then what someone said.{" "}
                  {items.length
                    ? "Choose a segment to start with."
                    : "Your feed will fill up as researchers publish findings."}
                </p>
                <div
                  className="tourChoices"
                  role="group"
                  aria-label="Starting segment"
                >
                  {["", ...topics].map((t) => (
                    <button
                      key={t}
                      aria-pressed={topic === t}
                      onClick={() => {
                        choose(t);
                        setIndex(0);
                      }}
                    >
                      {topic === t && <Check size={15} />}
                      {t || "All segments"}
                    </button>
                  ))}
                </div>
                <small>
                  Switch topics anytime from Topics in the top bar.
                </small>
              </>
            ) : practice ? (
              <>
                <p>
                  {matches.length > 1
                    ? "Swipe up on the preview or use the arrows to try another reel."
                    : "Swipe up in the feed to move between reels."}{" "}
                  Tap a reel to pause. Press and hold to keep it paused.
                </p>
                {current ? (
                  <>
                    <button
                      className="tourSave"
                      aria-pressed={kept}
                      onClick={() =>
                        pin(
                          kept
                            ? bookmarks.filter((x) => x !== current.id)
                            : [...bookmarks, current.id],
                        )
                      }
                    >
                      <Bookmark
                        size={18}
                        fill={kept ? "currentColor" : "none"}
                      />
                      {kept ? "Saved" : "Save"}
                      {kept && <Check size={16} />}
                    </button>
                    <small>
                      {pos + 1} of {matches.length} ·{" "}
                      {kept
                        ? "Finish the tour to keep this in Saved."
                        : "Bookmarks are kept on this device."}
                    </small>
                  </>
                ) : (
                  <small>
                    Use the bookmark on a reel to find it later in Saved.
                  </small>
                )}
              </>
            ) : (
              <>
                <p>
                  Read the evidence shows the finding, the quote, and the study.
                  Comment to react, ask a question, or suggest a next step. Save
                  keeps a reel. Heard this before is a separate reaction.
                </p>
                {current && (
                  <div className="tourPlaces">
                    {places.map(([value, label, Icon]) => (
                      <button
                        key={value}
                        aria-pressed={destination === value}
                        onClick={() => setDestination(value)}
                      >
                        <Icon size={18} />
                        {label}
                        {destination === value && <Check size={18} />}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
          <div className="tourBottom">
            {step > 0 && (
              <button className="tourBack" onClick={() => go(step - 1)}>
                <ArrowLeft size={16} />
                Back
              </button>
            )}
            <button
              className="primary"
              onClick={() => {
                if (step < 2) go(step + 1);
                else
                  finish({
                    topic,
                    id: current?.id ?? "",
                    saved: bookmarks,
                    destination: current ? destination : "",
                  });
              }}
            >
              {step === 0
                ? "Get started"
                : step === 1
                  ? "Continue"
                  : !current
                    ? "Open feed"
                    : destination === "detail"
                      ? "Read the evidence"
                      : destination === "comments"
                        ? "Open comments"
                        : "Start watching"}
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
