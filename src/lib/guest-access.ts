import { ensureAuthStorageReady, getBrowserSupabase } from "./supabase";

/**
 * Guest access: a stakeholder with a join code or a watch link gets a
 * throwaway account with no email, so they go straight to the feed.
 *
 * Requires Anonymous sign-ins on the Supabase project (Dashboard →
 * Authentication → Providers → Anonymous). See
 * `supabase/LIVE_GUEST_ACCESS.md`. When that is off, `signInAsGuest`
 * returns an error and the join UI must not fall back to email.
 *
 * A guest lives in one browser: clearing storage, or signing out, loses
 * the account, and the person re-enters the code as a new guest.
 */
export function isGuestUser(user: { is_anonymous?: boolean } | null | undefined): boolean {
  return Boolean(user?.is_anonymous);
}

export type GuestSignInResult =
  | { ok: true; userId: string }
  | { ok: false; reason: "not_configured" | "anonymous_disabled" | "failed"; message: string };

const ANON_DISABLED_HINT =
  "Guest viewing isn’t available yet. Ask your researcher, or enable Anonymous sign-ins in the Supabase project.";

/** Start a no-email guest session. Never redirects to email itself. */
export async function signInAsGuest(): Promise<GuestSignInResult> {
  await ensureAuthStorageReady();
  const client = getBrowserSupabase();
  if (!client) {
    return {
      ok: false,
      reason: "not_configured",
      message: "This build isn’t connected to a server.",
    };
  }
  try {
    const { data, error } = await client.auth.signInAnonymously();
    const user = data?.user;
    if (error || !user) {
      const msg = (error?.message ?? "").toLowerCase();
      const disabled =
        /anonymous/i.test(msg) ||
        /not (enabled|allowed)/i.test(msg) ||
        error?.status === 422 ||
        error?.code === "anonymous_provider_disabled";
      return {
        ok: false,
        reason: disabled ? "anonymous_disabled" : "failed",
        message: disabled ? ANON_DISABLED_HINT : error?.message || ANON_DISABLED_HINT,
      };
    }
    // Membership points at the profile row, so it has to exist before the join.
    await client
      .from("users")
      .upsert(
        { id: user.id, token_identifier: user.id, email: null, name: "Guest" },
        { onConflict: "id", ignoreDuplicates: true },
      );
    // Ensure the JWT is on the client before redeem_join_code runs.
    await client.auth.getSession();
    return { ok: true, userId: user.id };
  } catch (err) {
    const message = err instanceof Error ? err.message : ANON_DISABLED_HINT;
    return { ok: false, reason: "failed", message };
  }
}
