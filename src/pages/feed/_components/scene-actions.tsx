import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils.ts";

/**
 * Right-rail stream actions — Slop channel artboard (Like / Comment / Heard).
 * Circles match SlopMain: 44px, rgba(2,6,23,.45), pressed pink/green.
 */
export default function SceneActions({
  liked = false,
  likePending = false,
  onLike,
  commentCount = 0,
  onComment,
  heardBefore = false,
  heardPending = false,
  onHeardBefore,
  /** Icon-only rail for the clean viewer feed (labels stay in aria-label). */
  compact = false,
}: {
  liked?: boolean;
  likePending?: boolean;
  onLike: () => void;
  commentCount?: number;
  onComment: () => void;
  heardBefore?: boolean;
  heardPending?: boolean;
  onHeardBefore: () => void;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-col items-center", compact ? "gap-2.5" : "gap-3")} role="group" aria-label="Scene actions">
      <Action
        label="Like"
        compact={compact}
        pressed={liked}
        pending={likePending}
        onClick={onLike}
        ariaLabel={liked ? "Unlike" : "Like"}
        bg={liked ? "#be185d" : "rgba(2,6,23,.45)"}
      >
        <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill={liked ? "#ffffff" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
        </svg>
      </Action>

      <Action
        label="Comment"
        compact={compact}
        onClick={onComment}
        ariaLabel={commentCount > 0 ? `Open comments (${commentCount})` : "Open comments"}
        bg="rgba(2,6,23,.45)"
      >
        <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M20 12a8 8 0 0 1-11.8 7L4 20l1-4.2A8 8 0 1 1 20 12z" />
        </svg>
      </Action>

      <Action
        label="Heard"
        compact={compact}
        pressed={heardBefore}
        pending={heardPending}
        onClick={onHeardBefore}
        ariaLabel={heardBefore ? "Remove heard this before" : "Heard this before"}
        bg={heardBefore ? "#047857" : "rgba(2,6,23,.45)"}
      >
        <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      </Action>
    </div>
  );
}

function Action({
  label,
  children,
  onClick,
  ariaLabel,
  pressed,
  pending,
  bg,
  compact,
}: {
  label: string;
  children: React.ReactNode;
  onClick: () => void;
  ariaLabel: string;
  pressed?: boolean;
  pending?: boolean;
  bg: string;
  compact?: boolean;
}) {
  return (
    <span className={cn("flex flex-col items-center text-white", !compact && "gap-1 text-[11px] font-semibold")}>
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        aria-label={ariaLabel}
        aria-pressed={pressed}
        className={cn(
          "flex size-11 cursor-pointer items-center justify-center rounded-full border-0 text-white transition-colors",
          pending && "opacity-70",
        )}
        style={{ background: bg }}
      >
        {pending ? <Loader2 className="size-5 animate-spin" /> : children}
      </button>
      {!compact ? <span aria-hidden>{label}</span> : null}
    </span>
  );
}
