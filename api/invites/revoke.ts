import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireResearcher } from "../_lib/auth.js";
import { HttpError, readBody, sendError } from "../_lib/http.js";
import { createServerSupabase } from "../_lib/supabase.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });
  try {
    await requireResearcher(req);
    const id = String(readBody<{ id?: unknown }>(req).id ?? "").trim();
    if (!id) throw new HttpError(400, "id is required");
    const supabase = createServerSupabase();
    const update = await supabase
      .from("snack_invites")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id)
      .is("accepted_at", null)
      .is("revoked_at", null)
      .select("id")
      .maybeSingle();
    if (update.error) throw new HttpError(500, update.error.message);
    if (!update.data)
      throw new HttpError(400, "This invite can no longer be revoked.");
    return res.status(200).json({ revoked: id });
  } catch (error) {
    return sendError(res, error);
  }
}
