import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import ExportDialog from "@/components/reel/export-dialog.tsx";
import type { ReelData } from "@/lib/reel/painter.ts";
import { getSessionId, track } from "@/lib/analytics";
import type { FeedReel } from "../_lib/types.ts";
import { useFeedActions } from "../_lib/use-feed-data.ts";
import { useFeedMode } from "../_lib/feed-mode.ts";
import { useFeedOrder } from "../_lib/use-feed-order.ts";
import { useSnapFeedIndex } from "../_lib/use-snap-feed-index.ts";
import { useIsDesktop } from "@/hooks/use-is-desktop.ts";
import CaughtUp from "./caught-up.tsx";
import FeedSlide from "./feed-slide.tsx";
import ReelPanel, { type PanelTab } from "./reel-panel.tsx";

/** How many neighbours to keep mounted so the next snap target is warm before the gesture. */
const MOUNT_RADIUS = 2;

/** Snap-scrolling reel feed with a discussion/evidence panel. Shared by members and share links. */
export default function ReelFeed({
  reels: rawReels,
  deepLink,
  toolbar,
  empty,
  resetKey,
  jumpKey = 0,
  asideFooter,
}: {
  reels: FeedReel[] | undefined;
  deepLink: string | null;
  /** Bump to jump to `deepLink` again, e.g. picking the same search result twice. */
  jumpKey?: number;
  toolbar?: ReactNode;
  empty: ReactNode;
  /** Changing this scrolls back to the top (e.g. switching Saved ↔ All). */
  resetKey?: string;
  /** Optional controls under the desktop discussion/evidence panel (e.g. Generate PowerPoint). */
  asideFooter?: ReactNode;
}) {
  const { ordered: reels, fresh } = useFeedOrder(rawReels, resetKey);
  const mode = useFeedMode();
  const { recordView } = useFeedActions();
  const feedOpenSent = useRef(false);
  const openedReels = useRef(new Set<string>());
  const scrollerRef = useRef<HTMLDivElement>(null);
  // Caught-up card sits at index === reels.length.
  const maxIndex = reels?.length ?? 0;
  const { activeIdx, setActiveIdx, scrollingRef, scrollTo, activeRef } = useSnapFeedIndex(
    scrollerRef,
    maxIndex,
  );
  const [panel, setPanel] = useState<PanelTab | null>(null);
  const [desktopTab, setDesktopTab] = useState<PanelTab>("discussion");
  const [desktopAsideOpen, setDesktopAsideOpen] = useState(false);
  const [exporting, setExporting] = useState<ReelData | null>(null);
  const isDesktop = useIsDesktop();
  const deepLinkHandled = useRef<string | null>(null);
  const [lastReset, setLastReset] = useState(resetKey);

  if (resetKey !== lastReset) {
    setLastReset(resetKey);
    setActiveIdx(0);
  }

  // Scroll back to the top when the feed scope changes.
  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: 0 });
  }, [resetKey]);

  // Deep link: jump to ?reel=<id> once it's loaded.
  useEffect(() => {
    const jump = `${deepLink}:${jumpKey}`;
    if (!reels || !deepLink || deepLinkHandled.current === jump) return;
    const i = reels.findIndex((r) => r._id === deepLink);
    if (i < 0) return;
    deepLinkHandled.current = jump;
    requestAnimationFrame(() => {
      const el = scrollerRef.current;
      if (el) el.scrollTop = i * el.clientHeight;
      setActiveIdx(i);
    });
  }, [reels, deepLink, jumpKey, setActiveIdx]);

  // Keyboard: arrows and j/k move between reels.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (document.querySelector("[role=dialog]")) return;
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        scrollTo(activeRef.current + 1);
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        scrollTo(activeRef.current - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [scrollTo, activeRef]);

  const activeReel = reels?.[Math.min(activeIdx, (reels?.length ?? 1) - 1)];
  const onCaughtUp = Boolean(reels && activeIdx >= reels.length);

  const quietRecordView = useCallback(
    (reelId: string, completed: boolean) => {
      // Don't prompt guests for a name just to record a view.
      if (mode.kind === "share") return;
      void recordView(reelId, completed, getSessionId()).catch(() => undefined);
    },
    [mode, recordView],
  );

  // Share recipients get the discussion/evidence panel; feed-only stakeholders get Evidence ONLY (read-only).
  // Export stays member-only.
  const showPanels = mode.kind === "member" || (mode.kind === "share" && !mode.feedOnly);
  const showEvidenceOnly = mode.kind === "share" && mode.feedOnly;
  const canExport = mode.kind === "member";

  useEffect(() => {
    if (!reels || reels.length === 0 || feedOpenSent.current) return;
    feedOpenSent.current = true;
    track("feed_open", { workspaceId: reels[0]?.workspaceId });
  }, [reels]);

  useEffect(() => {
    if (!activeReel || onCaughtUp) return;
    quietRecordView(activeReel._id, false);
    if (!openedReels.current.has(activeReel._id)) {
      openedReels.current.add(activeReel._id);
      track("reel_open", {
        reelId: activeReel._id,
        workspaceId: activeReel.workspaceId,
      });
    }
    track("scene_view", {
      reelId: activeReel._id,
      workspaceId: activeReel.workspaceId,
    });
    // recordView identity changes every render; key off the visible reel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeReel?._id, onCaughtUp]);

  const openPanel = (tab: PanelTab) => {
    // feedOnly stakeholders: allow Evidence AND Discussion (Comments)
    if (showEvidenceOnly && tab !== "evidence" && tab !== "discussion") return;
    if (!showPanels && !showEvidenceOnly) return;
    
    if (tab === "evidence" && activeReel) {
      track("evidence_open", {
        reelId: activeReel._id,
        workspaceId: activeReel.workspaceId,
      });
    }
    
    if (isDesktop) {
      // feedOnly: toggle aside open/closed, switching tabs if already open
      if (showEvidenceOnly) {
        if (desktopAsideOpen && desktopTab === tab) {
          setDesktopAsideOpen(false);
        } else {
          setDesktopTab(tab);
          setDesktopAsideOpen(true);
        }
      } else {
        // Regular mode: always open, just switch tabs
        setDesktopTab(tab);
      }
    } else {
      setPanel(tab);
    }
  };

  return (
    <div className="dark flex h-full min-h-0 bg-[#020617]">
      <div className="relative flex min-w-0 flex-1 flex-col items-center bg-[#020617]">
        {toolbar}

        {reels === undefined ? (
          <div className="flex h-full w-full max-w-[min(100%,calc((100dvh-4rem)*9/16))] items-center p-4">
            <Skeleton className="aspect-[9/16] w-full rounded-2xl bg-slate-800" />
          </div>
        ) : reels.length === 0 ? (
          <div className="flex h-full items-center justify-center px-5">{empty}</div>
        ) : (
          <div
            ref={scrollerRef}
            className="h-full w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain scrollbar-none touch-pan-y"
            aria-label="Scene feed. Use arrow keys or J and K to move."
          >
            {reels.map((r, i) => {
              const mounted = Math.abs(i - activeIdx) <= MOUNT_RADIUS;
              return (
                <div key={r._id} className="h-full w-full snap-start">
                  {mounted ? (
                    <FeedSlide
                      reel={r}
                      active={i === activeIdx}
                      index={i}
                      total={reels.length}
                      onEnded={() => {
                        // Ignore auto-advance if the user is mid-gesture or already moved on.
                        if (scrollingRef.current || activeRef.current !== i) return;
                        quietRecordView(r._id, true);
                        scrollTo(i + 1);
                      }}
                      onOpenPanel={openPanel}
                      onExport={
                        canExport
                          ? () =>
                              setExporting({
                                title: r.title,
                                track: r.track,
                                trackIndex: r.trackIndex,
                                studyTitle: r.studyTitle,
                                scenes: r.scenes || [],
                                footage: r.footage,
                              })
                          : undefined
                      }
                      hideActions={mode.kind === "share" && mode.feedOnly}
                      showEvidenceButton={mode.kind === "share" && mode.feedOnly}
                      showCommentButton={mode.kind === "share" && mode.feedOnly}
                    />
                  ) : (
                    <div className="h-full w-full bg-[#020617]" aria-hidden />
                  )}
                </div>
              );
            })}
            <CaughtUp total={reels.length} watchedNew={fresh.size} onRestart={() => scrollTo(0)} />
          </div>
        )}
      </div>

      <AnimatePresence>
        {(showPanels || (showEvidenceOnly && desktopAsideOpen)) && isDesktop && activeReel && (
          <motion.aside
            key="desktop-aside"
            initial={{ x: 380 }}
            animate={{ x: 0 }}
            exit={{ x: 380 }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="hidden w-[380px] shrink-0 flex-col border-l border-border lg:flex"
          >
            <ReelPanel
              reel={activeReel}
              tab={desktopTab}
              onTab={setDesktopTab}
              onClose={showEvidenceOnly ? () => setDesktopAsideOpen(false) : undefined}
              evidenceOnly={showEvidenceOnly}
              className="min-h-0 w-full flex-1"
            />
            {/* feedOnly stakeholders: no asideFooter (Generate PPT is in top header only) */}
            {!showEvidenceOnly && asideFooter}
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(showPanels || showEvidenceOnly) && !isDesktop && panel && activeReel && (
          <>
            <motion.div
              key="scrim"
              className="fixed inset-0 z-50 bg-black/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setPanel(null)}
            />
            <motion.div
              key="sheet"
              role="dialog"
              aria-modal="true"
              aria-label="Scene discussion and evidence"
              className="fixed inset-x-0 bottom-0 z-50 flex h-[78dvh] flex-col overflow-hidden rounded-t-3xl border-t border-border"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 32, stiffness: 340 }}
            >
              <span aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-border" />
              <ReelPanel reel={activeReel} tab={panel} onTab={setPanel} onClose={() => setPanel(null)} evidenceOnly={showEvidenceOnly} className="min-h-0 flex-1" />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {canExport && <ExportDialog reel={exporting} onClose={() => setExporting(null)} />}
    </div>
  );
}
