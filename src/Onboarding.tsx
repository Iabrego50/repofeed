import { useState } from "react";
import { Brand } from "./Brand";
import { saveMember, type Member } from "./lib/member";

const steps = ["welcome", "name", "topics", "howto", "done"] as const;

export default function Onboarding({
  member,
  topics,
  onDone,
}: {
  member: Member;
  topics: string[];
  onDone: (next: Member) => void;
}) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(member.display_name || "");
  const [picked, setPicked] = useState<string[]>(member.topics);
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const [demo, setDemo] = useState(
    "Swipe or use the arrows to move between reels.",
  );

  async function finish(skipped = false) {
    wait(true);
    fail("");
    try {
      const next: Member = {
        ...member,
        display_name: name.trim() || member.display_name,
        topics: skipped ? member.topics : picked,
        onboarded_at: new Date().toISOString(),
      };
      await saveMember(member.id, {
        display_name: next.display_name || undefined,
        topics: next.topics,
        onboarded_at: next.onboarded_at,
      });
      onDone(next);
    } catch (err) {
      fail(
        err instanceof Error ? err.message : "Could not save your preferences.",
      );
    }
    wait(false);
  }

  return (
    <div className="onboard">
      <header>
        <Brand />
        <button
          className="textLink"
          onClick={() => void finish(true)}
          disabled={busy}
        >
          Skip
        </button>
      </header>
      <main className="onboardCard">
        <p className="onboardStep">
          {step + 1} / {steps.length}
        </p>
        {step === 0 && (
          <>
            <h1>Bite-size research for executives</h1>
            <p>
              Snap Snacks turns study findings into short reels. Open a reel,
              read the insight, and leave a note when something should change.
            </p>
          </>
        )}
        {step === 1 && (
          <>
            <h1>Confirm your name</h1>
            <p>This is the name colleagues see on your comments.</p>
            <label>
              Display name
              <input
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          </>
        )}
        {step === 2 && (
          <>
            <h1>What do you care about?</h1>
            <p>
              Pick the segments you want to see first. You can change this
              later.
            </p>
            <div className="topicPick">
              {topics.map((topic) => (
                <button
                  key={topic}
                  type="button"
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
              {!topics.length && (
                <p>No published segments yet. You can continue.</p>
              )}
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <h1>How to use the feed</h1>
            <p>{demo}</p>
            <div className="howto">
              <button
                type="button"
                onClick={() =>
                  setDemo("Swipe up or use the arrows to open the next reel.")
                }
              >
                Next reel
              </button>
              <button
                type="button"
                onClick={() => setDemo("Tap the reel to pause or play.")}
              >
                Tap to pause
              </button>
              <button
                type="button"
                onClick={() =>
                  setDemo("Save a reel to find it later in Saved.")
                }
              >
                Save
              </button>
              <button
                type="button"
                onClick={() =>
                  setDemo("View insight opens the finding and the study.")
                }
              >
                View insight
              </button>
              <button
                type="button"
                onClick={() =>
                  setDemo("Comments can be a Note, a Question, or an Action.")
                }
              >
                Note, Question, Action
              </button>
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <h1>You're ready</h1>
            <p>
              Your feed will start with the segments you picked. You can replay
              this tour from your profile.
            </p>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="onboardActions">
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)}>
              Back
            </button>
          )}
          {step < steps.length - 1 ? (
            <button
              className="primary"
              disabled={step === 1 && !name.trim()}
              onClick={() => setStep(step + 1)}
            >
              Continue
            </button>
          ) : (
            <button
              className="primary"
              disabled={busy}
              onClick={() => void finish()}
            >
              Open the feed
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
