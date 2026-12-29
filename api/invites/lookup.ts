import type { VercelRequest, VercelResponse } from "@vercel/node";
import { readBody, sendError } from "../_lib/http.js";
import { assertInviteOpen, loadInviteByToken } from "../_lib/invites.js";
import { createServerSupabase } from "../_lib/supabase.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const token = String(readBody<{ token?: unknown }>(req).token ?? "");
    const supabase = createServerSupabase();
    const invite = await loadInviteByToken(supabase, token);
    assertInviteOpen(invite);
    return res.status(200).json({
      email: invite.email,
      displayName: invite.display_name,
      role: invite.role,
      expiresAt: invite.expires_at,
    });
  } catch (error) {
    return sendError(res, error);
  }
}
