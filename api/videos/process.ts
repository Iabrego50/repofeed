import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireResearcher } from "../_lib/auth.js";
import { isCronCall, sendError } from "../_lib/http.js";
import { processPendingVideos } from "../_lib/video-jobs.js";
import { videoGenerationEnabled } from "../_lib/video.js";

export const maxDuration = 120;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    if (!isCronCall(req)) await requireResearcher(req);
    if (!videoGenerationEnabled()) return res.status(200).json({ skipped: true });
    return res.status(200).json(await processPendingVideos());
  } catch (error) {
    return sendError(res, error);
  }
}
