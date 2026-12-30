import { fetchClip, saveClip, removeClip, duration } from "./media";
import { useEffect, useState, type ChangeEvent } from "react";
import {
  Plus,
  UploadCloud,
  ArrowUpRight,
  LogOut,
  Trash2,
  Check,
  FileText,
  RotateCcw,
} from "lucide-react";
import { type Snack, split, write, db } from "./data";
import {
  extractText,
  MAX_FILE_BYTES,
  ACCEPTED_EXTENSIONS,
} from "./lib/extract";
import {
  backfillVisuals,
  enqueueVideos,
  prepareInsights,
  pumpVideos,
  retryVideo,
  splitVisualFeedback,
} from "./lib/studio";
import { Brand } from "./Brand";
import { INSIGHT_MIN_S, QUOTE_MIN_S } from "./lib/reading";
import { Art } from "./Art";
import { Modal } from "./Feed";
import Responses from "./Responses";
import Invites from "./Invites";
import { ReelStory } from "./ReelStory";
import { StudyChip } from "./StudyChip";
import {
  STUDY_PALETTE,
  readStudyOverride,
  writeStudyOverride,
} from "./lib/study-color";
import "./studio.css";

function videoLabel(status?: Snack["video_status"]) {
  if (status === "queued") return "Queued";
  if (status === "generating") return "Generating";
  if (status === "ready") return "Video ready";
  if (status === "failed") return "Video failed";
  return "";
}

export default function Admin({
  items,
  refresh,
  user,
}: {
  items: Snack[];
  refresh: () => Promise<void>;
  user: string;
}) {
  const [tab, view] = useState("All"),
    [query, search] = useState(""),
    [open, show] = useState(false),
    [section, setSection] = useState<"library" | "responses" | "invites">(
      "library",
    );
  const [drafts, edit] = useState<Snack[]>([]),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [note, setNote] = useState("");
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
  const pending = items.some(
    (item) => item.video_status === "queued" || item.video_status === "generating",
  );
  useEffect(() => {
    if (!db || !pending) return;
    const timer = setInterval(() => {
      void pumpVideos()
        .then(refresh)
        .catch(() => {});
    }, 8000);
    return () => clearInterval(timer);
  }, [pending, refresh]);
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
    setNote("");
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
      const source = parts.filter((part) => part.trim()).join("\n\n");
      if (!source) throw Error("Add a document or paste your research first.");
      const all = await prepareInsights(source, study.trim(), topic.trim());
      if (!all.length)
        throw Error("No insights could be extracted from that research.");
      edit(all);
      choose(all.length === 1 ? [all[0].id] : all.map((item) => item.id));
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
      let visualNote = "";
      let visualAlert = "";
      if (!remove && db && !selected[0]?.media) {
        try {
          const result = await enqueueVideos(selected.map((item) => item.id));
          if (result) {
            const parts = splitVisualFeedback(result);
            visualNote = parts.note;
            visualAlert = parts.alert;
          }
        } catch (e) {
          visualAlert =
            e && typeof e === "object" && "message" in e
              ? String(e.message)
              : "Image generation failed.";
        }
      }
      await refresh();
      if (remove && drafts[0].media) await removeClip(remove);
      // Always close the editor after a successful write, even if visuals failed.
      close();
      view("All");
      search("");
      if (visualNote) setNote(visualNote);
      if (visualAlert) fail(visualAlert);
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
            Local preview · Changes stay in this browser. AI extraction and
            video generation stay off here. Use sample research only.
          </div>
        )}
        <div className="heading tabs studioNav">
          <button
            aria-pressed={section === "library"}
            onClick={() => setSection("library")}
          >
            Reel library
          </button>
          <button
            aria-pressed={section === "responses"}
            onClick={() => setSection("responses")}
          >
            Responses
          </button>
          <button
            aria-pressed={section === "invites"}
            onClick={() => setSection("invites")}
          >
            Invites
          </button>
        </div>
        {section === "responses" ? (
          <Responses items={items} user={user} />
        ) : section === "invites" ? (
          <Invites />
        ) : (
          <>
        <div className="heading">
          <h1>Reel library</h1>
          <div className="pair">
            {db && (
              <button
                onClick={() =>
                  run(async () => {
                    const result = await backfillVisuals();
                    await refresh();
                    if (!result) return;
                    const { note: status, alert } = splitVisualFeedback(result);
                    if (status) setNote(status);
                    if (alert) fail(alert);
                  })
                }
              >
                Generate missing videos
              </button>
            )}
            <button className="primary" onClick={() => show(true)}>
              <Plus /> New reels
            </button>
          </div>
        </div>
        {note && (
          <p className="notice" role="status">
            {note}
          </p>
        )}
        {error && !open && (
          <p role="alert">{error}</p>
        )}
        <div className="heading tabs">
          {["All", "Drafts", "Published"].map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => view(t)}>
              {t}
              <span className="tabCount">
                {t === "All"
                  ? items.length
                  : items.filter((item) => (t === "Published") === item.live)
                      .length}
              </span>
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
            <div key={r.id} className="entryRow">
              <button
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
                  <StudyChip study={r.study || r.topic} />
                  <strong>{r.title}</strong>
                  <span>{r.topic}</span>
                </span>
                <span className={r.live ? "badge live" : "badge draft"}>
                  {r.live ? "Published" : "Draft"}
                </span>
                {r.speaker_type ? (
                  <span className="badge">{r.speaker_type}</span>
                ) : null}
                {r.video_status && (
                  <span className={"badge video " + r.video_status}>
                    {videoLabel(r.video_status)}
                  </span>
                )}
                <span className="edit">Edit</span>
              </button>
              {db && r.video_status !== "queued" && r.video_status !== "generating" && (
                <div className="retryRow">
                  <button
                    className="retry"
                    onClick={() =>
                      run(async () => {
                        const result = await retryVideo(r.id);
                        await refresh();
                        if (!result) return;
                        const { note: status, alert } = splitVisualFeedback(result);
                        if (status) setNote(status);
                        if (alert) fail(alert);
                      })
                    }
                  >
                    <RotateCcw size={14} /> {r.video_status === "failed" ? "Retry video" : "Regenerate video"}
                  </button>
                </div>
              )}
            </div>
          ))}
          {!rows.length && <p>No reels here yet.</p>}
        </div>
          </>
        )}
      </main>
      {open && (
        <Modal
          close={() => {
            if (!busy) close();
          }}
        >
          {drafts.length ? (
            <>
              <h2>{existing ? "Edit reel" : "Review insights"}</h2>
              {existing ? (
                <p className={"publishState " + (drafts[0].live ? "live" : "draft")}>
                  {drafts[0].live
                    ? "Published. Viewers can see this reel."
                    : "Draft. Viewers cannot see this reel yet."}
                </p>
              ) : null}
              <p>
                {drafts[0].media
                  ? "The full clip will be shared. Confirm consent and remove identifying details before publishing."
                  : db
                    ? "Check each insight, edit wording, and keep only the ones you want. Saving starts a matching vertical video in the background."
                    : "Check each insight, edit wording, and keep only the ones you want. Sample preview does not generate videos."}
              </p>
              <div className="review">
                {drafts[0].media && (
                  <ClipReview id={drafts[0].id} file={files[0]} />
                )}
                {existing && drafts[0].video_status && (
                  <p className="videoNote">
                    Video: {videoLabel(drafts[0].video_status)}
                    {drafts[0].video_error ? " · " + drafts[0].video_error : ""}
                  </p>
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
                        e: ChangeEvent<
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
                          Insight {n + 1} of {drafts.length}
                        </label>
                      )}
                      {field("title", "Headline", 90)}
                      {field("detail", "Insight or supporting excerpt", 330)}
                      <div className="pair">
                        {field("study", "Study", 80)}
                        {field("topic", "Topic", 24)}
                      </div>
                      <label>
                        Study color
                        <select
                          value={readStudyOverride(d.study)}
                          onChange={(e) => {
                            writeStudyOverride(d.study, e.target.value);
                            edit([...drafts]);
                          }}
                        >
                          <option value="">Automatic</option>
                          {STUDY_PALETTE.map((swatch) => (
                            <option key={swatch.id} value={swatch.id}>
                              {swatch.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Speaker type
                        <input
                          value={d.speaker_type ?? ""}
                          maxLength={40}
                          placeholder="Participant, Facilitator, Researcher, Author"
                          onChange={(e) =>
                            edit(
                              drafts.map((x) =>
                                x === d
                                  ? { ...d, speaker_type: e.target.value }
                                  : x,
                              ),
                            )
                          }
                        />
                      </label>
                      <PhonePreview item={d} />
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
              <h2>New research insights</h2>
              <p>
                Import documents or paste notes. The studio extracts distinct
                findings for you to review before anything is saved.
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
                {busy ? (db ? "Extracting insights…" : "Reading…") : "Extract insights"}
              </button>
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </Modal>
      )}
    </>
  );
}

function PhonePreview({ item }: { item: Snack }) {
  const [beat, setBeat] = useState<"insight" | "quote">("insight");
  const duration = INSIGHT_MIN_S + QUOTE_MIN_S;
  const time = beat === "quote" ? INSIGHT_MIN_S + 1 : 0;
  return (
    <div className="phonePreview">
      <div className="phonePreviewBar">
        <span>Phone preview</span>
        <button
          type="button"
          aria-pressed={beat === "insight"}
          onClick={() => setBeat("insight")}
        >
          Insight
        </button>
        <button
          type="button"
          aria-pressed={beat === "quote"}
          onClick={() => setBeat("quote")}
        >
          Quote
        </button>
      </div>
      <div className="phoneFrame themeMedia">
        <Art item={item} />
        <ReelStory item={item} time={time} duration={duration} />
      </div>
    </div>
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
