import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireResearcher } from "../_lib/auth.js";
import { HttpError, readBody, sendError } from "../_lib/http.js";
import { inviteStatus, publicInvite, type InviteRow } from "../_lib/invites.js";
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
      throw new HttpError(409, "Accepted invites cannot be revoked.");
    const updated = await supabase
      .from("snack_invites")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    if (updated.error || !updated.data)
      throw new HttpError(500, "Could not revoke that invite.");
    return res.status(200).json({ invite: publicInvite(updated.data as InviteRow) });
  } catch (error) {
    return sendError(res, error);
  }
}
