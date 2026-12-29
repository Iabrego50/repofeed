import { ReelStory } from "./ReelStory";
import { App as NativeApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import Discussion from "./Discussion";
import { clipUrl, releaseClipUrls, stillUrl } from "./media";
import { stepNoVideoDwell } from "./lib/reel-advance";
import { StillKenBurns } from "./StillKenBurns";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Volume2,
  VolumeX,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Search,
  Play,
  Pause,
  X,
  Clapperboard,
  ArrowRight,
  LogOut,
  Check,
  BookOpen,
  RotateCcw,
  UserRound,
  Info,
  Heart,
  Ear,
} from "lucide-react";
import { db, type Snack } from "./data";
import { Brand } from "./Brand";
import { Art } from "./Art";
import { ViewerTour, type TourResult } from "./ViewerTour";
import {
  prioritizeSnacks,
  resetPreviewOnboarding,
  type Member,
} from "./lib/member";

export function Modal({
  close,
  children,
}: {
  close: () => void;
  children: ReactNode;
}) {
  const el = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    el.current?.showModal();
  }, []);
  return (
    <dialog
      ref={el}
      onCancel={close}
      onClick={(e) => {
        if (e.target === el.current) close();
      }}
    >
      <section>
        <button className="close icon" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </section>
    </dialog>
  );
}
const clock = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
export default function Feed({
  items,
  user,
  member,
  touring = false,
  onTourFinish,
  onReplay,
  onMember,
}: {
  items: Snack[];
  user: string;
  member: Member;
  touring?: boolean;
  onTourFinish: (result?: TourResult) => void | Promise<void>;
  onReplay: () => void;
  onMember: (member: Member) => void;
}) {
  const key = "saved-" + user;
  const [saved, save] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem(key) || "[]"),
  );
  const [tab, view] = useState(false),
    [query, search] = useState(""),
    [topic, filter] = useState(""),
    [forYou, setForYou] = useState(() => member.topics.length > 0),
    [menu, setMenu] = useState(false),
    [id, select] = useState(
      () => new URLSearchParams(location.search).get("reel") || "",
    );
  const [modal, show] = useState(() => (touring ? "tour" : "")),
    [paused, pause] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  const [time, tick] = useState(0);
  const video = useRef<HTMLVideoElement>(null),
    touch = useRef(0),
    wheel = useRef(0),
    row = useRef<HTMLButtonElement>(null);
  const [stillSeekProgress, setStillSeekProgress] = useState(0);
  const [stillRestartKey, setStillRestartKey] = useState(0);
  const ranked = prioritizeSnacks(items, member.topics);
  const list = ranked.filter(
    (r) =>
      (!tab || saved.includes(r.id)) &&
      (!forYou || !member.topics.length || member.topics.includes(r.topic)) &&
      (!topic || topic === r.topic) &&
      [r.title, r.topic, r.study, r.detail]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const i = Math.max(
      0,
      list.findIndex((r) => r.id === id),
    ),
    r = list[i];
  const [metadata, setMetadata] = useState<{ url: string; seconds: number }>();

  const pinned = r && saved.includes(r.id);
  function jump(n: number) {
    if (list[n]) {
      select(list[n].id);
      tick(0);
      setStillSeekProgress(0);
      setStillRestartKey(0);
      pause(false);
      show("");
    }
  }
  const reset = useCallback(() => {
    filter("");
    setForYou(member.topics.length > 0);
    search("");
    select("");
    tick(0);
  }, [member.topics.length]);
  async function completeTour(result?: TourResult) {
    if (result) {
      localStorage.setItem(key, JSON.stringify(result.saved));
      save(result.saved);
      view(false);
      search("");
      setForYou(false);
      filter(result.topic);
      select(result.id);
      tick(0);
      pause(false);
    }
    await onTourFinish(result);
    show(result?.destination ?? "");
  }
  function toggle() {
    if (!r) return;
    const ids = pinned ? saved.filter((x) => x !== r.id) : [...saved, r.id];
    save(ids);
    localStorage.setItem(key, JSON.stringify(ids));
  }
  const [muted, mute] = useState(true);
  const [clips, setClips] = useState<Record<string, string>>({});
  const [stills, setStills] = useState<Record<string, string>>({});
  /** Session-only likes — not persisted (no server like). */
  const [liked, setLiked] = useState<Record<string, true>>({});
  const movie = r?.media ? r.id : "";
  const heartOn = Boolean(r && liked[r.id]);
  function toggleLike() {
    if (!r) return;
    setLiked((prev) => {
      const next = { ...prev };
      if (next[r.id]) delete next[r.id];
      else next[r.id] = true;
      return next;
    });
  }
  const stillId =
    !movie && r?.image_path ? r.id : "";
  const src = movie
    ? (clips[movie] ?? "")
    : r?.clip
      ? "/story/reel-" + r.clip + ".mp4"
      : "";
  const stillSrc = stillId ? stills[stillId] ?? "" : "";
  const warm = list
    .slice(Math.max(0, i), i + 3)
    .filter((item) => item.media)
    .map((item) => item.id);
  const warmStills = list
    .slice(Math.max(0, i), i + 3)
    .filter((item) => item.image_path && !item.media)
    .map((item) => item.id);
  const warmKey = warm.join("|");
  // Include image_path so local public paths resolve without storage.
  const warmStillKey = warmStills
    .map((id) => {
      const path = list.find((item) => item.id === id)?.image_path ?? "";
      return id + "=" + path;
    })
    .join("|");
  useEffect(() => {
    let active = true;
    const ids = warmKey ? warmKey.split("|") : [];
    const stillEntries = warmStillKey
      ? warmStillKey.split("|").map((entry) => {
          const eq = entry.indexOf("=");
          return {
            id: eq >= 0 ? entry.slice(0, eq) : entry,
            path: eq >= 0 ? entry.slice(eq + 1) : "",
          };
        })
      : [];
    const stillIds = stillEntries.map((entry) => entry.id);
    releaseClipUrls([...ids, ...stillIds]);
    void Promise.all(
      ids.map(async (id) => {
        try {
          const url = await clipUrl(id);
          return [id, url] as const;
        } catch {
          return [id, ""] as const;
        }
      }),
    ).then((entries) => {
      if (!active) return;
      setClips(Object.fromEntries(entries));
    });
    void Promise.all(
      stillEntries.map(async ({ id, path }) => {
        try {
          // Local preview: public image_path (e.g. /story/reel-1.jpg) needs no storage.
          if (path.startsWith("/")) return [id, path] as const;
          const url = await stillUrl(id);
          return [id, url] as const;
        } catch {
          return [id, ""] as const;
        }
      }),
    ).then((entries) => {
      if (!active) return;
      setStills(Object.fromEntries(entries));
    });
    return () => {
      active = false;
    };
  }, [warmKey, warmStillKey]);
  useEffect(() => {
    if (Capacitor.getPlatform() !== "android") return;
    const listener = NativeApp.addListener("backButton", () => {
      if (modal === "tour") {
        document
          .querySelector(".viewerTour")
          ?.dispatchEvent(new Event("cancel", { cancelable: true }));
        return;
      }
      if (modal) {
        show("");
        return;
      }
      if (query || topic) {
        reset();
        return;
      }
      if (tab) {
        view(false);
        reset();
        return;
      }
      void NativeApp.minimizeApp();
    });
    return () => {
      void listener.then((handle) => handle.remove());
    };
  }, [modal, query, topic, tab, reset]);
  const [foreground, setForeground] = useState(!document.hidden);
  useEffect(() => {
    const update = () => setForeground(!document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  const duration =
    src && metadata?.url === src ? metadata.seconds : r?.duration || 5;
  const playing = !paused && !modal && foreground;
  const advanceAt = useRef({ i, listLen: list.length, nextId: list[(i + 1) % Math.max(list.length, 1)]?.id || "", src, playing });
  useEffect(() => {
    advanceAt.current = {
      i,
      listLen: list.length,
      nextId: list[(i + 1) % Math.max(list.length, 1)]?.id || "",
      src,
      playing,
    };
  }, [i, list, src, playing]);
  useEffect(() => {
    // Any reel change (jump, auto-advance, topic filter, search) resets still motion.
    const frame = requestAnimationFrame(() => {
      tick(0);
      setStillSeekProgress(0);
      setStillRestartKey(0);
    });
    row.current?.scrollIntoView({ block: "nearest" });
    return () => cancelAnimationFrame(frame);
  }, [r?.id]);
  useEffect(() => {
    const v = video.current;
    if (!playing || !r) {
      v?.pause();
      return;
    }
    if (v) {
      v.defaultPlaybackRate = 0.5;
      v.playbackRate = 0.5;
      v.preservesPitch = true;
      v.play().catch(() => {
        if (video.current === v && v.paused && !v.error) pause(true);
      });
    }
    let advancing = false;
    const timer = setInterval(() => {
      if (document.hidden) return;
      if (v && !v.error) {
        tick(v.currentTime);
        return;
      }
      tick((t) => {
        const state = advanceAt.current;
        const result = stepNoVideoDwell({
          src: state.src,
          advancing,
          listLen: state.listLen,
          nextId: state.nextId,
          time: t,
          duration,
        });
        advancing = result.advancing;
        if (result.action === "advance") {
          queueMicrotask(() => {
            const { nextId } = advanceAt.current;
            if (!nextId) return;
            // Clear seek so the next still's Ken Burns starts at the beginning.
            setStillSeekProgress(0);
            setStillRestartKey(0);
            select(nextId);
            tick(0);
            pause(false);
            show("");
          });
        } else if (result.action === "loop") {
          queueMicrotask(() => {
            setStillSeekProgress(0);
            // Remount StillKenBurns so CSS animation restarts on the same reel.
            setStillRestartKey((key) => key + 1);
          });
        }
        return result.time;
      });
    }, 100);
    return () => {
      clearInterval(timer);
      if (v && !v.isConnected) v.pause();
    };
  }, [playing, r, src, duration]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (
        modal ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        jump(i + (e.key === "ArrowUp" ? -1 : 1));
      }
      if (e.key === " " && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        pause(!paused);
      }
      if (e.key === "/") {
        e.preventDefault();
        show("search");
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  const topics = [...new Set(items.map((x) => x.topic))];
  const activePill = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!modal)
      activePill.current?.scrollIntoView({
        block: "nearest",
        inline: "nearest",
      });
  }, [topic, modal]);
  const segments = (
    <div className="segments" role="group" aria-label="Browse segments">
      {query && (
        <button
          className="queryChip"
          onClick={() => search("")}
          aria-label="Clear search"
        >
          <span>{query}</span>
          <X size={14} />
        </button>
      )}
      {member.topics.length > 0 && (
        <button
          aria-pressed={forYou && !topic}
          onClick={() => {
            setForYou(true);
            filter("");
            select("");
            search("");
            tick(0);
          }}
        >
          For you
        </button>
      )}
      {["", ...topics].map((t) => (
        <button
          key={t}
          aria-pressed={!forYou && t === topic}
          ref={!forYou && t === topic ? activePill : null}
          onClick={() => {
            setForYou(false);
            filter(t);
            select("");
            search("");
            tick(0);
          }}
        >
          {t || "All"}
        </button>
      ))}
    </div>
  );
  const options = (
    <>
      <option value="">All segments</option>
      {topics.map((t) => (
        <option key={t}>{t}</option>
      ))}
    </>
  );
  const queue = (
    <div className="queue">
      {list.map((a, n) => (
        <button
          className={"row " + (n === i ? "selected" : "")}
          key={a.id}
          ref={n === i && !modal ? row : null}
          aria-current={n === i ? "true" : undefined}
          onClick={() => jump(n)}
        >
          <span className="thumb">
            <Art item={a} />
            {n === i && (
              <span className={"eq " + (playing ? "" : "still")}>
                <b />
                <b />
                <b />
                <b />
              </span>
            )}
          </span>
          <span className="meta">
            <small>{a.topic}</small>
            <strong>{a.title}</strong>
          </span>
          <span className="length">{clock(a.duration)}</span>
        </button>
      ))}
    </div>
  );
  return (
    <>
      <header>
        <Brand />
        <nav>
          {[false, true].map((x) => (
            <button
              key={String(x)}
              aria-pressed={tab === x}
              onClick={() => {
                view(x);
                reset();
              }}
            >
              {x ? <Bookmark /> : <Clapperboard />}
              {x ? "Saved" : "Feed"}
            </button>
          ))}
        </nav>
        <div className="tools">
          <button
            className="search"
            aria-label="Search"
            onClick={() => show("search")}
          >
            <Search />
            <span>Search reels</span>
            <kbd>/</kbd>
          </button>
          <button
            className="icon tourInfo"
            aria-label="How Snap Snacks works"
            onClick={() => {
              setMenu(false);
              show("tour");
              onReplay();
            }}
          >
            <Info />
          </button>
          <div className="profileMenu">
            <button
              className="avatar"
              aria-label="Profile menu"
              aria-expanded={menu}
              onClick={() => setMenu((open) => !open)}
            >
              {(member.display_name || "IA")
                .split(" ")
                .map((part) => part[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </button>
            {menu && (
              <div className="profileCard" role="menu">
                <strong>{member.display_name || "Team member"}</strong>
                {member.role === "viewer" && (
                  <button
                    role="menuitem"
                    onClick={() => {
                      setMenu(false);
                      show("tour");
                      onReplay();
                    }}
                  >
                    <UserRound size={16} />
                    Replay tour
                  </button>
                )}
                {!db && (
                  <button
                    role="menuitem"
                    onClick={() => {
                      onMember(resetPreviewOnboarding());
                      setMenu(false);
                      show("tour");
                      onReplay();
                    }}
                  >
                    Reset preview tour
                  </button>
                )}
                {db && (
                  <button role="menuitem" onClick={() => db?.auth.signOut()}>
                    <LogOut size={16} />
                    Sign out
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
      <div className="segmentBar">{segments}</div>
      <main className="feed">
        {r ? (
          <div
            className="stage"
            onWheel={(e) => {
              if (Math.abs(e.deltaY) < 10) return;
              const now = Date.now();
              if (now - wheel.current > 380) jump(i + Math.sign(e.deltaY));
              wheel.current = now;
            }}
            onTouchStart={(e) => (touch.current = e.touches[0].clientY)}
            onTouchEnd={(e) => {
              const d = touch.current - e.changedTouches[0].clientY;
              if (Math.abs(d) > 40) jump(i + Math.sign(d));
            }}
          >
            <div className="clipWarm" aria-hidden hidden>
              {warm
                .filter((id) => id !== movie)
                .map((id) =>
                  clips[id] ? (
                    <video
                      key={id}
                      src={clips[id]}
                      preload="auto"
                      muted
                      playsInline
                      tabIndex={-1}
                      disablePictureInPicture
                      disableRemotePlayback
                      onPlay={(e) => e.currentTarget.pause()}
                    />
                  ) : null,
                )}
            </div>
            <article key={r.id}>
              <Art item={r} />
              {src && (
                <video
                  key={src}
                  className="reelVideo"
                  disablePictureInPicture
                  onPlaying={(e) => {
                    e.currentTarget.dataset.shown = "true";
                  }}
                  loop={list.length === 1}
                  onLoadedMetadata={(e) => {
                    const el = e.currentTarget;
                    el.defaultPlaybackRate = 0.5;
                    el.playbackRate = 0.5;
                    el.preservesPitch = true;
                    const seconds = el.duration;
                    if (Number.isFinite(seconds) && seconds > 0)
                      setMetadata({ url: src, seconds });
                  }}
                  onPlay={(e) => {
                    const el = e.currentTarget;
                    el.defaultPlaybackRate = 0.5;
                    el.playbackRate = 0.5;
                    el.preservesPitch = true;
                  }}
                  onEnded={() => {
                    if (playing && list.length > 1) jump((i + 1) % list.length);
                  }}
                  muted={muted}
                  playsInline
                  preload="auto"
                  ref={video}
                  onError={() => {
                    if (movie) setClips((prev) => ({ ...prev, [movie]: "" }));
                  }}
                  src={src}
                  poster={r.clip ? "/story/reel-" + r.clip + ".jpg" : undefined}
                />
              )}
              {!src && stillSrc && (
                <StillKenBurns
                  key={r.id + ":" + stillRestartKey}
                  id={r.id}
                  src={stillSrc}
                  duration={duration}
                  playing={playing}
                  seekProgress={stillSeekProgress}
                  restartKey={stillRestartKey}
                  onError={() => {
                    if (stillId)
                      setStills((prev) => ({ ...prev, [stillId]: "" }));
                  }}
                />
              )}
              <button
                className="surface"
                aria-label={paused ? "Play" : "Pause"}
                onClick={() => pause(!paused)}
              >
              </button>
              <div className="overlay">
                <div className="top">
                  <span className="count">
                    {i + 1} / {list.length}
                  </span>
                  {!db && r.id.startsWith("sample") && (
                    <span className="sample">Sample</span>
                  )}
                  {paused && (
                    <span className="snPaused" aria-hidden>
                      <Play fill="white" />
                    </span>
                  )}
                </div>
                {i === 0 && list.length > 1 && (
                  <span className="swipe">
                    <ChevronUp size={15} />
                    Swipe up for more
                  </span>
                )}
                <ReelStory item={r} progress={time / duration} />
                <aside className="rfRail" aria-label="Reel actions">
                  <button
                    type="button"
                    className={"rfRailBtn" + (heartOn ? " on" : "")}
                    aria-pressed={heartOn}
                    aria-label={heartOn ? "Unlike" : "Like"}
                    onClick={toggleLike}
                  >
                    <span className="rfRailIcon" aria-hidden>
                      <Heart size={22} fill={heartOn ? "currentColor" : "none"} />
                    </span>
                    <span>Like</span>
                  </button>
                  <Discussion
                    title={r.title}
                    key={r.id}
                    reel={r.id}
                    user={user}
                    layout="rail"
                    open={modal === "comments"}
                    onOpen={() => show("comments")}
                    onClose={() => show("")}
                  />
                  <button
                    type="button"
                    className={"rfRailBtn" + (pinned ? " on" : "")}
                    aria-pressed={Boolean(pinned)}
                    aria-label={
                      pinned
                        ? "Unmark heard this before"
                        : "Heard this before"
                    }
                    onClick={toggle}
                  >
                    <span className="rfRailIcon" aria-hidden>
                      <Ear size={22} />
                    </span>
                    <span>Heard this before</span>
                  </button>
                </aside>
                <div className="copy">
                  <p className="rfSub">
                    {r.study.trim() || r.topic.trim() || "Insight"}
                  </p>
                  <button
                    className="detail rfCta"
                    onClick={() => show("detail")}
                  >
                    View insight <ArrowRight size={16} />
                  </button>
                </div>
                <div className="transport">
                  {movie &&
                    (src ? (
                      <button
                        aria-label={muted ? "Unmute" : "Mute"}
                        onClick={() => mute(!muted)}
                      >
                        {muted ? <VolumeX /> : <Volume2 />}
                      </button>
                    ) : (
                      <small style={{ color: "white" }}>
                        {movie in clips ? "Unavailable" : "Loading…"}
                      </small>
                    ))}
                  <button
                    aria-label={paused ? "Resume playback" : "Pause playback"}
                    onClick={() => pause(!paused)}
                  >
                    {paused ? <Play fill="white" /> : <Pause fill="white" />}
                  </button>
                  <input
                    type="range"
                    aria-label="Seek"
                    max={duration}
                    value={time}
                    step=".01"
                    style={{
                      background:
                        "linear-gradient(to right,white " +
                        (time / duration) * 100 +
                        "%,#ffffff50 0)",
                    }}
                    onChange={(e) => {
                      const n = +e.target.value;
                      tick(n);
                      if (video.current) video.current.currentTime = n;
                      else if (stillSrc) {
                        setStillSeekProgress(
                          duration > 0 ? Math.min(1, Math.max(0, n / duration)) : 0,
                        );
                      }
                    }}
                  />
                  <span>
                    {clock(time)} / {clock(duration)}
                  </span>
                </div>
              </div>
            </article>
            <div className="arrows">
              <button
                disabled={!i}
                aria-label="Previous reel"
                onClick={() => jump(i - 1)}
              >
                <ChevronUp />
              </button>
              <button
                disabled={i === list.length - 1}
                aria-label="Next reel"
                onClick={() => jump(i + 1)}
              >
                <ChevronDown />
              </button>
            </div>
          </div>
        ) : (
          <div className="empty">
            <Bookmark />
            <h2>
              {query || topic
                ? "No matching reels"
                : tab
                  ? "No saved reels yet"
                  : "No reels yet"}
            </h2>
            <p>
              {query || topic
                ? "Try a different topic or search."
                : tab
                  ? "Use the bookmark on any reel to save it here."
                  : "Published research will appear here."}
            </p>
            <button
              className="primary"
              onClick={() => {
                reset();
                view(false);
              }}
            >
              Back to feed
            </button>
          </div>
        )}
      </main>
      {modal === "tour" && (
        <ViewerTour
          items={items}
          initial={topic || member.topics[0] || ""}
          saved={saved}
          finish={completeTour}
        />
      )}
      {modal && modal !== "tour" && modal !== "comments" && (
        <Modal close={() => show("")}>
          {modal === "detail" && r ? (
            <>
              <small>{r.topic}</small>
              <h2>{r.title}</h2>
              <p className="evidence">{r.detail}</p>
              <div className="source">
                <BookOpen />
                {r.study}
              </div>
              <button className="primary" onClick={toggle}>
                {pinned ? <Check /> : <Bookmark />}
                {pinned ? "Saved · Remove" : "Save reel"}
              </button>
            </>
          ) : (
            <>
              <h2>Search reels</h2>
              <input
                autoFocus={modal === "search"}
                type="search"
                placeholder="Search by title, study or keyword"
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  select("");
                }}
              />
              <select
                aria-label="Filter segments"
                value={topic}
                onChange={(e) => {
                  filter(e.target.value);
                  select("");
                }}
              >
                {options}
              </select>
              {(query || topic) && (
                <button className="clear" onClick={reset}>
                  <RotateCcw size={14} />
                  Clear filters
                </button>
              )}
              {list.length ? queue : <p>No matching reels</p>}
            </>
          )}
        </Modal>
      )}
    </>
  );
}
