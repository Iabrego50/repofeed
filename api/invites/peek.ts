import type { VercelRequest, VercelResponse } from "@vercel/node";
import { HttpError, readBody, sendError } from "../_lib/http.js";
import {
  allowInviteCors,
  hashInviteToken,
  inviteStatus,
  type InviteRow,
} from "../_lib/invites.js";
import { createServerSupabase } from "../_lib/supabase.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  allowInviteCors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });
  try {
    const token = String(readBody<{ token?: unknown }>(req).token ?? "").trim();
    if (!token) throw new HttpError(400, "Invite token is required.");
    const supabase = createServerSupabase();
    const found = await supabase
      .from("snack_invites")
      .select("display_name, role, accepted_at, revoked_at, expires_at")
      .eq("token_hash", hashInviteToken(token))
      .maybeSingle();
    if (found.error) throw new HttpError(500, found.error.message);
    const invite = found.data as Pick<
      InviteRow,
      "display_name" | "role" | "accepted_at" | "revoked_at" | "expires_at"
    > | null;
    if (!invite || inviteStatus(invite) !== "pending")
      throw new HttpError(400, "This invite link is no longer valid.");
    return res.status(200).json({
      display_name: invite.display_name,
      role: invite.role,
    });
  } catch (error) {
    return sendError(res, error);
  }
}
