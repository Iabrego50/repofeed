import { useMemo, useState } from "react";
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Pause,
} from "lucide-react";
import { Brand } from "./Brand";
import type { Snack } from "./data";
import { saveMemberProfile, type Member } from "./lib/member";

const steps = ["Welcome", "Name", "Topics", "How to", "Ready"] as const;

export default function Onboarding({
  items,
  member,
  onDone,
}: {
  items: Snack[];
  member: Member;
  onDone: (member: Member) => void;
}) {
  const topics = useMemo(
    () => [...new Set(items.map((item) => item.topic))],
    [items],
  );
  const [step, setStep] = useState(0);
  const [name, setName] = useState(member.display_name || "");
  const [picked, setPicked] = useState<string[]>(member.topics);
  const [tried, setTried] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [saved, setSaved] = useState(false);
  const [insight, setInsight] = useState(false);
  const [comment, setComment] = useState("Note");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sample = items[0];

  function mark(id: string) {
    setTried((current) => (current.includes(id) ? current : [...current, id]));
  }

  async function finish(skip = false) {
    setBusy(true);
    setError("");
    try {
      const display = name.trim() || member.display_name || "Team member";
      const onboarded_at = new Date().toISOString();
      const nextTopics = skip ? member.topics : picked;
      await saveMemberProfile(member.id, {
        display_name: display,
        topics: nextTopics,
        onboarded_at,
      });
      onDone({
        ...member,
        display_name: display,
        topics: nextTopics,
        onboarded_at,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your tour.");
      setBusy(false);
    }
  }

  return (
    <div className="onboard">
      <header>
        <Brand />
        <button className="skipTour" onClick={() => finish(true)} disabled={busy}>
          Skip tour
        </button>
      </header>
      <main>
        <p className="onboardStep">
          Step {step + 1} of {steps.length}
        </p>
        {step === 0 && (
          <>
            <h1>Bite-size research for executives</h1>
            <p>
              Snap Snacks turns studies into short reels you can scan between
              meetings. Each snack is one finding, with the quote or detail
              behind it.
            </p>
          </>
        )}
        {step === 1 && (
          <>
            <h1>Confirm your name</h1>
            <p>This is how you appear on notes, questions, and actions.</p>
            <label>
              Display name
              <input
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
              />
            </label>
          </>
        )}
        {step === 2 && (
          <>
            <h1>Pick the topics you care about</h1>
            <p>
              We will put matching reels first in your feed. You can still browse
              every segment.
            </p>
            <div className="topicPick">
              {topics.map((topic) => (
                <button
                  key={topic}
                  aria-pressed={picked.includes(topic)}
                  onClick={() =>
                    setPicked((current) =>
                      current.includes(topic)
                        ? current.filter((item) => item !== topic)
                        : [...current, topic],
                    )
                  }
                >
                  {topic}
                </button>
              ))}
              {!topics.length && <p>Topics appear here once reels are published.</p>}
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <h1>A quick how-to</h1>
            <p>Try each control once. This is the same feed you will use next.</p>
            <div className={"howto" + (paused ? " paused" : "")}>
              <div className="howtoReel">
                <small>{sample?.topic || "Checkout"}</small>
                <strong>{sample?.title || "A sample finding"}</strong>
                <span>{paused ? "Paused" : "Playing"}</span>
              </div>
              <div className="howtoActions">
                <button
                  onClick={() => mark("move")}
                  aria-pressed={tried.includes("move")}
                >
                  <ChevronUp size={16} />
                  Swipe or arrows
                  <ChevronDown size={16} />
                </button>
                <button
                  onClick={() => {
                    setPaused((value) => !value);
                    mark("pause");
                  }}
                  aria-pressed={tried.includes("pause")}
                >
                  <Pause size={16} />
                  Tap to pause
                </button>
                <button
                  onClick={() => {
                    setSaved((value) => !value);
                    mark("save");
                  }}
                  aria-pressed={tried.includes("save")}
                >
                  <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
                  {saved ? "Saved" : "Save"}
                </button>
                <button
                  onClick={() => {
                    setInsight(true);
                    mark("insight");
                  }}
                  aria-pressed={tried.includes("insight")}
                >
                  View insight
                </button>
                <div className="howtoKinds">
                  {["Note", "Question", "Action"].map((kind) => (
                    <button
                      key={kind}
                      aria-pressed={comment === kind && tried.includes("comment")}
                      onClick={() => {
                        setComment(kind);
                        mark("comment");
                      }}
                    >
                      {kind}
                    </button>
                  ))}
                </div>
                <p className="howtoHint">
                  <MessageCircle size={15} />
                  Comments use Note, Question, or Action.
                </p>
                {insight && (
                  <p className="evidence">
                    {sample?.detail ||
                      "The supporting quote or detail sits behind View insight."}
                  </p>
                )}
              </div>
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <h1>You are ready</h1>
            <p>
              Your feed is next. Replay this tour any time from your profile
              menu.
            </p>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </main>
      <footer>
        <button disabled={!step || busy} onClick={() => setStep(step - 1)}>
          Back
        </button>
        {step < steps.length - 1 ? (
          <button
            className="primary"
            disabled={busy || (step === 1 && !name.trim())}
            onClick={() => setStep(step + 1)}
          >
            Continue
          </button>
        ) : (
          <button className="primary" disabled={busy} onClick={() => finish()}>
            Open the feed
          </button>
        )}
      </footer>
    </div>
  );
}
