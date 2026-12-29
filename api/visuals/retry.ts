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

/** Per-reel regenerate: images in image mode, video jobs in video mode. */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await requireResearcher(req);
    const body = readBody<{ id?: unknown }>(req);
    const id = String(body.id ?? "").trim();
    if (!id) throw new HttpError(400, "id is required");

    if (visualMode() === "image") {
      if (!imageGenerationEnabled()) throw new HttpError(503, "AI image generation is off");
      return res.status(200).json({
        mode: "image",
        ...(await generateImagesForIds([id], { force: true })),
      });
    }

    if (!videoGenerationEnabled()) throw new HttpError(503, "AI video generation is off");
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("snacks")
      .select("id, video_status")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new HttpError(500, error.message);
    if (!data) throw new HttpError(404, "Reel not found");
    if (data.video_status === "queued" || data.video_status === "generating") {
      throw new HttpError(400, "This reel is already generating");
    }
    const update = await supabase
      .from("snacks")
      .update({
        video_status: "queued",
        video_error: null,
        video_job_id: null,
        video_updated_at: new Date().toISOString(),
      })
      .eq("id", id);
    if (update.error) throw new HttpError(500, update.error.message);
    return res.status(200).json({ mode: "video", queued: [id] });
  } catch (error) {
    return sendError(res, error);
  }
}
