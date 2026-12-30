import { CheckCheck, RotateCcw } from "lucide-react";

/** Final snap slot after the last reel — matches RepoFeed's end-of-feed slide. */
export function CaughtUp({
  total,
  onRestart,
}: {
  total: number;
  onRestart: () => void;
}) {
  return (
    <section
      className="caughtUp"
      aria-label="All caught up"
    >
      <span className="caughtUpIcon" aria-hidden>
        <CheckCheck size={32} strokeWidth={2.5} />
      </span>
      <div>
        <p className="caughtUpEyebrow">End of feed</p>
        <h2>You&apos;re caught up</h2>
        <p>
          That&apos;s all {total} insight{total === 1 ? "" : "s"}. Saved reels
          stay in Saved. New research shows up here when it is published.
        </p>
      </div>
      <button type="button" className="primary" onClick={onRestart}>
        <RotateCcw size={16} /> Watch from the start
      </button>
    </section>
  );
}
