import { api } from "@/lib/api/complete";
import { getBrowserSupabase } from "./supabase";
import { isGuestUser } from "./guest-access";

const PLACEHOLDER_NAMES = new Set(["guest", "anonymous", "anon"]);

/** True when a trimmed name is usable on a comment (not blank / placeholder). */
export function isUsableDisplayName(raw: string | null | undefined): boolean {
  const name = raw?.trim() ?? "";
  if (name.length < 2) return false;
  return !PLACEHOLDER_NAMES.has(name.toLowerCase());
}

/**
 * Display name for the signed-in user, if any.
 * Guests are created with name "Guest" — treat that as missing.
 */
export function resolveKnownDisplayName(user: {
  is_anonymous?: boolean;
  user_metadata?: Record<string, unknown> | null;
  email?: string | null;
} | null | undefined, profileName?: string | null): string | null {
  const fromProfile = profileName?.trim();
  if (isUsableDisplayName(fromProfile)) return fromProfile!;

  const meta = user?.user_metadata;
  const fromMeta =
    (typeof meta?.name === "string" && meta.name) ||
    (typeof meta?.full_name === "string" && meta.full_name) ||
    null;
  if (isUsableDisplayName(fromMeta)) return fromMeta!.trim();

  // Non-guests with an email username as last resort (never for anonymous).
  if (!isGuestUser(user) && user?.email) {
    const local = user.email.split("@")[0]?.trim();
    if (isUsableDisplayName(local)) return local!;
  }
  return null;
}

/**
 * Persist a guest (or member) display name on `public.users` and auth metadata
 * so later comments show it. No schema change required — `users.name` exists.
 */
export async function saveDisplayName(name: string): Promise<string> {
  const trimmed = name.trim().slice(0, 60);
  if (!isUsableDisplayName(trimmed)) {
    throw new Error("Enter at least 2 characters");
  }
  await api.users.update({ name: trimmed });
  const client = getBrowserSupabase();
  if (client) {
    await client.auth.updateUser({ data: { name: trimmed } }).catch(() => undefined);
  }
  return trimmed;
}
