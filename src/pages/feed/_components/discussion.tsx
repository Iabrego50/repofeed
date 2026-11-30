import { useRef, useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CornerDownRight, Loader2, MessageSquare, Trash2 } from "lucide-react";
import type { CommentKind } from "@/schema/validators.ts";
import type { Comment } from "@/lib/api/mappers";
import { GuestDismissed, useFeedActions, useReelComments } from "../_lib/use-feed-data.ts";
import { useFeedMode } from "../_lib/feed-mode.ts";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty.tsx";
import UserAvatar from "@/components/user-avatar.tsx";
import { cn } from "@/lib/utils.ts";
import { track } from "@/lib/analytics";
import { useOptionalAuth } from "@/lib/auth";
import { isGuestUser } from "@/lib/guest-access.ts";
import {
  isUsableDisplayName,
  resolveKnownDisplayName,
  saveDisplayName,
} from "@/lib/guest-display-name.ts";
import CommentNamePrompt from "./comment-name-prompt.tsx";

type CommentWithReplies = Comment & { replies?: CommentWithReplies[] };

export type AddCommentArgs = {
  reelId: string;
  kind: CommentKind;
  body: string;
  parentId?: string;
};

function buildCommentTree(comments: Comment[]): CommentWithReplies[] {
  const commentMap = new Map<string, CommentWithReplies>();
  const roots: CommentWithReplies[] = [];

  comments.forEach((comment) => {
    commentMap.set(comment._id, { ...comment, replies: [] });
  });

  comments.forEach((comment) => {
    const node = commentMap.get(comment._id)!;
    if (comment.parentId) {
      const parent = commentMap.get(comment.parentId);
      if (parent) {
        parent.replies = parent.replies || [];
        parent.replies.push(node);
      } else {
        roots.push(node);
      }
    } else {
      roots.push(node);
    }
  });

  return roots;
}

const KINDS: Array<{ key: CommentKind; label: string; cls: string }> = [
  { key: "note", label: "Note", cls: "bg-secondary text-foreground" },
  { key: "question", label: "Question", cls: "bg-chart-3/15 text-chart-3" },
  { key: "action", label: "Action", cls: "bg-destructive/15 text-destructive" },
];
const kindMeta = (k: CommentKind) => KINDS.find((x) => x.key === k) ?? KINDS[0];

function shareCommentsKey(token: string, reelId: string) {
  return ["share", "comments", token, reelId] as const;
}

function Composer({
  reelId,
  parentId,
  onDone,
  autoFocus,
  onAddComment,
}: {
  reelId: string;
  parentId?: string;
  onDone?: () => void;
  autoFocus?: boolean;
  onAddComment?: (args: AddCommentArgs) => void;
}) {
  const queryClient = useQueryClient();
  const mode = useFeedMode();
  const { addComment } = useFeedActions();
  const auth = useOptionalAuth();
  const [kind, setKind] = useState<CommentKind>("note");
  const [body, setBody] = useState("");
  /** Session cache after the guest names themselves (profile may lag one tick). */
  const [savedGuestName, setSavedGuestName] = useState<string | null>(null);
  const [namePromptOpen, setNamePromptOpen] = useState(false);
  const pendingPost = useRef(false);
  const local = Boolean(onAddComment);
  const isShare = mode.kind === "share";
  const shareToken = isShare ? mode.token : null;

  const knownName =
    savedGuestName ||
    resolveKnownDisplayName(auth?.user, auth?.profile?.name) ||
    null;
  const needsGuestName =
    !local &&
    mode.kind === "member" &&
    isGuestUser(auth?.user) &&
    !isUsableDisplayName(knownName);

  const addMutation = useMutation({
    mutationFn: () => addComment({ reelId, kind, body: body.trim(), parentId }),
    onMutate: async () => {
      if (!isShare || !shareToken) return { previous: undefined as Comment[] | undefined, tempId: "" };
      const key = shareCommentsKey(shareToken, reelId);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Comment[]>(key);
      const tempId = `temp-${Date.now()}`;
      const optimistic: Comment = {
        _id: tempId,
        id: tempId,
        _creationTime: Date.now(),
        reelId,
        studyId: "",
        userId: null,
        guestId: null,
        parentId: parentId ?? null,
        kind,
        body: body.trim(),
        resolved: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        author: { name: knownName || "You" },
      };
      queryClient.setQueryData<Comment[]>(key, (old) => [...(old ?? []), optimistic]);
      return { previous, tempId };
    },
    onSuccess: (created, _vars, ctx) => {
      if (isShare && shareToken && created && ctx?.tempId) {
        const key = shareCommentsKey(shareToken, reelId);
        queryClient.setQueryData<Comment[]>(key, (old) =>
          (old ?? []).map((c) => (c._id === ctx.tempId ? created : c)),
        );
      }
      queryClient.invalidateQueries({ queryKey: ["feed", "comments", reelId] });
      queryClient.invalidateQueries({ queryKey: ["share", "comments"] });
      track("comment", { reelId, kind });
      setBody("");
      onDone?.();
      toast.success("Comment posted");
    },
    onError: (err: unknown, _vars, ctx) => {
      if (isShare && shareToken && ctx?.previous !== undefined) {
        queryClient.setQueryData(shareCommentsKey(shareToken, reelId), ctx.previous);
      }
      if (err instanceof GuestDismissed) return;
      toast.error(
        err instanceof Error ? err.message : "Couldn't post your comment",
      );
    },
  });

  const postNow = () => {
    if (onAddComment) {
      onAddComment({ reelId, kind, body: body.trim(), parentId });
      setBody("");
      onDone?.();
      return;
    }
    addMutation.mutate();
  };

  const submit = () => {
    if (!body.trim()) return;
    if (needsGuestName) {
      pendingPost.current = true;
      setNamePromptOpen(true);
      return;
    }
    postNow();
  };

  return (
    <>
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div
        role="radiogroup"
        aria-label="Comment type"
        className="flex flex-wrap gap-1.5"
      >
        {KINDS.map((k) => (
          <button
            key={k.key}
            type="button"
            role="radio"
            aria-checked={kind === k.key}
            onClick={() => setKind(k.key)}
            className={cn(
              "min-h-11 cursor-pointer rounded-full border border-border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring",
              kind === k.key
                ? k.cls + " border-transparent"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {k.label}
          </button>
        ))}
      </div>
      <Textarea
        autoFocus={autoFocus}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && body.trim())
            submit();
        }}
        placeholder={
          parentId ? "Add a reply…" : "Ask a question or leave a note…"
        }
        rows={parentId ? 2 : 3}
        disabled={!local && addMutation.isPending}
      />
      <Button
        type="submit"
        disabled={!body.trim() || (!local && addMutation.isPending)}
        size="sm"
        className="min-h-11"
      >
        {!local && addMutation.isPending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <MessageSquare className="size-4" />
        )}
        Post
      </Button>
    </form>
    <CommentNamePrompt
      open={namePromptOpen}
      onCancel={() => {
        pendingPost.current = false;
        setNamePromptOpen(false);
      }}
      onSubmit={async (name) => {
        const saved = await saveDisplayName(name);
        setSavedGuestName(saved);
        queryClient.invalidateQueries({ queryKey: ["users", "me"] });
        setNamePromptOpen(false);
        if (pendingPost.current) {
          pendingPost.current = false;
          postNow();
        }
      }}
    />
    </>
  );
}

function CommentCard({
  comment,
  reelId,
  level,
  onAddComment,
}: {
  comment: CommentWithReplies;
  reelId: string;
  level: number;
  onAddComment?: (args: AddCommentArgs) => void;
}) {
  const [replying, setReplying] = useState(false);
  const local = Boolean(onAddComment);
  const isShare = useFeedMode().kind === "share";
  // Guests and members can reply; only members can delete. Share never deletes.
  const canReply = true;
  const canDelete = !local && !isShare;
  const rawAuthor = comment.author?.name?.trim() || "";
  const authorName =
    isUsableDisplayName(rawAuthor)
      ? rawAuthor
      : isShare
        ? "Team member"
        : "User";

  const deleteMutation = {
    mutate: () => console.log("Delete not implemented"),
    isPending: false,
  };

  const meta = kindMeta(comment.kind);
  const safeLevel = Math.min(level, 3);

  return (
    <div
      className={cn(
        "space-y-2",
        safeLevel > 0 && "ml-6 border-l-2 border-border pl-3",
      )}
    >
      <div className="flex items-start gap-2">
        <UserAvatar
          name={authorName}
          src={isShare ? undefined : comment.author?.avatar}
          className="size-8 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-medium">{authorName}</p>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                meta.cls,
              )}
            >
              {meta.label}
            </span>
          </div>
          <p className="mt-1 whitespace-pre-wrap text-sm">{comment.body}</p>
          {(canReply || canDelete) && (
            <div className="mt-2 flex items-center gap-2">
              {canReply && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11"
                  onClick={() => setReplying(!replying)}
                >
                  <CornerDownRight className="size-3" />
                  Reply
                </Button>
              )}
              {canDelete && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11"
                  onClick={() => deleteMutation.mutate()}
                  disabled={deleteMutation.isPending}
                >
                  {deleteMutation.isPending ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Trash2 className="size-3" />
                  )}
                  Delete
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {canReply && replying && (
        <div className="ml-10">
          <Composer
            reelId={reelId}
            parentId={comment._id}
            onDone={() => setReplying(false)}
            autoFocus
            onAddComment={onAddComment}
          />
        </div>
      )}

      {comment.replies && comment.replies.length > 0 && (
        <div className="space-y-2">
          {comment.replies.map((reply) => (
            <CommentCard
              key={reply._id}
              comment={reply}
              reelId={reelId}
              level={level + 1}
              onAddComment={onAddComment}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface DiscussionProps {
  reelId: string;
  comments?: Comment[];
  onAddComment?: (args: AddCommentArgs) => void;
  footer?: ReactNode;
}

export default function Discussion({
  reelId,
  comments: localComments,
  onAddComment,
  footer,
}: DiscussionProps) {
  const local = localComments !== undefined;
  const fetched = useReelComments(reelId, !local);

  if (!local && fetched === undefined) {
    return (
      <div className="space-y-4 p-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  const comments = local ? localComments : fetched;
  const topLevel = comments ? buildCommentTree(comments) : [];

  return (
    <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
      <Composer reelId={reelId} onAddComment={onAddComment} />
      {footer}

      {topLevel.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MessageSquare />
            </EmptyMedia>
            <EmptyTitle>Nobody has said anything yet</EmptyTitle>
            <EmptyDescription>
              Does this match what you’ve seen? Leave a note, ask a question, or log an action.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="space-y-4">
          {topLevel.map((comment) => (
            <CommentCard
              key={comment._id}
              comment={comment}
              reelId={reelId}
              level={0}
              onAddComment={onAddComment}
            />
          ))}
        </div>
      )}
    </div>
  );
}
