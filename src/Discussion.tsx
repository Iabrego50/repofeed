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
  CheckCheck,
} from "lucide-react";
import { db } from "./data";
import "./discussion.css";

const reactions = [
  ["Agree", ThumbsUp],
  ["Surprised", Lightbulb],
  ["Push back", MessageCircleQuestion],
] as const;
type Entry = {
  id: string;
  reel: string;
  author: string;
  name: string;
  body: string;
  kind: string;
  parent: string | null;
  created_at: string;
};
const examples = [
  [
    "Maya Chen",
    "Question",
    "Did shoppers look for the total before applying or only after approval?",
  ],
  [
    "Theo Brooks",
    "Note",
    "Before applying. One shopper went back to the product page twice to compare prices.",
  ],
  [
    "Avery Kim",
    "Action",
    "Let’s test the total next to the payment amount in the next checkout study.",
  ],
  [
    "Lena Fox",
    "Note",
    "I’d like to see how often payday and due dates fall on different weeks.",
  ],
  [
    "Maya Chen",
    "Question",
    "Could the approval screen show what to tell the cashier?",
  ],
  [
    "Theo Brooks",
    "Action",
    "Compare reminder wording with the top reasons people call support.",
  ],
  [
    "Avery Kim",
    "Question",
    "Which phrases do new associates struggle to explain?",
  ],
];
function demo(reel: string) {
  if (!reel.startsWith("sample")) return [];
  const n = Number(reel.slice(6));
  const rows: Entry[] = [];
  function add(
    name: string,
    kind: string,
    body = "",
    parent: string | null = null,
  ) {
    const id = "demo" + rows.length;
    rows.push({
      reel,
      id,
      author: id,
      name,
      kind,
      body,
      parent,
      created_at: new Date(
        Date.now() -
          (rows.length === 0 ? 48 : rows.length === 1 ? 31 : 12) * 60000,
      ).toISOString(),
    });
  }
  examples.forEach(([name, k, body], i) => {
    if (n === 0 ? i < 3 : i === n + 2)
      add(name, k, body, i === 1 ? "demo0" : null);
  });
  reactions.forEach(([k], i) => {
    for (let j = 0; j < [8, 3, 1][i] - n; j++) add("", k);
  });
  return rows;
}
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
  title,
}: {
  reel: string;
  user: string;
  onOpen: () => void;
  onClose: () => void;
  open: boolean;
  title: string;
}) {
  const key = "talk:" + reel,
    draftKey = key + ":draft:" + user;
  const [entries, set] = useState<Entry[]>(() =>
    db ? [] : (JSON.parse(localStorage.getItem(key) ?? "null") ?? demo(reel)),
  );
  const [kind, pick] = useState("Note"),
    [body, type] = useState(() => sessionStorage.getItem(draftKey) || ""),
    [parent, reply] = useState<string | null>(null);
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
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
    const el = panel.current;
    if (open) el?.showModal();
    else el?.close();
  }, [open]);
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
        <span aria-hidden className={"initials " + x.kind}>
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
              <span className={"tag " + x.kind}>{x.kind}</span>
            )}
          </div>
          <p>{x.body}</p>
          <div className="postActions">
            {!x.parent && (
              <button
                onClick={() => {
                  reply(x.id);
                  box.current?.focus();
                }}
              >
                Reply
              </button>
            )}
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
        </div>
      </div>
    );
  }
  const content = (
    <div className="talk">
      <h2>
        Comments <span>{comments.length}</span>
      </h2>
      <div className="subject">{title}</div>
      <div className="reactions">
        {reactions.map(([label, Icon]) => {
          const votes = entries.filter((e) => e.kind === label),
            own = votes.find((e) => e.author === user);
          return (
            <button
              key={label}
              disabled={busy}
              aria-pressed={!!own}
              onClick={() => change(label, own)}
            >
              <Icon size={16} />
              {label} <b>{votes.length}</b>
            </button>
          );
        })}
      </div>
      <div className="thread" ref={thread} aria-label="Reel discussion">
        {comments.length === 0 ? (
          <div className="first">
            <MessageCircle />
            Start the conversation
          </div>
        ) : (
          comments
            .filter((x) => !x.parent)
            .map((x) => (
              <div key={x.id}>
                {post(x)}
                {comments.filter((a) => a.parent === x.id).map(post)}
              </div>
            ))
        )}
      </div>
      {error && <small role="alert">{error}</small>}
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
        ) : (
          <div className="types">
            {["Note", "Question", "Action"].map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                onClick={() => {
                  pick(k);
                  box.current?.focus();
                }}
              >
                {k === "Action" && <CheckCheck size={14} />}
                {k}
              </button>
            ))}
          </div>
        )}
        <div className="write">
          <textarea
            aria-label="Comment"
            ref={box}
            rows={2}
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
            onChange={(e) => draft(e.target.value)}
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
    </div>
  );
  return (
    <>
      <button
        className="discuss"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Open comments"
        onClick={onOpen}
      >
        <MessageCircle size={21} />
        <span>Comments</span>
        <b>{comments.length}</b>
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
