import { isNativePlatform } from "@/lib/native";
import { FEED_PATH } from "@/app-paths.ts";

/** Paths native viewers may open without being redirected. */
const NATIVE_VIEWER_ALLOWED = new Set([
  "/join",
  "/feed",
  "/signin",
  "/login",
  "/auth",
  "/auth/callback",
  "/auth/confirm",
  "/terms",
  "/privacy",
]);

/**
 * True when this Capacitor session should be treated as viewer-only
 * (join code → feed, nothing else). Web is never viewer-gated here.
 */
export function isNativeViewerShell(): boolean {
  return isNativePlatform();
}

/** Where a native viewer lands after joining or when already in a workspace. */
export function nativeViewerHomePath(): string {
  return FEED_PATH;
}

/**
 * If a native viewer is on a forbidden path, return where to send them.
 * `hasWorkspace` true → feed; otherwise → /join.
 * Returns null when the current path is allowed.
 */
export function nativeViewerRedirect(
  pathname: string,
  hasWorkspace: boolean,
): string | null {
  if (!isNativeViewerShell()) return null;
  if (NATIVE_VIEWER_ALLOWED.has(pathname)) return null;
  if (pathname.startsWith("/auth/")) return null;
  if (pathname.startsWith("/invite/")) return null;
  // Deep-linked /join?code=… stays on join.
  if (pathname === "/join") return null;
  return hasWorkspace ? nativeViewerHomePath() : "/join";
}
