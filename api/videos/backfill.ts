import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireResearcher } from "../_lib/auth.js";
import { HttpError, readBody, sendError } from "../_lib/http.js";
import { createServerSupabase } from "../_lib/supabase.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await requireResearcher(req);
    const body = readBody<{ ids?: unknown; mode?: unknown }>(req);
    const ids = Array.isArray(body.ids) ? body.ids.map(String).filter(Boolean) : [];
    const mode = ["video", "animation", "hybrid"].includes(String(body.mode ?? ""))
      ? String(body.mode)
      : null;
    const supabase = createServerSupabase();
    let query = supabase
      .from("snacks")
      .select("id, media, video_status, storyboard");
    if (ids.length) query = query.in("id", ids);
    const { data, error } = await query;
    if (error) throw new HttpError(500, error.message);
    const queued: string[] = [];
    for (const row of data ?? []) {
      const userClip = row.media && !row.video_status && !row.storyboard;
      if (userClip) continue;
      if (!ids.length && row.storyboard && row.video_status === "ready") continue;
      const update = await supabase
        .from("snacks")
        .update({
          video_status: "queued",
          video_error: null,
          video_job_id: null,
          visual_mode: mode,
          video_updated_at: new Date().toISOString(),
        })
        .eq("id", row.id);
      if (update.error) throw new HttpError(500, update.error.message);
      queued.push(row.id);
    }
    return res.status(200).json({ queued });
  } catch (error) {
    return sendError(res, error);
  }
}
