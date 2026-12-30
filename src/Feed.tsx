import { App as NativeApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { clipUrl, releaseClipUrls, stillUrl } from "./media";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Search,
  X,
  Clapperboard,
  LogOut,
  RotateCcw,
  UserRound,
  Info,
} from "lucide-react";
import { db, type Snack } from "./data";
import { Brand } from "./Brand";
import { ViewerTour, type TourResult } from "./ViewerTour";
import { resetPreviewOnboarding, type Member } from "./lib/member";
import { useSnapFeedIndex } from "./lib/use-snap-feed-index";
import { FeedSlide } from "./FeedSlide";
import { CaughtUp } from "./CaughtUp";
import { Art } from "./Art";
import { EvidencePanel, EvidenceSheet } from "./EvidencePanel";
import { DeckView } from "./DeckView";
import { SavedPreview } from "./SavedPreview";
import {
  downloadDeckPptx,
  downloadSavedPdf,
  exportCard,
  posterDataUrl,
  type ExportCard,
} from "./lib/export-reel";
import {
  readDeck,
  toggleDeckId,
  writeDeck,
  type DeckState,
} from "./lib/deck";
import "./desktop.css";
import {
  loadLibrary,
  persistHeard,
  persistSave,
  readHeard,
  readSaved,
  writeSavedLocal,
} from "./lib/library";
import { story } from "./lib/reel-story";

/** Neighbours kept mounted so the next snap target is warm mid-gesture. */
const MOUNT_RADIUS = 2;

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
  const [saved, save] = useState<string[]>(() => readSaved(user));
  const [heard, setHeard] = useState<string[]>(() => readHeard(user));
  const [chromeHidden, setChromeHidden] = useState(false);
  const [deck, setDeck] = useState<DeckState>(() => readDeck(user));
  const [deckOpen, setDeckOpen] = useState(false);
  const [deckCards, setDeckCards] = useState<ExportCard[]>([]);
  const [toast, setToast] = useState(false);
  const [savedPreview, setSavedPreview] = useState<ExportCard[] | null>(null);
  const [desk, setDesk] = useState(
    () => matchMedia("(min-width: 831px)").matches,
  );
  const [exporting, setExporting] = useState(false);
  const [insightOpen, setInsightOpen] = useState(false);
  const [tab, view] = useState(false),
    [query, search] = useState(""),
    [menu, setMenu] = useState(false),
    [id, select] = useState(
      () => new URLSearchParams(location.search).get("reel") || "",
    );
  const [modal, show] = useState(() => (touring ? "tour" : "")),
    [paused, pause] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  const row = useRef<HTMLButtonElement>(null);
  const list = items.filter(
    (r) =>
      (!tab || saved.includes(r.id)) &&
      [r.title, r.topic, r.study, r.detail]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  // Caught-up card sits at index === list.length (when there is more than one reel).
  const maxIndex = list.length > 1 ? list.length : Math.max(list.length - 1, 0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { activeIdx, setActiveIdx, scrollingRef, scrollTo, activeRef } =
    useSnapFeedIndex(scrollerRef, maxIndex);
  const onCaughtUp = list.length > 1 && activeIdx >= list.length;
  const i = onCaughtUp
    ? Math.max(0, list.length - 1)
    : Math.min(activeIdx, Math.max(list.length - 1, 0));
  const r = list[i];
  const pinned = Boolean(r && saved.includes(r.id));

  const jump = useCallback(
    (n: number, behavior: ScrollBehavior = "smooth") => {
      if (!list.length) return;
      const clamped = Math.max(0, Math.min(maxIndex, n));
      pause(false);
      show("");
      setChromeHidden(false);
      scrollTo(clamped, behavior);
      if (clamped < list.length && list[clamped]) select(list[clamped].id);
    },
    [list, maxIndex, scrollTo],
  );

  const reset = useCallback(() => {
    search("");
    select("");
    scrollTo(0, "auto");
    setActiveIdx(0);
  }, [scrollTo, setActiveIdx]);

  async function completeTour(result?: TourResult) {
    if (result) {
      writeSavedLocal(user, result.saved);
      save(result.saved);
      view(false);
      search("");
      select(result.id);
      pause(false);
      const idx = Math.max(
        0,
        items.findIndex((x) => x.id === result.id),
      );
      requestAnimationFrame(() => jump(idx, "auto"));
    }
    await onTourFinish(result);
    show(result?.destination ?? "");
  }
  function toggle() {
    if (!r) return;
    const on = !pinned;
    void persistSave(user, r.id, on).then(save);
  }
  function toggleHeard(reelId: string) {
    const on = !heard.includes(reelId);
    void persistHeard(user, reelId, on).then(setHeard);
  }
  useEffect(() => {
    let alive = true;
    void loadLibrary(user).then((lib) => {
      if (!alive) return;
      save(lib.saved);
      setHeard(lib.heard);
    });
    return () => {
      alive = false;
    };
  }, [user]);
  useEffect(() => {
    const mq = matchMedia("(min-width: 831px)");
    const sync = () => setDesk(mq.matches);
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", sync);
      return () => mq.removeEventListener("change", sync);
    }
  }, []);
  useEffect(() => {
    if (paused || modal || tab || desk) return;
    const timer = window.setTimeout(() => setChromeHidden(true), 2200);
    return () => window.clearTimeout(timer);
  }, [paused, modal, tab, activeIdx, desk]);
  const [clips, setClips] = useState<Record<string, string>>({});
  const [stills, setStills] = useState<Record<string, string>>({});
  /** Session-only likes — not persisted (no server like). */
  const [liked, setLiked] = useState<Record<string, true>>({});
  function toggleLike(reelId: string) {
    setLiked((prev) => {
      const next = { ...prev };
      if (next[reelId]) delete next[reelId];
      else next[reelId] = true;
      return next;
    });
  }

  // Warm media for the active slide ± mount radius.
  const warmStart = Math.max(0, activeIdx - MOUNT_RADIUS);
  const warmEnd = Math.min(list.length, activeIdx + MOUNT_RADIUS + 1);
  const warm = list
    .slice(warmStart, warmEnd)
    .filter((item) => item.media)
    .map((item) => item.id);
  const warmStills = list
    .slice(warmStart, warmEnd)
    .filter((item) => item.image_path && !item.media)
    .map((item) => item.id);
  const warmKey = warm.join("|");
  const warmStillKey = warmStills
    .map((id) => {
      const path = list.find((item) => item.id === id)?.image_path ?? "";
      return id + "=" + path;
    })
    .join("|");
  useEffect(() => {
    let alive = true;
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
      if (!alive) return;
      setClips((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
    });
    void Promise.all(
      stillEntries.map(async ({ id, path }) => {
        try {
          if (path.startsWith("/")) return [id, path] as const;
          const url = await stillUrl(id);
          return [id, url] as const;
        } catch {
          return [id, ""] as const;
        }
      }),
    ).then((entries) => {
      if (!alive) return;
      setStills((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
    });
    return () => {
      alive = false;
    };
  }, [warmKey, warmStillKey]);

  const listKey = list.map((item) => item.id).join("|");
  const [lastListKey, setLastListKey] = useState(listKey);
  if (listKey !== lastListKey) {
    setLastListKey(listKey);
    if (!id) setActiveIdx(0);
  }

  // When the snap index settles, mirror it into `id` — but mark the update so the
  // deep-link effect does not fight the scroller (that caused 0↔1 flip-flop).
  const syncFromScroll = useRef(false);
  useEffect(() => {
    if (onCaughtUp || !list[activeIdx]) return;
    const next = list[activeIdx].id;
    row.current?.scrollIntoView({ block: "nearest" });
    if (next === id) return;
    syncFromScroll.current = true;
    queueMicrotask(() => {
      select(next);
      // Clear after the deep-link effect has had a chance to see the flag.
      queueMicrotask(() => {
        syncFromScroll.current = false;
      });
    });
  }, [activeIdx, listKey, onCaughtUp, id, list]);

  // Deep link / external `id` changes only — never re-scroll when we just wrote `id` from snap.
  useEffect(() => {
    if (syncFromScroll.current || scrollingRef.current) return;
    // Caught-up sits past the last reel; the last reel id must not pull scroll back.
    if (activeRef.current >= list.length) return;
    if (!id || !list.length) return;
    const idx = list.findIndex((item) => item.id === id);
    if (idx < 0) return;
    if (activeRef.current === idx) return;
    const el = scrollerRef.current;
    if (!el || el.clientHeight < 1) return;
    const target = idx * el.clientHeight;
    // Already on the right slide — don't touch scrollTop (resets fight snap).
    if (Math.abs(el.scrollTop - target) < 2) {
      setActiveIdx(idx);
      return;
    }
    requestAnimationFrame(() => {
      if (syncFromScroll.current || scrollingRef.current) return;
      el.scrollTop = target;
      setActiveIdx(idx);
    });
  }, [id, listKey, setActiveIdx, activeRef, list, scrollingRef]);

  // Reset snap position when filters clear the deep link.
  useEffect(() => {
    if (id) return;
    const el = scrollerRef.current;
    if (!el) return;
    if (typeof el.scrollTo === "function") el.scrollTo({ top: 0 });
    else el.scrollTop = 0;
  }, [listKey, id]);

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
      if (query) {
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
  }, [modal, query, tab, reset]);

  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (
        modal ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        jump(activeRef.current + 1);
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        jump(activeRef.current - 1);
      }
      if (e.key === " " && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        pause((p) => !p);
      }
      if (e.key === "/") {
        e.preventDefault();
        show("search");
      }
      if ((e.key === "s" || e.key === "S") && r) {
        e.preventDefault();
        toggle();
      }
      if ((e.key === "c" || e.key === "C") && r) {
        e.preventDefault();
        if (desk) {
          document
            .querySelector<HTMLTextAreaElement>(".evidencePanel textarea")
            ?.focus();
        } else show("comments");
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  async function stillFor(item: Snack) {
    const still =
      item.image_path && !item.media
        ? item.image_path.startsWith("/")
          ? item.image_path
          : stills[item.id] ?? ""
        : "";
    return posterDataUrl({
      stillSrc: still,
      clipSrc: item.media ? clips[item.id] : "",
      posterSrc: item.clip ? "/story/reel-" + item.clip + ".jpg" : "",
    });
  }
  function saveDeck(next: DeckState) {
    setDeck(next);
    writeDeck(user, next);
  }
  function toggleDeck() {
    if (!r) return;
    const adding = !deck.ids.includes(r.id);
    saveDeck(toggleDeckId(deck, r.id));
    setToast(adding);
  }
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(false), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);
  async function cardsFor(ids: string[]) {
    const cards: ExportCard[] = [];
    for (const id of ids) {
      const item = items.find((row) => row.id === id);
      if (item) cards.push(exportCard(item, await stillFor(item)));
    }
    return cards;
  }
  async function openDeck() {
    setMenu(false);
    setToast(false);
    setDeckCards(await cardsFor(deck.ids));
    setDeckOpen(true);
  }
  async function exportDeck() {
    if (!deck.ids.length || exporting) return;
    setExporting(true);
    try {
      const cards = await cardsFor(deck.ids);
      setDeckCards(cards);
      await downloadDeckPptx(deck.title, cards);
    } finally {
      setExporting(false);
    }
  }
  async function previewSaved() {
    const savedItems = items.filter((item) => saved.includes(item.id));
    if (!savedItems.length || exporting) return;
    setExporting(true);
    try {
      const cards: ExportCard[] = [];
      for (const item of savedItems) {
        cards.push(exportCard(item, await stillFor(item)));
      }
      setSavedPreview(cards);
    } finally {
      setExporting(false);
    }
  }
  async function exportSaved() {
    if (!savedPreview?.length || exporting) return;
    setExporting(true);
    try {
      await downloadSavedPdf(savedPreview);
    } finally {
      setExporting(false);
    }
  }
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
            {n === i && !onCaughtUp && (
              <span className={"eq " + (paused || modal ? "still" : "")}>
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
      <header
        className={
          chromeHidden && !paused && !modal && !tab ? "chromeHidden" : ""
        }
      >
        <Brand />
        {tab ? <span className="savedMark">Saved</span> : null}
        <nav className="deskNav">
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
            className="deckBtn deskOnly"
            aria-label={"Deck, " + deck.ids.length + " slides"}
            onClick={() => void openDeck()}
          >
            Deck
            {deck.ids.length ? <b className="deckBadge">{deck.ids.length}</b> : null}
          </button>
          <button
            className="search deskOnly"
            aria-label="Search"
            onClick={() => show("search")}
          >
            <Search />
            <span>Search reels</span>
            <kbd>/</kbd>
          </button>
          {tab && saved.length ? (
            <button
              type="button"
              className="exportSaved deskOnly"
              onClick={() => void previewSaved()}
              disabled={exporting}
            >
              {exporting ? "Preparing PDF…" : "PDF of saved"}
            </button>
          ) : null}
          <button
            className="icon tourInfo deskOnly"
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
                <div className="mobileMenu">
                  <button
                    role="menuitem"
                    onClick={() => {
                      view(false);
                      reset();
                      setMenu(false);
                    }}
                  >
                    Feed
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => {
                      view(true);
                      reset();
                      setMenu(false);
                    }}
                  >
                    Saved
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => {
                      setMenu(false);
                      show("search");
                    }}
                  >
                    Search
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => void openDeck()}
                  >
                    Deck{deck.ids.length ? " · " + deck.ids.length : ""}
                  </button>
                  <button
                    role="menuitem"
                    aria-label="How Snap Snacks works"
                    onClick={() => {
                      setMenu(false);
                      show("tour");
                      onReplay();
                    }}
                  >
                    How it works
                  </button>
                  {tab && saved.length ? (
                    <button
                      role="menuitem"
                      disabled={exporting}
                      onClick={() => {
                        setMenu(false);
                        void previewSaved();
                      }}
                    >
                      {exporting ? "Preparing PDF…" : "PDF of saved"}
                    </button>
                  ) : null}
                </div>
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
      <main
        className={
          "feed" +
          (desk ? " deskFeed" : "") +
          (chromeHidden && !paused && !modal && !tab ? " chromeHidden" : "")
        }
      >
        {list.length ? (
          <>
          <div className="stage snapStage">
            <div
              ref={scrollerRef}
              className="snapFeed"
              aria-label="Reel feed. Swipe or use arrow keys to move."
            >
              {list.map((item, n) => {
                const mounted = Math.abs(n - activeIdx) <= MOUNT_RADIUS;
                const clip =
                  item.media
                    ? clips[item.id] ?? ""
                    : item.clip
                      ? "/story/reel-" + item.clip + ".mp4"
                      : "";
                const still =
                  !item.media && item.image_path
                    ? item.image_path.startsWith("/")
                      ? item.image_path
                      : stills[item.id] ?? ""
                    : "";
                return (
                  <div key={item.id} className="snapSlide">
                    {mounted ? (
                      <FeedSlide
                        item={item}
                        index={n}
                        total={list.length}
                        active={n === activeIdx && !modal}
                        sample={!db && item.id.startsWith("sample")}
                        src={clip}
                        stillSrc={still}
                        liked={Boolean(liked[item.id])}
                        onToggleLike={() => toggleLike(item.id)}
                        saved={saved.includes(item.id)}
                        onToggleSave={() => {
                          const on = !saved.includes(item.id);
                          void persistSave(user, item.id, on).then(save);
                        }}
                        heard={heard.includes(item.id)}
                        onToggleHeard={() => toggleHeard(item.id)}
                        commentsOpen={modal === "comments" && n === activeIdx}
                        onCloseComments={() => show("")}
                        user={user}
                        onOpenDetail={() => {
                          if (n !== activeIdx) jump(n, "auto");
                          setInsightOpen(false);
                          if (desk) {
                            document
                              .querySelector(".evidencePanel")
                              ?.scrollIntoView({ block: "nearest" });
                          } else show("detail");
                        }}
                        onOpenComments={() => {
                          if (n !== activeIdx) jump(n, "auto");
                          if (desk) {
                            document
                              .querySelector<HTMLTextAreaElement>(
                                ".evidencePanel textarea",
                              )
                              ?.focus();
                          } else show("comments");
                        }}
                        onEnded={() => {
                          // Ignore auto-advance mid-gesture or if user already moved on.
                          if (scrollingRef.current || activeRef.current !== n)
                            return;
                          jump(n + 1);
                        }}
                        globalPaused={paused}
                        onTogglePause={() => {
                          setChromeHidden(false);
                          pause((p) => !p);
                        }}
                        onRevealChrome={() => setChromeHidden(false)}
                        onHold={(holding) => pause(holding)}
                      />
                    ) : (
                      <div className="snapPlaceholder" aria-hidden />
                    )}
                  </div>
                );
              })}
              {list.length > 1 ? (
                <div className="snapSlide">
                  <CaughtUp
                    total={list.length}
                    onRestart={() => jump(0)}
                  />
                </div>
              ) : null}
            </div>
            <div className="arrows">
              <button
                disabled={activeIdx <= 0}
                aria-label="Previous reel"
                onClick={() => jump(activeIdx - 1)}
              >
                <ChevronUp />
              </button>
              <button
                disabled={activeIdx >= maxIndex}
                aria-label="Next reel"
                onClick={() => jump(activeIdx + 1)}
              >
                <ChevronDown />
              </button>
            </div>
          </div>
          {r ? (
            <EvidencePanel
              item={r}
              user={user}
              saved={pinned}
              onSave={toggle}
              onExport={toggleDeck}
              inDeck={deck.ids.includes(r.id)}
            />
          ) : null}
          </>
        ) : (
          <div className="empty">
            <Bookmark />
            <h2>
              {query
                ? "No matching reels"
                : tab
                  ? "No saved reels yet"
                  : "No reels yet"}
            </h2>
            <p>
              {query
                ? "Try a different search."
                : tab
                  ? "Tap Save on any reel to keep it here."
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
        <ViewerTour items={items} saved={saved} finish={completeTour} />
      )}
      {modal === "detail" && r ? (
        <EvidenceSheet
          item={r}
          expanded={insightOpen}
          onExpand={() => setInsightOpen((open) => !open)}
          onExport={toggleDeck}
          inDeck={deck.ids.includes(r.id)}
          close={() => show("")}
        />
      ) : null}
      {modal && modal !== "tour" && modal !== "comments" && modal !== "detail" && (
        <Modal close={() => show("")}>
          {(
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
              {query ? (
                <button className="clear" onClick={reset}>
                  <RotateCcw size={14} />
                  Clear search
                </button>
              ) : null}
              {list.length ? queue : <p>No matching reels</p>}
            </>
          )}
        </Modal>
      )}
      {toast ? (
        <div className="deckToast" role="status">
          <span>Added to deck</span>
          <button type="button" onClick={() => void openDeck()}>
            View deck
          </button>
        </div>
      ) : null}
      {deckOpen ? (
        <DeckView
          deck={deck}
          cards={deckCards}
          exporting={exporting}
          onChange={(next) => {
            saveDeck(next);
            setDeckCards((cards) =>
              next.ids
                .map((id) => cards.find((card) => card.id === id))
                .filter((card): card is ExportCard => Boolean(card)),
            );
          }}
          onExport={() => void exportDeck()}
          close={() => setDeckOpen(false)}
        />
      ) : null}
      {savedPreview ? (
        <SavedPreview
          cards={savedPreview}
          exporting={exporting}
          onExport={() => void exportSaved()}
          close={() => setSavedPreview(null)}
        />
      ) : null}
    </>
  );
}
