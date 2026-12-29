import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireResearcher } from "../_lib/auth.js";
import { sendInviteEmail } from "../_lib/email.js";
import { HttpError, readBody, sendError } from "../_lib/http.js";
import {
  INVITE_TTL_MS,
  appOrigin,
  hashInviteToken,
  inviteLink,
  inviteStatus,
  newInviteToken,
  publicInvite,
  type InviteRow,
} from "../_lib/invites.js";
import { createServerSupabase } from "../_lib/supabase.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await requireResearcher(req);
    const id = String(readBody<{ id?: unknown }>(req).id ?? "");
    if (!id) throw new HttpError(400, "Invite id is required.");
    const supabase = createServerSupabase();
    const current = await supabase.from("snack_invites").select("*").eq("id", id).maybeSingle();
    if (current.error) throw new HttpError(500, "Could not load that invite.");
    if (!current.data) throw new HttpError(404, "Invite not found.");
    const row = current.data as InviteRow;
    if (inviteStatus(row) === "accepted")
      throw new HttpError(409, "Accepted invites cannot be resent.");
    const token = newInviteToken();
    const updated = await supabase
      .from("snack_invites")
      .update({
        token_hash: hashInviteToken(token),
        expires_at: new Date(Date.now() + INVITE_TTL_MS).toISOString(),
        revoked_at: null,
        last_sent_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single();
    if (updated.error || !updated.data)
      throw new HttpError(500, "Could not refresh that invite.");
    const link = inviteLink(appOrigin(req), token);
    const sendEmail = readBody<{ sendEmail?: unknown }>(req).sendEmail !== false;
    if (sendEmail) {
      await sendInviteEmail({
        to: row.email,
        displayName: row.display_name,
        role: row.role,
        link,
      });
    } else if (row.role !== "researcher") {
      throw new HttpError(400, "Viewer invites are sent by email.");
    }
    return res.status(200).json({
      invite: publicInvite(updated.data as InviteRow),
      link: row.role === "researcher" ? link : undefined,
    });
  } catch (error) {
    return sendError(res, error);
  }
}
