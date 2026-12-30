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
        <h2>All caught up</h2>
        <p>
          That&apos;s all {total} reel{total === 1 ? "" : "s"}. New research
          will show up here when it&apos;s published.
        </p>
      </div>
      <button type="button" className="primary" onClick={onRestart}>
        <RotateCcw size={16} /> Watch from the start
      </button>
    </section>
  );
}
