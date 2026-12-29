import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireResearcher } from "../_lib/auth.js";
import { sendInviteEmail } from "../_lib/email.js";
import { HttpError, readBody, sendError } from "../_lib/http.js";
import {
  INVITE_TTL_MS,
  appOrigin,
  hashInviteToken,
  inviteLink,
  newInviteToken,
  normalizeEmail,
  normalizeName,
  parseInviteRole,
  publicInvite,
  type InviteRow,
} from "../_lib/invites.js";
import { createServerSupabase } from "../_lib/supabase.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const researcher = await requireResearcher(req);
    const body = readBody<{
      email?: unknown;
      displayName?: unknown;
      role?: unknown;
      sendEmail?: unknown;
    }>(req);
    const role = parseInviteRole(body.role);
    const email = normalizeEmail(body.email);
    const displayName = normalizeName(body.displayName, role === "viewer");
    const sendEmail = body.sendEmail !== false;
    if (role === "viewer" && !sendEmail)
      throw new HttpError(400, "Viewer invites are sent by email.");
    const supabase = createServerSupabase();
    const token = newInviteToken();
    const expires = new Date(Date.now() + INVITE_TTL_MS).toISOString();
    const inserted = await supabase
      .from("snack_invites")
      .insert({
        email,
        display_name: displayName,
        role,
        token_hash: hashInviteToken(token),
        expires_at: expires,
        created_by: researcher.id,
        last_sent_at: sendEmail ? new Date().toISOString() : null,
      })
      .select("*")
      .single();
    if (inserted.error || !inserted.data)
      throw new HttpError(500, "Could not create that invite.");
    const link = inviteLink(appOrigin(req), token);
    if (sendEmail) {
      try {
        await sendInviteEmail({
          to: email,
          displayName,
          role,
          link,
        });
      } catch (error) {
        await supabase
          .from("snack_invites")
          .update({ revoked_at: new Date().toISOString() })
          .eq("id", inserted.data.id);
        throw error;
      }
    }
    return res.status(200).json({
      invite: publicInvite(inserted.data as InviteRow),
      link: role === "researcher" ? link : undefined,
    });
  } catch (error) {
    return sendError(res, error);
  }
}
