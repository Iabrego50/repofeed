import type { VercelRequest, VercelResponse } from "@vercel/node";
import { HttpError, readBody, sendError } from "../_lib/http.js";
import {
  allowInviteCors,
  findUserIdByEmail,
  hashInviteToken,
  inviteStatus,
  normalizeName,
  type InviteRow,
} from "../_lib/invites.js";
import { createServerSupabase } from "../_lib/supabase.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  allowInviteCors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });
  try {
    const body = readBody<{
      token?: unknown;
      password?: unknown;
      displayName?: unknown;
    }>(req);
    const token = String(body.token ?? "").trim();
    const password = String(body.password ?? "");
    if (!token) throw new HttpError(400, "Invite token is required.");
    if (password.length < 8)
      throw new HttpError(400, "Use a password with at least 8 characters.");
    const supabase = createServerSupabase();
    const found = await supabase
      .from("snack_invites")
      .select("*")
      .eq("token_hash", hashInviteToken(token))
      .maybeSingle();
    if (found.error) throw new HttpError(500, found.error.message);
    const invite = found.data as InviteRow | null;
    if (!invite || inviteStatus(invite) !== "pending")
      throw new HttpError(400, "This invite link is no longer valid.");

    const claimed = await supabase
      .from("snack_invites")
      .update({ accepted_at: new Date().toISOString() })
      .eq("id", invite.id)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .select("id")
      .maybeSingle();
    if (claimed.error) throw new HttpError(500, claimed.error.message);
    if (!claimed.data)
      throw new HttpError(400, "This invite link is no longer valid.");

    try {
      const displayName = body.displayName
        ? normalizeName(body.displayName)
        : invite.display_name;
      let userId = await findUserIdByEmail(invite.email);
      if (!userId) {
        const created = await supabase.auth.admin.createUser({
          email: invite.email,
          password,
          email_confirm: true,
          user_metadata: { display_name: displayName },
        });
        if (created.error || !created.data.user)
          throw new HttpError(
            500,
            created.error?.message || "Could not create the account.",
          );
        userId = created.data.user.id;
      } else {
        const updated = await supabase.auth.admin.updateUserById(userId, {
          password,
        });
        if (updated.error) throw new HttpError(500, updated.error.message);
      }

      const existing = await supabase
        .from("snack_members")
        .select("role")
        .eq("id", userId)
        .maybeSingle();
      if (existing.error) throw new HttpError(500, existing.error.message);
      const role =
        existing.data?.role === "researcher" ? "researcher" : invite.role;
      const member = await supabase.from("snack_members").upsert({
        id: userId,
        role,
        display_name: displayName,
      });
      if (member.error) throw new HttpError(500, member.error.message);
      const marked = await supabase
        .from("snack_invites")
        .update({ accepted_user: userId, display_name: displayName })
        .eq("id", invite.id);
      if (marked.error) throw new HttpError(500, marked.error.message);
      return res.status(200).json({
        email: invite.email,
        role,
        redirect: role === "researcher" ? "/admin" : "/",
      });
    } catch (error) {
      await supabase
        .from("snack_invites")
        .update({ accepted_at: null, accepted_user: null })
        .eq("id", invite.id);
      throw error;
    }
  } catch (error) {
    return sendError(res, error);
  }
}
