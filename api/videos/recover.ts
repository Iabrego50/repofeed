import type { VercelRequest, VercelResponse } from "@vercel/node";
import { HttpError, isCronCall, sendError } from "../_lib/http.js";
import { recoverStaleVideos } from "../_lib/video-jobs.js";

export const maxDuration = 60;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    if (!isCronCall(req)) throw new HttpError(401, "Unauthorized");
    return res.status(200).json(await recoverStaleVideos());
  } catch (error) {
    return sendError(res, error);
  }
}
