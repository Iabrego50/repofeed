import { useEffect, useRef, useState } from "react";
import { ReelStory } from "./ReelStory";
import Discussion from "./Discussion";
import { StillKenBurns } from "./StillKenBurns";
import { Art } from "./Art";
import type { Snack } from "./data";
import { stepNoVideoDwell } from "./lib/reel-advance";
import { story } from "./lib/reel-story";
import { PLAYBACK_RATE, readingDuration } from "./lib/reading";
import {
  Bookmark,
  Ear,
  ArrowRight,
  Heart,
  Pause,
  Play,
} from "lucide-react";

type Props = {
  item: Snack;
  index: number;
  total: number;
  active: boolean;
  sample: boolean;
  src: string;
  stillSrc: string;
  liked: boolean;
  onToggleLike: () => void;
  saved: boolean;
  onToggleSave: () => void;
  heard: boolean;
  onToggleHeard: () => void;
  commentsOpen: boolean;
  onOpenComments: () => void;
  onCloseComments: () => void;
  user: string;
  onOpenDetail: () => void;
  onEnded: () => void;
  globalPaused: boolean;
  onTogglePause: () => void;
  onHold: (holding: boolean) => void;
};

/**
 * One full-height snap slide. Only the active slide plays. The reading clock
 * is independent of clip length so insight and quote stay up long enough to read.
 */
export function FeedSlide({
  item,
  index,
  total,
  active,
  sample,
  src,
  stillSrc,
  saved,
  onToggleSave,
  heard,
  onToggleHeard,
  liked,
  onToggleLike,
  commentsOpen,
  onOpenComments,
  onCloseComments,
  user,
  onOpenDetail,
  onEnded,
  globalPaused,
  onTogglePause,
  onHold,
}: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const holdTimer = useRef<number | null>(null);
  const held = useRef(false);
  const [time, tick] = useState(0);
  const [mediaSeconds, setMediaSeconds] = useState(item.duration || 5);
  const [stillRestartKey, setStillRestartKey] = useState(0);
  const hasQuote = Boolean(story(item).quote);
  const duration = readingDuration(mediaSeconds, hasQuote);
  const playing = active && !globalPaused;

  useEffect(() => {
    if (!active) {
      video.current?.pause();
      return;
    }
    const v = video.current;
    if (v) {
      v.currentTime = 0;
      v.defaultPlaybackRate = PLAYBACK_RATE;
      v.playbackRate = PLAYBACK_RATE;
    }
    queueMicrotask(() => {
      tick(0);
      setStillRestartKey(0);
    });
  }, [active, item.id]);

  useEffect(() => {
    const v = video.current;
    if (!playing) {
      v?.pause();
      return;
    }
    if (v) {
      v.defaultPlaybackRate = PLAYBACK_RATE;
      v.playbackRate = PLAYBACK_RATE;
      v.play().catch(() => {});
    }
    let advancing = false;
    const timer = setInterval(() => {
      if (document.hidden) return;
      tick((t) => {
        const result = stepNoVideoDwell(
          {
            src: "",
            advancing,
            listLen: total,
            nextId: total > 1 ? "next" : "",
            time: t,
            duration,
          },
          0.1,
        );
        advancing = result.advancing;
        if (result.action === "advance") queueMicrotask(() => onEnded());
        else if (result.action === "loop") {
          queueMicrotask(() => {
            setStillRestartKey((k) => k + 1);
            if (video.current) {
              video.current.currentTime = 0;
              video.current.play().catch(() => {});
            }
          });
        }
        return result.time;
      });
    }, 100);
    return () => {
      clearInterval(timer);
      v?.pause();
    };
  }, [playing, duration, total, onEnded]);

  function clearHold() {
    if (holdTimer.current != null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  }

  const progress = duration > 0 ? Math.min(1, time / duration) : 0;

  return (
    <article className="snapArticle themeMedia">
      <Art item={item} />
      {src ? (
        <video
          key={src}
          className="reelVideo"
          disablePictureInPicture
          onPlaying={(e) => {
            e.currentTarget.dataset.shown = "true";
          }}
          loop
          onLoadedMetadata={(e) => {
            const el = e.currentTarget;
            el.defaultPlaybackRate = PLAYBACK_RATE;
            el.playbackRate = PLAYBACK_RATE;
            const seconds = el.duration;
            if (Number.isFinite(seconds) && seconds > 0) setMediaSeconds(seconds);
          }}
          muted
          playsInline
          preload="auto"
          ref={video}
          src={src}
          poster={item.clip ? "/story/reel-" + item.clip + ".jpg" : undefined}
        />
      ) : null}
      {!src && stillSrc ? (
        <StillKenBurns
          key={item.id + ":" + stillRestartKey}
          id={item.id}
          src={stillSrc}
          duration={duration}
          playing={playing}
          seekProgress={progress}
          restartKey={stillRestartKey}
          onError={() => {}}
        />
      ) : null}
      <button
        className="surface"
        aria-label={globalPaused ? "Play" : "Pause"}
        onClick={() => {
          if (held.current) {
            held.current = false;
            return;
          }
          onTogglePause();
        }}
        onPointerDown={() => {
          held.current = false;
          clearHold();
          holdTimer.current = window.setTimeout(() => {
            held.current = true;
            onHold(true);
          }, 280);
        }}
        onPointerUp={() => {
          clearHold();
          if (held.current) onHold(false);
        }}
        onPointerCancel={() => {
          clearHold();
          if (held.current) {
            held.current = false;
            onHold(false);
          }
        }}
        onPointerLeave={() => {
          clearHold();
        }}
      />
      <div className="overlay">
        <div
          className="reelProgress"
          role="progressbar"
          aria-label="Reel progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <i style={{ width: progress * 100 + "%" }} />
        </div>
        <div className="top">
          <span className="count">
            {index + 1} / {total}
          </span>
          {sample ? <span className="sample">Sample</span> : null}
          {globalPaused ? (
            <span className="snPaused" aria-hidden>
              <Play fill="currentColor" />
            </span>
          ) : null}
        </div>
        <ReelStory item={item} time={time} duration={duration} />
        <aside className="rfRail" aria-label="Reel actions">
          <button
            type="button"
            className={"rfRailBtn" + (liked ? " on" : "")}
            aria-pressed={liked}
            aria-label={liked ? "Unlike" : "Like"}
            onClick={onToggleLike}
          >
            <span className="rfRailIcon" aria-hidden>
              <Heart size={22} fill={liked ? "currentColor" : "none"} />
            </span>
            <span>Like</span>
          </button>
          <Discussion
            title={item.title}
            reel={item.id}
            user={user}
            layout="rail"
            open={commentsOpen}
            onOpen={onOpenComments}
            onClose={onCloseComments}
          />
          <button
            type="button"
            className={"rfRailBtn" + (saved ? " on" : "")}
            aria-pressed={saved}
            aria-label={saved ? "Remove save" : "Save"}
            onClick={onToggleSave}
          >
            <span className="rfRailIcon" aria-hidden>
              <Bookmark size={22} fill={saved ? "currentColor" : "none"} />
            </span>
            <span>Save</span>
          </button>
          <button
            type="button"
            className={"rfRailBtn" + (heard ? " on" : "")}
            aria-pressed={heard}
            aria-label={heard ? "Undo heard this before" : "Heard this before"}
            onClick={onToggleHeard}
          >
            <span className="rfRailIcon" aria-hidden>
              <Ear size={22} />
            </span>
            <span>Heard this before</span>
          </button>
        </aside>
        <div className="copy">
          <p className="rfSub">
            {item.study.trim() || item.topic.trim() || "Insight"}
          </p>
          <button className="detail rfCta" onClick={onOpenDetail}>
            Read the evidence <ArrowRight size={16} />
          </button>
        </div>
        {globalPaused ? (
          <button
            type="button"
            className="pauseChip"
            aria-label="Resume playback"
            onClick={onTogglePause}
          >
            <Pause size={16} /> Paused
          </button>
        ) : null}
      </div>
    </article>
  );
}
