import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireResearcher } from "../_lib/auth.js";
import { HttpError, readBody, sendError } from "../_lib/http.js";
import { createServerSupabase } from "../_lib/supabase.js";
import {
  MAX_IMAGE_IDS,
  generateImagesForIds,
  imageGenerationEnabled,
  listMissingImageIds,
  visualMode,
} from "../_lib/image.js";
import { videoGenerationEnabled } from "../_lib/video.js";

export const maxDuration = 120;

/** Fill missing visuals only — never re-bills reels that already have a still. */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await requireResearcher(req);
    const body = readBody<{ ids?: unknown }>(req);
    const requested = Array.isArray(body.ids) ? body.ids.map(String).filter(Boolean) : [];

    if (visualMode() === "image") {
      if (!imageGenerationEnabled()) throw new HttpError(503, "AI image generation is off");
      const ids = requested.length
        ? requested.slice(0, MAX_IMAGE_IDS)
        : await listMissingImageIds(MAX_IMAGE_IDS);
      return res.status(200).json({
        mode: "image",
        ...(await generateImagesForIds(ids, { force: false })),
      });
    }

    if (!videoGenerationEnabled()) throw new HttpError(503, "AI video generation is off");
    const supabase = createServerSupabase();
    let query = supabase.from("snacks").select("id, media, video_status");
    if (requested.length) query = query.in("id", requested);
    const { data, error } = await query;
    if (error) throw new HttpError(500, error.message);
    const queued: string[] = [];
    for (const row of data ?? []) {
      const userClip = row.media && !row.video_status;
      const alreadyReady = row.media && row.video_status === "ready";
      const busy = row.video_status === "queued" || row.video_status === "generating";
      if (userClip || alreadyReady || busy) continue;
      const update = await supabase
        .from("snacks")
        .update({
          video_status: "queued",
          video_error: null,
          video_job_id: null,
          video_updated_at: new Date().toISOString(),
        })
        .eq("id", row.id);
      if (update.error) throw new HttpError(500, update.error.message);
      queued.push(row.id);
    }
    return res.status(200).json({ mode: "video", queued });
  } catch (error) {
    return sendError(res, error);
  }
}