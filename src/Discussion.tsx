import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import {
  ThumbsUp,
  Lightbulb,
  MessageCircleQuestion,
  MessageCircle,
  Send,
  X,
  Trash2,
  CornerDownRight,
} from "lucide-react";
import { db } from "./data";
import { demoTalk, talkKey, type TalkEntry } from "./lib/talk";
import "./discussion.css";

const reactions = [
  ["Agree", ThumbsUp],
  ["Surprised", Lightbulb],
  ["Push back", MessageCircleQuestion],
] as const;
type Entry = TalkEntry;
function age(date: string) {
  const m = Math.floor((Date.now() - Date.parse(date)) / 60000);
  return m < 1
    ? "Just now"
    : m < 60
      ? m + "m"
      : m < 1440
        ? Math.floor(m / 60) + "h"
        : Math.floor(m / 1440) + "d";
}
export default function Discussion({
  reel,
  user,
  onOpen,
  onClose,
  open,
  layout = "pill",
}: {
  reel: string;
  user: string;
  onOpen: () => void;
  onClose: () => void;
  open: boolean;
  title?: string;
  /** "rail" = vertical target-feed action; "pill" = legacy bottom pill; "panel" = desktop evidence column. */
  layout?: "pill" | "rail" | "panel";
}) {
  const key = talkKey(reel),
    draftKey = key + ":draft:" + user;
  const [entries, set] = useState<Entry[]>(() =>
    db ? [] : (JSON.parse(localStorage.getItem(key) ?? "null") ?? demoTalk(reel)),
  );
  const [kind, pick] = useState("Note"),
    [body, type] = useState(() => sessionStorage.getItem(draftKey) || ""),
    [parent, reply] = useState<string | null>(null);
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const box = useRef<HTMLTextAreaElement>(null),
    thread = useRef<HTMLDivElement>(null),
    panel = useRef<HTMLDialogElement>(null);
  const comments = entries.filter((x) => x.body);
  const target = comments.find((x) => x.id === parent);
  const revision = useRef(0);
  useEffect(() => {
    let active = true;
    async function sync() {
      if (!db) {
        const s = localStorage.getItem(key);
        if (s) set(JSON.parse(s));
        return;
      }
      const version = ++revision.current;
      const { data, error } = await db
        .from("snack_discussion")
        .select("*")
        .eq("reel", reel)
        .order("created_at");
      if (!active || revision.current !== version) return;
      if (error) fail("Could not load discussion. Check the database setup.");
      else set(data);
    }
    void sync();
    const timer = db
      ? setInterval(() => {
          if (!document.hidden) void sync();
        }, 10000)
      : undefined;
    window.addEventListener("storage", sync);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("storage", sync);
    };
  }, [key, reel]);
  useEffect(() => {
    if (layout === "panel") return;
    const el = panel.current;
    if (open) el?.showModal();
    else el?.close();
  }, [open, layout]);
  function draft(s: string) {
    type(s);
    if (s) sessionStorage.setItem(draftKey, s);
    else sessionStorage.removeItem(draftKey);
  }
  async function change(k: string, remove?: Entry) {
    if (busy) return;
    wait(true);
    fail("");
    const reaction = reactions.some(([label]) => label === k);
    let item: Entry = {
      reel,
      id: crypto.randomUUID(),
      author: user,
      name: "You",
      kind: k,
      body: reaction ? "" : body.trim(),
      parent: reaction ? null : (target?.id ?? null),
      created_at: new Date().toISOString(),
    };
    try {
      if (db) {
        const q = db.from("snack_discussion");
        const { error, data } = await (
          remove
            ? q.delete().eq("id", remove.id)
            : q.insert({
                id: item.id,
                reel,
                kind: k,
                parent: item.parent,
                body: item.body,
              })
        )
          .select()
          .single();
        if (error) throw error;
        if (!remove) item = data;
      }
      revision.current++;
      const next = remove
        ? entries
            .filter((x) => x.id !== remove.id)
            .map((x) => (x.parent === remove.id ? { ...x, parent: null } : x))
        : [...entries, item];
      if (!db) localStorage.setItem(key, JSON.stringify(next));
      set(next);
      if (!reaction && !remove) {
        draft("");
        reply(null);
        pick("Note");
        requestAnimationFrame(() =>
          thread.current
            ?.querySelector('[data-entry="' + item.id + '"]')
            ?.scrollIntoView({ block: "nearest" }),
        );
      }
    } catch {
      fail("Could not save this change. Please try again.");
    } finally {
      wait(false);
    }
  }
  function post(x: Entry) {
    const mine = x.author === user;
    return (
      <div
        key={x.id}
        data-entry={x.id}
        className={"post " + (x.parent ? "nested" : "")}
      >
        <span aria-hidden className="initials">
          {mine && user === "preview"
            ? "IA"
            : x.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
        </span>
        <div>
          <div className="byline">
            <b>{mine ? "You" : x.name}</b>
            <small>{age(x.created_at)}</small>
            {!x.parent && x.kind !== "Note" && (
              <span className={"kindLabel" + (x.kind === "Action" ? " action" : "")}>
                {x.kind}
              </span>
            )}
            {!x.parent && (
              <button
                type="button"
                className="replyBtn"
                onClick={() => {
                  reply(x.id);
                  box.current?.focus();
                }}
              >
                Reply
              </button>
            )}
          </div>
          <p>{x.body}</p>
          {mine ? (
          <div className="postActions">
            {mine && (
              <button
                disabled={busy}
                aria-label="Delete comment"
                onClick={() => {
                  if (
                    confirm(
                      "Delete your comment? Replies will stay in the discussion.",
                    )
                  )
                    void change(x.kind, x);
                }}
              >
                <Trash2 size={14} /> Delete
              </button>
            )}
          </div>
          ) : null}
        </div>
      </div>
    );
  }
  const threadBlock = (
    <div className="talk">
      <h2>
        Comments <span>{comments.length}</span>
      </h2>
      <div className="reactions">
        {reactions.map(([label, Icon]) => {
          const votes = entries.filter((e) => e.kind === label),
            own = votes.find((e) => e.author === user);
          return (
            <button
              key={label}
              disabled={busy}
              aria-pressed={!!own}
              aria-label={label + ", " + votes.length}
              onClick={() => change(label, own)}
            >
              <Icon size={15} />
              <span>{label}</span>
              <b>{votes.length}</b>
            </button>
          );
        })}
      </div>
      <div className="thread" ref={thread} aria-label="Reel discussion">
        {comments.length === 0 ? (
          <p className="first">No comments yet. Start the conversation.</p>
        ) : (
          comments
            .filter((x) => !x.parent)
            .map((x) => {
              const replies = comments.filter((a) => a.parent === x.id);
              const collapsed = replies.length > 2 && !expanded[x.id];
              const visible = collapsed ? replies.slice(0, 2) : replies;
              return (
                <div className="threadItem" key={x.id}>
                  {post(x)}
                  {visible.map(post)}
                  {collapsed ? (
                    <button
                      type="button"
                      className="moreReplies"
                      onClick={() =>
                        setExpanded((current) => ({ ...current, [x.id]: true }))
                      }
                    >
                      View {replies.length} replies
                    </button>
                  ) : null}
                </div>
              );
            })
        )}
      </div>
      {error && <small role="alert">{error}</small>}
    </div>
  );
  const composer = (
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          if (body.trim()) void change(target ? "Note" : kind);
        }}
      >
        {target ? (
          <div className="answer">
            <CornerDownRight size={15} />
            Replying to {target.author === user ? "yourself" : target.name}
            <button
              type="button"
              aria-label="Cancel reply"
              onClick={() => reply(null)}
            >
              <X size={16} />
            </button>
          </div>
        ) : null}
        <div className="write">
          {!target ? (
            <label className="kindPick">
              <span className="visuallyHidden">Comment type</span>
              <select
                aria-label="Comment type"
                value={kind}
                onChange={(e) => pick(e.target.value)}
              >
                <option>Note</option>
                <option>Question</option>
                <option>Action</option>
              </select>
            </label>
          ) : null}
          <textarea
            aria-label="Comment"
            ref={box}
            rows={1}
            maxLength={1200}
            placeholder={
              target
                ? "Write a reply…"
                : kind === "Question"
                  ? "Ask a question…"
                  : kind === "Action"
                    ? "Suggest a next step…"
                    : "Add a comment…"
            }
            value={body}
            onChange={(e) => {
              draft(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
            }}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <button
            className="send"
            aria-label={target ? "Post reply" : "Post comment"}
            disabled={!body.trim() || busy}
          >
            <Send size={18} />
          </button>
        </div>
      </form>
  );
  const content = (
    <>
      {threadBlock}
      {composer}
    </>
  );
  if (layout === "panel") {
    return content;
  }
  return (
    <>
      <button
        className={layout === "rail" ? "rfRailBtn discuss" : "discuss"}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Open comments"
        onClick={onOpen}
      >
        {layout === "rail" ? (
          <>
            <span className="rfRailIcon" aria-hidden>
              <MessageCircle size={22} />
            </span>
            <span>Comment</span>
          </>
        ) : (
          <>
            <MessageCircle size={21} />
            <span>Comments</span>
            <b>{comments.length}</b>
          </>
        )}
      </button>
      {createPortal(
        <dialog
          onWheel={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchEnd={(e) => e.stopPropagation()}
          className="sheet"
          aria-label="Reel comments"
          ref={panel}
          onCancel={onClose}
          onClick={(e) => {
            if (e.target === panel.current) onClose();
          }}
        >
          <button
            className="close icon"
            onClick={onClose}
            aria-label="Close comments"
          >
            <X />
          </button>
          {content}
        </dialog>,
        document.body,
      )}
    </>
  );
}
