import { FEED_PATH } from "@/app-paths.ts";
import { DIVISION_HOME_PATH } from "@/lib/divisions.ts";
import { isNativePlatform } from "@/lib/native";
import { nativeViewerHomePath } from "@/lib/native-viewer-gate.ts";

/**
 * Non-admin on Capacitor: join-code onboarding, no desktop team settings.
 * Explore-only chrome applies to everyone on native (including admins).
 */
export function isNativeViewerMode(isAdmin: boolean | null | undefined): boolean {
  return isNativePlatform() && isAdmin !== true;
}

/**
 * Product admin on native. Extra: Analytics link in the profile menu only —
 * no Insights, deck, or creator chrome. Server still gates `/api/admin/*`.
 */
export function isNativeAdminAccess(isAdmin: boolean | null | undefined): boolean {
  return isNativePlatform() && isAdmin === true;
}

/** Set for people who joined through a "share the feed" link: channels are their home. */
export const CHANNEL_HOME_KEY = "repofeed_channel_home";

export function prefersChannelHome(): boolean {
  try {
    return localStorage.getItem(CHANNEL_HOME_KEY) === "1";
  } catch {
    return false;
  }
}

export function setChannelHomePreference(on: boolean): void {
  try {
    if (on) localStorage.setItem(CHANNEL_HOME_KEY, "1");
    else localStorage.removeItem(CHANNEL_HOME_KEY);
  } catch {
    // Private mode or storage disabled: they simply land on the feed next time.
  }
}

/**
 * Home path after sign-in / join:
 * - Native: the viewer feed (join → feed only).
 * - Web channel-home preference: division channels.
 * - Otherwise: Feed.
 */
export function appHomePath(): string {
  if (isNativePlatform()) return nativeViewerHomePath();
  return prefersChannelHome() ? DIVISION_HOME_PATH : FEED_PATH;
}
