import { fetchClip, saveClip, removeClip, duration } from "./media";
import { useEffect, useState } from "react";
import {
  Plus,
  UploadCloud,
  ArrowUpRight,
  LogOut,
  Trash2,
  Check,
  FileText,
} from "lucide-react";
import { type Snack, split, write, db } from "./data";
import {
  extractText,
  MAX_FILE_BYTES,
  ACCEPTED_EXTENSIONS,
} from "./lib/extract";
import { Brand } from "./Brand";
import { Art } from "./Art";
import { Modal } from "./Feed";
export default function Admin({
  items,
  refresh,
}: {
  items: Snack[];
  refresh: () => Promise<void>;
}) {
  const [tab, view] = useState("All"),
    [query, search] = useState(""),
    [open, show] = useState(false);
  const [drafts, edit] = useState<Snack[]>([]),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [study, name] = useState(""),
    [topic, tag] = useState(""),
    [text, set] = useState(""),
    [files, list] = useState<File[]>([]);
  const [checked, choose] = useState<string[]>([]);
  const rows = items.filter(
    (x) =>
      (tab === "All" || (tab === "Published") === x.live) &&
      [x.study, x.title, x.topic]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  function close() {
    show(false);
    edit([]);
    fail("");
    name("");
    tag("");
    set("");
    list([]);
    choose([]);
  }
  async function run(task: () => Promise<void>) {
    wait(true);
    fail("");
    try {
      await task();
    } catch (e) {
      fail(
        e && typeof e === "object" && "message" in e
          ? String(e.message)
          : "Please try again.",
      );
    } finally {
      wait(false);
    }
  }
  function generate() {
    run(async () => {
      const movie = files.find((f) => /\.mp4$/i.test(f.name));
      if (movie) {
        if (files.length !== 1)
          throw Error("Import one MP4 at a time, separately from documents.");
        const seconds = await duration(movie);
        const reel = {
          ...split("Video excerpt", study.trim(), topic.trim())[0],
          media: true,
          duration: seconds,
          title: "",
          detail: text.trim().slice(0, 330),
        };
        edit([reel]);
        choose([reel.id]);
        return;
      }
      const parts = [text];
      for (const f of files) {
        if (f.size > MAX_FILE_BYTES) throw Error(f.name + " exceeds 25 MB.");
        parts.push(await extractText(f));
      }
      const all = parts.flatMap((t) => split(t, study.trim(), topic.trim()));
      if (!all.length)
        throw Error("Add a document or paste your research first.");
      if (all.length > 200)
        throw Error(
          "More than 200 excerpts. Import a smaller section at a time.",
        );
      edit(all);
      choose(all.length === 1 ? [all[0].id] : []);
    });
  }
  function commit(live: boolean, remove?: string) {
    run(async () => {
      const selected = drafts
        .filter((x) => checked.includes(x.id))
        .map((x) => ({ ...x, live }));
      if (
        !remove &&
        selected.some(
          (x) => ![x.title, x.topic, x.detail, x.study].every((v) => v.trim()),
        )
      )
        throw Error("Complete each selected reel before saving.");
      if (!existing && selected[0]?.media)
        await saveClip(selected[0].id, files[0]);
      await write(selected, remove);
      await refresh();
      if (remove && drafts[0].media) await removeClip(remove);
      close();
      view("All");
      search("");
    });
  }
  const existing =
    drafts.length === 1 && items.some((x) => x.id === drafts[0].id);
  return (
    <>
      <header className="adminbar">
        <Brand />
        <b>Research studio</b>
        <a href="/" target="_blank">
          View feed <ArrowUpRight />
        </a>
        {db && (
          <button aria-label="Sign out" onClick={() => db?.auth.signOut()}>
            <LogOut />
          </button>
        )}
      </header>
      <main className="studio">
        {!db && (
          <div className="notice">
            Local preview · Changes stay in this browser. Use sample research
            only.
          </div>
        )}
        <div className="heading">
          <h1>Reel library</h1>
          <button className="primary" onClick={() => show(true)}>
            <Plus /> New reels
          </button>
        </div>
        <div className="heading tabs">
          {["All", "Drafts", "Published"].map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => view(t)}>
              {t}
            </button>
          ))}
          <input
            placeholder="Search library"
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <div className="library">
          {rows.map((r) => (
            <button
              key={r.id}
              className="entry"
              onClick={() => {
                show(true);
                edit([r]);
                choose([r.id]);
              }}
            >
              <span className="thumb">
                <Art item={r} />
              </span>
              <span className="meta">
                <small>{r.topic}</small>
                <strong>{r.title}</strong>
                <span>{r.study}</span>
              </span>
              <span className={r.live ? "badge live" : "badge"}>
                {r.live ? "Published" : "Draft"}
              </span>
              <span className="edit">Edit</span>
            </button>
          ))}
          {!rows.length && <p>No reels here yet.</p>}
        </div>
      </main>
      {open && (
        <Modal
          close={() => {
            if (!busy) close();
          }}
        >
          {drafts.length ? (
            <>
              <h2>{existing ? "Edit reel" : "Review reels"}</h2>
              <p>
                {drafts[0].media
                  ? "The full clip will be shared. Confirm consent and remove identifying details before publishing."
                  : "Check wording and remove identifying details. Only selected reels will be saved."}
              </p>
              <div className="review">
                {drafts[0].media && (
                  <ClipReview id={drafts[0].id} file={files[0]} />
                )}
                {drafts.map((d, n) => {
                  function field(
                    k: "title" | "topic" | "study" | "detail",
                    label: string,
                    max: number,
                  ) {
                    const props = {
                      value: d[k],
                      maxLength: max,
                      onChange: (
                        e: React.ChangeEvent<
                          HTMLInputElement | HTMLTextAreaElement
                        >,
                      ) =>
                        edit(
                          drafts.map((x) =>
                            x === d ? { ...d, [k]: e.target.value } : x,
                          ),
                        ),
                    };
                    return (
                      <label>
                        {label}
                        {k === "detail" ? (
                          <textarea {...props} />
                        ) : (
                          <input {...props} />
                        )}
                      </label>
                    );
                  }
                  return (
                    <div className="editor" key={d.id}>
                      {!existing && (
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={checked.includes(d.id)}
                            onChange={(e) =>
                              choose(
                                e.target.checked
                                  ? [...checked, d.id]
                                  : checked.filter((x) => x !== d.id),
                              )
                            }
                          />{" "}
                          Reel {n + 1} of {drafts.length}
                        </label>
                      )}
                      {field("title", "Headline", 90)}
                      {field("detail", "Insight or supporting excerpt", 330)}
                      <div className="pair">
                        {field("study", "Study", 80)}
                        {field("topic", "Topic", 24)}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="actions">
                {existing && (
                  <button
                    className="danger icon"
                    disabled={busy}
                    aria-label="Delete reel"
                    onClick={() => {
                      if (confirm("Permanently delete this reel?"))
                        commit(false, drafts[0].id);
                    }}
                  >
                    <Trash2 />
                  </button>
                )}
                <button
                  disabled={!checked.length || busy}
                  onClick={() => commit(false)}
                >
                  {existing && drafts[0].live ? "Unpublish" : "Save draft"}
                </button>
                <button
                  disabled={!checked.length || busy}
                  className="primary"
                  onClick={() => commit(true)}
                >
                  <Check />
                  {existing && drafts[0].live
                    ? "Update"
                    : "Publish " + checked.length}
                </button>
              </div>
            </>
          ) : (
            <>
              <small>Step 1 of 2</small>
              <h2>New research reels</h2>
              <p>
                Choose excerpts from documents or add a finished video clip.
              </p>
              <div className="pair">
                <label>
                  Study name
                  <input
                    maxLength={80}
                    placeholder="Checkout interviews"
                    value={study}
                    onChange={(e) => name(e.target.value)}
                  />
                </label>
                <label>
                  Topic
                  <input
                    maxLength={24}
                    placeholder="Checkout"
                    value={topic}
                    onChange={(e) => tag(e.target.value)}
                  />
                </label>
              </div>
              <label
                className="drop"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  list(Array.from(e.dataTransfer.files));
                }}
              >
                <UploadCloud />
                Choose files or drop here
                <span>
                  Documents, transcripts or one MP4 up to 60s · 25 MB each
                </span>
                <input
                  type="file"
                  multiple
                  accept={
                    ".mp4," + ACCEPTED_EXTENSIONS.map((x) => "." + x).join(",")
                  }
                  onChange={(e) => list(Array.from(e.target.files || []))}
                />
              </label>
              {files.map((f, i) => (
                <button
                  className="clear"
                  key={i}
                  onClick={() => list(files.filter((x) => x !== f))}
                >
                  <FileText size={16} />
                  {f.name} ×
                </button>
              ))}
              <label>
                Or paste notes
                <textarea
                  placeholder="Paste a finding or transcript…"
                  value={text}
                  onChange={(e) => set(e.target.value)}
                />
              </label>
              <button
                className="primary"
                onClick={generate}
                disabled={
                  busy ||
                  !study.trim() ||
                  !topic.trim() ||
                  (!text.trim() && !files.length)
                }
              >
                {busy ? "Reading…" : "Prepare reels"}
              </button>
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </Modal>
      )}
    </>
  );
}

function ClipReview({ id, file }: { id: string; file?: File }) {
  const [src, set] = useState<string>();
  useEffect(() => {
    let active = true,
      url = "";
    Promise.resolve(file || fetchClip(id))
      .then((blob) => {
        if (active) {
          if (blob) url = URL.createObjectURL(blob);
          set(url);
        }
      })
      .catch(() => {
        if (active) set("");
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, file]);
  return src ? (
    <video className="previewClip" src={src} controls playsInline />
  ) : (
    <p>{src === undefined ? "Loading clip…" : "Clip unavailable"}</p>
  );
}
