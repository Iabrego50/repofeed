import { useEffect, useMemo, useState } from "react";
import { Download, MessageCircle } from "lucide-react";
import type { Snack } from "./data";
import { heardCounts } from "./lib/library";
import {
  filterThreads,
  loadResponses,
  markResponseHandled,
  postKinds,
  reactionsOf,
  replyToResponse,
  responsesCsv,
  summarize,
  type ReelTalk,
  type ResponseFilters,
} from "./lib/responses";

const empty: ResponseFilters = {
  reel: "",
  topic: "",
  kind: "",
  from: "",
  to: "",
  query: "",
  handled: "",
};

function when(value: string) {
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function Responses({
  items,
  user,
}: {
  items: Snack[];
  user: string;
}) {
  const [groups, setGroups] = useState<ReelTalk[]>([]);
  const [filters, setFilters] = useState<ResponseFilters>(empty);
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [heard, setHeard] = useState<Record<string, number>>({});
  const heardTotal = Object.values(heard).reduce((sum, n) => sum + n, 0);
  const topics = [...new Set(items.map((item) => item.topic))];
  const summary = useMemo(() => summarize(groups), [groups]);
  const threads = useMemo(() => filterThreads(groups, filters), [groups, filters]);

  async function refresh() {
    try {
      setGroups(await loadResponses(items));
      fail("");
    } catch {
      fail("Could not load responses. Check the database setup.");
    }
  }

  useEffect(() => {
    let active = true;
    loadResponses(items)
      .then((rows) => {
        if (!active) return;
        setGroups(rows);
        fail("");
      })
      .catch(() => {
        if (active) fail("Could not load responses. Check the database setup.");
      });
    void heardCounts().then((counts) => {
      if (active) setHeard(counts);
    });
    return () => {
      active = false;
    };
  }, [items]);

  function change<K extends keyof ResponseFilters>(key: K, value: ResponseFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  async function reply(reel: string, parent: string) {
    const body = drafts[parent]?.trim();
    if (!body || busy) return;
    wait(true);
    try {
      await replyToResponse(reel, parent, body, user);
      setDrafts((current) => ({ ...current, [parent]: "" }));
      await refresh();
    } catch {
      fail("Could not post that reply.");
    } finally {
      wait(false);
    }
  }

  async function handle(reel: string, id: string, handled: boolean) {
    wait(true);
    try {
      await markResponseHandled(reel, id, handled);
      await refresh();
    } catch {
      fail("Could not update that response.");
    } finally {
      wait(false);
    }
  }

  function download() {
    const blob = new Blob([responsesCsv(threads)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "snap-snacks-responses.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="responses">
      <div className="heading">
        <h1>Responses</h1>
        <button onClick={download} disabled={!threads.length}>
          <Download size={16} /> Export CSV
        </button>
      </div>
      <div className="summaryCards">
        <div>
          <small>Open questions</small>
          <strong>{summary.openQuestions}</strong>
        </div>
        <div>
          <small>Open actions</small>
          <strong>{summary.openActions}</strong>
        </div>
        <div>
          <small>All responses</small>
          <strong>{summary.total}</strong>
        </div>
        <div>
          <small>Heard this before</small>
          <strong>{heardTotal}</strong>
        </div>
      </div>
      {items.some((item) => heard[item.id]) ? (
        <div className="discussed">
          <small>Heard this before by reel</small>
          <div>
            {items
              .filter((item) => heard[item.id])
              .map((item) => (
                <span key={item.id} className="chip">
                  {item.title} · {heard[item.id]}
                </span>
              ))}
          </div>
        </div>
      ) : (
        <p className="heardNote">
          Heard this before counts show here after viewers mark a reel.
        </p>
      )}
      {summary.discussed.length > 0 && (
        <div className="discussed">
          <small>Most discussed</small>
          <div>
            {summary.discussed.slice(0, 4).map((row) => (
              <button
                key={row.reel.id}
                className="chip"
                aria-pressed={filters.reel === row.reel.id}
                onClick={() =>
                  change("reel", filters.reel === row.reel.id ? "" : row.reel.id)
                }
              >
                {row.reel.title} · {row.count}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="responseFilters">
        <select
          aria-label="Filter by reel"
          value={filters.reel}
          onChange={(e) => change("reel", e.target.value)}
        >
          <option value="">All reels</option>
          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by topic"
          value={filters.topic}
          onChange={(e) => change("topic", e.target.value)}
        >
          <option value="">All topics</option>
          {topics.map((topic) => (
            <option key={topic}>{topic}</option>
          ))}
        </select>
        <select
          aria-label="Filter by type"
          value={filters.kind}
          onChange={(e) => change("kind", e.target.value)}
        >
          <option value="">All types</option>
          {postKinds.map((kind) => (
            <option key={kind}>{kind}</option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={filters.handled}
          onChange={(e) => change("handled", e.target.value)}
        >
          <option value="">Open and handled</option>
          <option value="open">Open</option>
          <option value="handled">Handled</option>
        </select>
        <input
          aria-label="From date"
          type="date"
          value={filters.from}
          onChange={(e) => change("from", e.target.value)}
        />
        <input
          aria-label="To date"
          type="date"
          value={filters.to}
          onChange={(e) => change("to", e.target.value)}
        />
        <input
          aria-label="Search responses"
          type="search"
          placeholder="Search responses"
          value={filters.query}
          onChange={(e) => change("query", e.target.value)}
        />
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="responseList">
        {threads.map((group) => {
          const reactions = reactionsOf(group.entries);
          return (
            <div key={group.reel.id} className="responseReel">
              <header>
                <div>
                  <small>{group.reel.topic}</small>
                  <a href={"/?reel=" + group.reel.id}>{group.reel.title}</a>
                </div>
                <span className="badge">
                  {group.posts.length} responses · {reactions.Agree} agree ·{" "}
                  {reactions.Surprised} surprised · {reactions["Push back"]} push back
                </span>
              </header>
              {group.roots.map((post) => (
                <div key={post.id} className={"responseThread" + (post.handled_at ? " handled" : "")}>
                  <div className="byline">
                    <b>{post.name || "Team member"}</b>
                    <small>{when(post.created_at)}</small>
                    <span className={"tag " + post.kind}>{post.kind}</span>
                    {post.handled_at && <span className="badge">Handled</span>}
                  </div>
                  <p>{post.body}</p>
                  {group.posts
                    .filter((reply) => reply.parent === post.id)
                    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
                    .map((reply) => (
                      <div key={reply.id} className="responseReply">
                        <div className="byline">
                          <b>{reply.name || "Team member"}</b>
                          <small>{when(reply.created_at)}</small>
                        </div>
                        <p>{reply.body}</p>
                      </div>
                    ))}
                  <div className="responseActions">
                    <button
                      disabled={busy}
                      onClick={() => void handle(group.reel.id, post.id, !post.handled_at)}
                    >
                      {post.handled_at ? "Reopen" : "Mark handled"}
                    </button>
                  </div>
                  <form
                    className="responseReplyBox"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void reply(group.reel.id, post.id);
                    }}
                  >
                    <input
                      aria-label={"Reply to " + post.name}
                      placeholder="Reply as a researcher…"
                      maxLength={1200}
                      value={drafts[post.id] ?? ""}
                      onChange={(e) =>
                        setDrafts((current) => ({
                          ...current,
                          [post.id]: e.target.value,
                        }))
                      }
                    />
                    <button className="primary" disabled={busy || !drafts[post.id]?.trim()}>
                      Reply
                    </button>
                  </form>
                </div>
              ))}
            </div>
          );
        })}
        {!threads.length && (
          <p className="emptyResponses">
            <MessageCircle size={18} /> No responses match these filters.
          </p>
        )}
      </div>
    </section>
  );
}
