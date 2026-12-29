import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireResearcher } from "../_lib/auth.js";
import { HttpError, readBody, sendError } from "../_lib/http.js";
import { extractInsights, MAX_TEXT_CHARS } from "../_lib/insights.js";

export const maxDuration = 120;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    await requireResearcher(req);
    const body = readBody<{ text?: unknown; study?: unknown; topic?: unknown }>(req);
    const text = String(body.text ?? "").trim();
    const study = String(body.study ?? "").trim();
    const topic = String(body.topic ?? "").trim();
    if (!text) throw new HttpError(400, "Add research text first");
    if (text.length > MAX_TEXT_CHARS) {
      throw new HttpError(400, "This import is too long. Split it into a smaller section.");
    }
    const result = await extractInsights({ text, study, topic });
    if (!result.insights.length) throw new HttpError(422, "No insights could be extracted");
    return res.status(200).json(result);
  } catch (error) {
    return sendError(res, error);
  }
}
