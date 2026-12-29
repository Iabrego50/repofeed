import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireResearcher } from "../_lib/auth.js";
import { HttpError, sendError } from "../_lib/http.js";
import { inviteStatus, type InviteRow } from "../_lib/invites.js";
import { createServerSupabase } from "../_lib/supabase.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });
  try {
    await requireResearcher(req);
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("snack_invites")
      .select(
        "id, email, display_name, role, created_at, expires_at, accepted_at, revoked_at",
      )
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new HttpError(500, error.message);
    const invites = ((data ?? []) as InviteRow[]).map((row) => ({
      ...row,
      status: inviteStatus(row),
    }));
    return res.status(200).json({ invites });
  } catch (error) {
    return sendError(res, error);
  }
}
