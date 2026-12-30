import { useEffect, useRef, useState } from "react";
import { ReelStory } from "./ReelStory";
import Discussion from "./Discussion";
import { StillKenBurns } from "./StillKenBurns";
import { Art } from "./Art";
import type { Snack } from "./data";
import { stepNoVideoDwell } from "./lib/reel-advance";
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  ArrowRight,
  Heart,
  Ear,
  ChevronUp,
} from "lucide-react";

function clock(n: number) {
  const m = Math.floor(n / 60);
  const s = Math.floor(n % 60);
  return m + ":" + String(s).padStart(2, "0");
}

type Props = {
  item: Snack;
  index: number;
  total: number;
  active: boolean;
  sample: boolean;
  src: string;
  stillSrc: string;
  muted: boolean;
  onMute: (v: boolean) => void;
  liked: boolean;
  onToggleLike: () => void;
  saved: boolean;
  onToggleSave: () => void;
  commentsOpen: boolean;
  onOpenComments: () => void;
  onCloseComments: () => void;
  user: string;
  onOpenDetail: () => void;
  /** Called when the slide finishes and should advance the snap scroller. */
  onEnded: () => void;
  globalPaused: boolean;
  onTogglePause: () => void;
};

/**
 * One full-height snap slide. Only the active slide plays; neighbours stay
 * mounted (when in the warm radius) so the next gesture has a warm tree.
 */
export function FeedSlide({
  item,
  index,
  total,
  active,
  sample,
  src,
  stillSrc,
  muted,
  onMute,
  liked,
  onToggleLike,
  saved,
  onToggleSave,
  commentsOpen,
  onOpenComments,
  onCloseComments,
  user,
  onOpenDetail,
  onEnded,
  globalPaused,
  onTogglePause,
}: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [time, tick] = useState(0);
  const [duration, setDuration] = useState(item.duration || 5);
  const [stillSeek, setStillSeek] = useState(0);
  const [stillRestartKey, setStillRestartKey] = useState(0);
  const playing = active && !globalPaused;
  const movie = Boolean(item.media);

  // Reset progress when this slide becomes active again from another reel.
  useEffect(() => {
    if (!active) {
      video.current?.pause();
      return;
    }
    const v = video.current;
    if (v) {
      v.currentTime = 0;
      v.defaultPlaybackRate = 0.5;
      v.playbackRate = 0.5;
      v.preservesPitch = true;
    }
    queueMicrotask(() => {
      tick(0);
      setStillSeek(0);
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
      v.defaultPlaybackRate = 0.5;
      v.playbackRate = 0.5;
      v.preservesPitch = true;
      v.play().catch(() => {});
    }
    let advancing = false;
    const timer = setInterval(() => {
      if (document.hidden) return;
      if (v && !v.error && src) {
        tick(v.currentTime);
        return;
      }
      // Still / no-video dwell clock (only while this slide is active).
      tick((t) => {
        const result = stepNoVideoDwell({
          src,
          advancing,
          listLen: total,
          nextId: total > 1 ? "next" : "",
          time: t,
          duration,
        });
        advancing = result.advancing;
        if (result.action === "advance") {
          queueMicrotask(() => onEnded());
        } else if (result.action === "loop") {
          queueMicrotask(() => {
            setStillSeek(0);
            setStillRestartKey((k) => k + 1);
          });
        }
        return result.time;
      });
    }, 100);
    return () => {
      clearInterval(timer);
      v?.pause();
    };
  }, [playing, src, duration, total, onEnded]);

  return (
    <article className="snapArticle">
      <Art item={item} />
      {src ? (
        <video
          key={src}
          className="reelVideo"
          disablePictureInPicture
          onPlaying={(e) => {
            e.currentTarget.dataset.shown = "true";
          }}
          loop={total === 1}
          onLoadedMetadata={(e) => {
            const el = e.currentTarget;
            el.defaultPlaybackRate = 0.5;
            el.playbackRate = 0.5;
            el.preservesPitch = true;
            const seconds = el.duration;
            if (Number.isFinite(seconds) && seconds > 0) setDuration(seconds);
          }}
          onPlay={(e) => {
            const el = e.currentTarget;
            el.defaultPlaybackRate = 0.5;
            el.playbackRate = 0.5;
            el.preservesPitch = true;
          }}
          onEnded={() => {
            if (playing && total > 1) onEnded();
          }}
          muted={muted}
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
          seekProgress={stillSeek}
          restartKey={stillRestartKey}
          onError={() => {}}
        />
      ) : null}
      <button
        className="surface"
        aria-label={globalPaused ? "Play" : "Pause"}
        onClick={onTogglePause}
      />
      <div className="overlay">
        <div className="top">
          <span className="count">
            {index + 1} / {total}
          </span>
          {sample ? <span className="sample">Sample</span> : null}
          {globalPaused ? (
            <span className="snPaused" aria-hidden>
              <Play fill="white" />
            </span>
          ) : null}
        </div>
        {index === 0 && total > 1 ? (
          <span className="swipe">
            <ChevronUp size={15} />
            Swipe up for more
          </span>
        ) : null}
        <ReelStory
          item={item}
          progress={duration > 0 ? time / duration : 0}
        />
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
            aria-label={
              saved ? "Unmark heard this before" : "Heard this before"
            }
            onClick={onToggleSave}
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
            View insight <ArrowRight size={16} />
          </button>
        </div>
        <div className="transport">
          {movie ? (
            src ? (
              <button
                aria-label={muted ? "Unmute" : "Mute"}
                onClick={() => onMute(!muted)}
              >
                {muted ? <VolumeX /> : <Volume2 />}
              </button>
            ) : (
              <small style={{ color: "white" }}>Loading…</small>
            )
          ) : null}
          <button
            aria-label={globalPaused ? "Resume playback" : "Pause playback"}
            onClick={onTogglePause}
          >
            {globalPaused ? <Play fill="white" /> : <Pause fill="white" />}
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
                (duration > 0 ? (time / duration) * 100 : 0) +
                "%,#ffffff50 0)",
            }}
            onChange={(e) => {
              const n = +e.target.value;
              tick(n);
              if (video.current) video.current.currentTime = n;
              else if (stillSrc) {
                setStillSeek(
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
  );
}
