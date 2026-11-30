import { getBrowserSupabase } from "./supabase";

/**
 * Guest access: a stakeholder with a join code or a watch link gets a
 * throwaway account with no email, so they go straight to the feed.
 *
 * It only works when anonymous sign-ins are switched on for the Supabase
 * project. When they are off (or the call fails for any reason) the caller
 * falls back to the ordinary email sign-in.
 *
 * A guest lives in one browser: clearing its storage, or signing out, loses
 * the account, and the person re-enters the code as a new guest.
 */
export function isGuestUser(user: { is_anonymous?: boolean } | null | undefined): boolean {
  return Boolean(user?.is_anonymous);
}

/** True when a guest session was created; false when the caller should use email sign-in instead. */
export async function signInAsGuest(): Promise<boolean> {
  const client = getBrowserSupabase();
  if (!client) return false;
  try {
    const { data, error } = await client.auth.signInAnonymously();
    const user = data?.user;
    if (error || !user) return false;
    // Membership points at the profile row, so it has to exist before the join.
    await client
      .from("users")
      .upsert(
        { id: user.id, token_identifier: user.id, email: null, name: "Guest" },
        { onConflict: "id", ignoreDuplicates: true },
      );
    return true;
  } catch {
    return false;
  }
}
