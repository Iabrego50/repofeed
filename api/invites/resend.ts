import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireResearcher } from "../_lib/auth.js";
import { HttpError, readBody, sendError } from "../_lib/http.js";
import {
  INVITE_TTL_MS,
  createInviteToken,
  hashInviteToken,
  inviteLink,
  inviteStatus,
  sendInviteEmail,
  type InviteRow,
} from "../_lib/invites.js";
import { createServerSupabase } from "../_lib/supabase.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });
  try {
    await requireResearcher(req);
    const id = String(readBody<{ id?: unknown }>(req).id ?? "").trim();
    if (!id) throw new HttpError(400, "id is required");
    const supabase = createServerSupabase();
    const current = await supabase
      .from("snack_invites")
      .select(
        "id, email, display_name, role, created_at, expires_at, accepted_at, revoked_at",
      )
      .eq("id", id)
      .maybeSingle();
    if (current.error) throw new HttpError(500, current.error.message);
    if (!current.data) throw new HttpError(404, "Invite not found");
    const row = current.data as InviteRow;
    if (inviteStatus(row) === "accepted")
      throw new HttpError(400, "This invite was already accepted.");
    const token = createInviteToken();
    const update = await supabase
      .from("snack_invites")
      .update({
        token_hash: hashInviteToken(token),
        expires_at: new Date(Date.now() + INVITE_TTL_MS).toISOString(),
        revoked_at: null,
      })
      .eq("id", id)
      .is("accepted_at", null)
      .select(
        "id, email, display_name, role, created_at, expires_at, accepted_at, revoked_at",
      )
      .single();
    if (update.error) throw new HttpError(500, update.error.message);
    const link = inviteLink(token);
    const emailResult = await sendInviteEmail({
      email: row.email,
      displayName: row.display_name,
      role: row.role,
      link,
    });
    return res.status(200).json({
      invite: update.data,
      link,
      emailSent: emailResult.sent,
      emailError: emailResult.sent ? null : emailResult.reason,
    });
  } catch (error) {
    return sendError(res, error);
  }
}
