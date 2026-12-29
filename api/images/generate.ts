import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireResearcher } from "../_lib/auth.js";
import { HttpError, readBody, sendError } from "../_lib/http.js";
import {
  MAX_IMAGE_IDS,
  generateImagesForIds,
  imageGenerationEnabled,
} from "../_lib/image.js";

export const maxDuration = 120;

/**
 * Generate still images for specific reel ids (max 25).
 * Does not backfill all reels — pass the ids you want.
 *
 * POST /api/images/generate
 * Authorization: Bearer <researcher session>
 * Body: { "ids": ["<uuid>", ...] }
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await requireResearcher(req);
    if (!imageGenerationEnabled()) throw new HttpError(503, "AI image generation is off");
    const body = readBody<{ ids?: unknown }>(req);
    const ids = Array.isArray(body.ids) ? body.ids.map(String).filter(Boolean) : [];
    if (!ids.length) throw new HttpError(400, "ids are required");
    if (ids.length > MAX_IMAGE_IDS) {
      throw new HttpError(400, `At most ${MAX_IMAGE_IDS} ids per call`);
    }
    // Explicit endpoint: allow regenerating a chosen reel (studio save path does not).
    return res.status(200).json(await generateImagesForIds(ids, { force: true }));
  } catch (error) {
    return sendError(res, error);
  }
}
