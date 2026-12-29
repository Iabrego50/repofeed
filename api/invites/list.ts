import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireResearcher } from "../_lib/auth.js";
import { sendError } from "../_lib/http.js";
import { publicInvite, type InviteRow } from "../_lib/invites.js";
import { createServerSupabase } from "../_lib/supabase.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await requireResearcher(req);
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("snack_invites")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return res.status(200).json({
      invites: ((data ?? []) as InviteRow[]).map(publicInvite),
    });
  } catch (error) {
    return sendError(res, error);
  }
}
