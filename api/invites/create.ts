import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireResearcher } from "../_lib/auth.js";
import { HttpError, readBody, sendError } from "../_lib/http.js";
import {
  INVITE_TTL_MS,
  createInviteToken,
  hashInviteToken,
  inviteLink,
  normalizeEmail,
  normalizeName,
  normalizeRole,
  sendInviteEmail,
} from "../_lib/invites.js";
import { createServerSupabase } from "../_lib/supabase.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });
  try {
    const researcher = await requireResearcher(req);
    const body = readBody<{
      email?: unknown;
      displayName?: unknown;
      role?: unknown;
    }>(req);
    const email = normalizeEmail(body.email);
    const displayName = normalizeName(body.displayName);
    const role = normalizeRole(body.role);
    const token = createInviteToken();
    const supabase = createServerSupabase();
    const pending = await supabase
      .from("snack_invites")
      .update({ revoked_at: new Date().toISOString() })
      .eq("email", email)
      .is("accepted_at", null)
      .is("revoked_at", null);
    if (pending.error) throw new HttpError(500, pending.error.message);
    const insert = await supabase
      .from("snack_invites")
      .insert({
        email,
        display_name: displayName,
        role,
        token_hash: hashInviteToken(token),
        invited_by: researcher.id,
        expires_at: new Date(Date.now() + INVITE_TTL_MS).toISOString(),
      })
      .select(
        "id, email, display_name, role, created_at, expires_at, accepted_at, revoked_at",
      )
      .single();
    if (insert.error) throw new HttpError(500, insert.error.message);
    const link = inviteLink(token);
    const emailResult = await sendInviteEmail({
      email,
      displayName,
      role,
      link,
    });
    return res.status(200).json({
      invite: insert.data,
      link,
      emailSent: emailResult.sent,
      emailError: emailResult.sent ? null : emailResult.reason,
    });
  } catch (error) {
    return sendError(res, error);
  }
}
