import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireResearcher } from "../_lib/auth.js";
import { HttpError, readBody, sendError } from "../_lib/http.js";
import { createServerSupabase } from "../_lib/supabase.js";
import {
  generateImagesForIds,
  imageGenerationEnabled,
  visualMode,
} from "../_lib/image.js";
import { videoGenerationEnabled } from "../_lib/video.js";

export const maxDuration = 120;

/**
 * Enqueue visuals for new reels according to VISUAL_MODE.
 * image (default): generate stills for the given ids (no video jobs).
 * video: queue AI video jobs like /api/videos/enqueue.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await requireResearcher(req);
    const body = readBody<{ ids?: unknown }>(req);
    const ids = Array.isArray(body.ids) ? body.ids.map(String).filter(Boolean) : [];
    if (!ids.length) throw new HttpError(400, "ids are required");

    const mode = visualMode();
    if (mode === "image") {
      if (!imageGenerationEnabled()) throw new HttpError(503, "AI image generation is off");
      const result = await generateImagesForIds(ids);
      return res.status(200).json({ mode, ...result });
    }

    if (!videoGenerationEnabled()) throw new HttpError(503, "AI video generation is off");
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("snacks")
      .select("id, media, video_status")
      .in("id", ids);
    if (error) throw new HttpError(500, error.message);
    const queued: string[] = [];
    for (const row of data ?? []) {
      if (row.video_status === "ready" || row.video_status === "queued" || row.video_status === "generating")
        continue;
      if (row.media && !row.video_status) continue;
      const update = await supabase
        .from("snacks")
        .update({
          video_status: "queued",
          video_error: null,
          video_updated_at: new Date().toISOString(),
        })
        .eq("id", row.id);
      if (update.error) throw new HttpError(500, update.error.message);
      queued.push(row.id);
    }
    return res.status(200).json({ mode, queued });
  } catch (error) {
    return sendError(res, error);
  }
}
