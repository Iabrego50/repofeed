import type { VercelRequest, VercelResponse } from "@vercel/node";

export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export function sendError(res: VercelResponse, error: unknown) {
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
  const message = error instanceof Error ? error.message : "Internal server error";
  const status = /not configured|missing/i.test(message) ? 503 : 500;
  return res.status(status).json({ error: message });
}

export function requiredEnv(...names: string[]): string {
  for (const name of names) {
    const value = String(process.env[name] ?? "").trim();
    if (value) return value;
  }
  throw new HttpError(503, `${names[0]} is not configured`);
}

export function bearerToken(req: VercelRequest): string | undefined {
  const raw = req.headers.authorization;
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return undefined;
  const match = value.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || undefined;
}

export function isCronCall(req: VercelRequest): boolean {
  const cron = req.headers["x-vercel-cron"];
  if (cron === "1" || (Array.isArray(cron) && cron[0] === "1")) return true;
  const secret = String(process.env.CRON_SECRET ?? "").trim();
  const token = bearerToken(req);
  return Boolean(secret && token && token === secret);
}

export function readBody<T>(req: VercelRequest): T {
  if (req.body && typeof req.body === "object") return req.body as T;
  if (typeof req.body === "string" && req.body.trim()) return JSON.parse(req.body) as T;
  return {} as T;
}
