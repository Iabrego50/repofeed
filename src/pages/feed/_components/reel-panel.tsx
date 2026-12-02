import type { ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils.ts";
import type { Comment as FeedComment, Finding } from "@/lib/api/mappers.ts";
import type { CommentKind } from "@/schema/validators.ts";
import type { FeedReel } from "../_lib/types.ts";
import Discussion from "./discussion.tsx";
import Evidence from "./evidence.tsx";

export type PanelTab = "discussion" | "evidence";

export default function ReelPanel({
  reel,
  tab,
  onTab,
  onClose,
  className,
  comments,
  onAddComment,
  findings,
  discussionFooter,
  evidenceOnly = false,
}: {
  reel: FeedReel;
  tab: PanelTab;
  onTab: (t: PanelTab) => void;
  onClose?: () => void;
  className?: string;
  comments?: FeedComment[];
  onAddComment?: (args: {
    reelId: string;
    kind: CommentKind;
    body: string;
    parentId?: string;
  }) => void;
  findings?: Finding[];
  discussionFooter?: ReactNode;
  /** Stakeholder feedOnly: hide Discussion tab, show only Evidence */
  evidenceOnly?: boolean;
}) {
  return (
    <div className={cn("flex min-h-0 flex-col bg-card", className)}>
      <div className="flex items-center gap-2 border-b border-border px-3 pt-2">
        {evidenceOnly ? (
          // Stakeholder feedOnly: Comments + Evidence tabs (no other tabs)
          <>
            <div
              role="tablist"
              aria-label="Scene details"
              className="flex flex-1 gap-1"
            >
              {(["discussion", "evidence"] as const).map((t) => (
                <button
                  key={t}
                  role="tab"
                  type="button"
                  aria-selected={tab === t}
                  onClick={() => onTab(t)}
                  className={cn(
                    "-mb-px min-h-11 cursor-pointer border-b-2 border-transparent px-3 text-sm font-semibold capitalize text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                    tab === t && "border-primary text-foreground",
                  )}
                >
                  {t === "discussion" ? "Comments" : "Evidence"}
                  {t === "discussion" &&
                    (reel.counts?.comments || reel.commentCount || 0) > 0 && (
                      <span className="ml-1.5 text-xs text-muted-foreground">
                        {reel.counts?.comments || reel.commentCount || 0}
                      </span>
                    )}
                </button>
              ))}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="grid size-11 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                aria-label="Close panel"
              >
                <X className="size-5" />
              </button>
            )}
          </>
        ) : (
          // Member/regular view: Discussion + Evidence tabs
          <>
            <div
              role="tablist"
              aria-label="Scene details"
              className="flex flex-1 gap-1"
            >
              {(["discussion", "evidence"] as const).map((t) => (
                <button
                  key={t}
                  role="tab"
                  type="button"
                  aria-selected={tab === t}
                  onClick={() => onTab(t)}
                  className={cn(
                    "-mb-px min-h-11 cursor-pointer border-b-2 border-transparent px-3 text-sm font-semibold capitalize text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
                    tab === t && "border-primary text-foreground",
                  )}
                >
                  {t}
                  {t === "discussion" &&
                    (reel.counts?.comments || reel.commentCount || 0) > 0 && (
                      <span className="ml-1.5 text-xs text-muted-foreground">
                        {reel.counts?.comments || reel.commentCount || 0}
                      </span>
                    )}
                </button>
              ))}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="grid size-11 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                aria-label="Close panel"
              >
                <X className="size-5" />
              </button>
            )}
          </>
        )}
      </div>
      <div className="border-b border-border px-4 py-3">
        <p className="truncate font-bold">{reel.title}</p>
      </div>
      {tab === "discussion" ? (
        <Discussion
          reelId={reel._id}
          comments={comments}
          onAddComment={onAddComment}
          footer={discussionFooter}
        />
      ) : (
        <Evidence reel={reel} findings={findings} />
      )}
    </div>
  );
}
