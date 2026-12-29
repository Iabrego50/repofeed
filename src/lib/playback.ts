/** Half-speed reel playback (50%). Re-applied on metadata/play so the browser cannot reset it. */
export const REEL_PLAYBACK_RATE = 0.5;

/** Keep audio pitch natural when slowing the clip. */
export function applyHalfSpeed(video: HTMLVideoElement) {
  video.defaultPlaybackRate = REEL_PLAYBACK_RATE;
  video.playbackRate = REEL_PLAYBACK_RATE;
  video.preservesPitch = true;
  const legacy = video as HTMLVideoElement & {
    mozPreservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
  };
  if ("mozPreservesPitch" in legacy) legacy.mozPreservesPitch = true;
  if ("webkitPreservesPitch" in legacy) legacy.webkitPreservesPitch = true;
}
