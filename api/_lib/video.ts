const DEFAULT_XAI_BASE = "https://api.x.ai/v1";
export const DEFAULT_VIDEO_MODEL = "grok-imagine-video-1.5-lite";
export const DEFAULT_VIDEO_SECONDS = 5;
export const DEFAULT_VIDEO_RESOLUTION = "720p";
export const DEFAULT_VIDEO_ASPECT_RATIO = "9:16";
export const MAX_VIDEO_ATTEMPTS = 4;
export const CLIP_BUCKET = "snap-clips";

export type VideoStatus = "queued" | "in_progress" | "completed" | "failed";

export type VideoJob = {
  id: string;
  status: VideoStatus;
  videoUrl?: string;
  error?: string;
};

export type SnackVideoRow = {
  id: string;
  title: string;
  topic: string;
  study: string;
  detail: string;
  media: boolean;
  duration: number;
  video_status: "queued" | "generating" | "ready" | "failed" | null;
  video_error: string | null;
  video_job_id: string | null;
  video_attempts: number;
};

function envFlag(name: string, fallback = true): boolean {
  const raw = String(process.env[name] ?? "")
    .trim()
    .toLowerCase();
  if (!raw) return fallback;
  if (["0", "false", "off", "no"].includes(raw)) return false;
  if (["1", "true", "on", "yes"].includes(raw)) return true;
  return fallback;
}

export function videoGenerationEnabled(): boolean {
  if (String(process.env.VIDEO_ENABLED ?? "").trim()) return envFlag("VIDEO_ENABLED");
  return envFlag("OPENAI_VIDEO_ENABLED");
}

export function videoModel(): string {
  return (
    String(process.env.VIDEO_MODEL || process.env.OPENAI_VIDEO_MODEL || "").trim() ||
    DEFAULT_VIDEO_MODEL
  );
}

export function videoSeconds(): number {
  const n = Number(process.env.VIDEO_SECONDS || process.env.OPENAI_VIDEO_SECONDS || DEFAULT_VIDEO_SECONDS);
  if (Number.isFinite(n) && n >= 1 && n <= 15) return Math.round(n);
  return DEFAULT_VIDEO_SECONDS;
}

export function videoResolution(): "480p" | "720p" | "1080p" {
  const raw = String(process.env.VIDEO_RESOLUTION || DEFAULT_VIDEO_RESOLUTION);
  if (/1080/.test(raw)) return "1080p";
  if (/480/.test(raw)) return "480p";
  return "720p";
}

export function buildVideoPrompt(
  row: Pick<SnackVideoRow, "title" | "topic" | "detail"> & { scene?: string },
): string {
  const scene =
    row.scene?.trim() ||
    `${row.topic}: show the specific moment behind "${row.title}". ${row.detail}`;
  return [
    "Vertical 9:16 silent live-action shot. The app already shows every word as UI text, so the picture must contain no on-screen text at all.",
    `Depict this exact scene, not generic b-roll: ${scene}`,
    `The finding is: ${row.title}. ${row.detail}`,
    "Show the people, place, objects, and action that make that finding visible.",
    "Photorealistic, practical light, subtle handheld camera, muted colors.",
    "People from behind, as hands, silhouettes, or out of focus.",
    "No handshakes, lightbulbs, charts, office teams, letters, numbers, captions, labels, signs, screens, logos, watermarks, UI, or readable documents.",
  ].join(" ");
}

function xaiKey(): string {
  const value = String(process.env.XAI_API_KEY ?? "").trim();
  if (!value) throw new Error("XAI_API_KEY is not configured");
  return value;
}

function xaiBase(): string {
  return String(process.env.XAI_VIDEO_BASE_URL || process.env.XAI_BASE_URL || DEFAULT_XAI_BASE)
    .trim()
    .replace(/\/$/, "");
}

async function readError(response: Response): Promise<string> {
  const text = await response.text().catch(() => "");
  if (!text) return response.statusText || `HTTP ${response.status}`;
  try {
    const json = JSON.parse(text) as { error?: { message?: string }; message?: string };
    return json.error?.message || json.message || text.slice(0, 300);
  } catch {
    return text.slice(0, 300);
  }
}

function mapStatus(raw: unknown): VideoStatus {
  const status = String(raw || "")
    .trim()
    .toLowerCase();
  if (["done", "completed", "succeeded", "success"].includes(status)) return "completed";
  if (["failed", "expired", "error", "cancelled", "canceled"].includes(status)) return "failed";
  if (status === "queued") return "queued";
  return "in_progress";
}

async function xaiFetch(path: string, init: RequestInit): Promise<Response> {
  const response = await fetch(`${xaiBase()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${xaiKey()}`,
      ...(init.headers ?? {}),
    },
  });
  if (!response.ok) throw new Error(await readError(response));
  return response;
}

export async function createXaiVideo(prompt: string): Promise<VideoJob> {
  const response = await xaiFetch("/videos/generations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: videoModel(),
      prompt,
      duration: videoSeconds(),
      aspect_ratio: String(process.env.VIDEO_ASPECT_RATIO || DEFAULT_VIDEO_ASPECT_RATIO),
      resolution: videoResolution(),
      generate_audio: false,
    }),
  });
  const payload = (await response.json()) as Record<string, unknown>;
  const id =
    (typeof payload.request_id === "string" && payload.request_id) ||
    (typeof payload.id === "string" && payload.id) ||
    "";
  if (!id) throw new Error("Video API returned no job id");
  return { id, status: payload.status ? mapStatus(payload.status) : "queued" };
}

export async function retrieveXaiVideo(jobId: string): Promise<VideoJob> {
  const response = await xaiFetch(`/videos/${encodeURIComponent(jobId)}`, { method: "GET" });
  const payload = (await response.json()) as Record<string, unknown>;
  const video =
    payload.video && typeof payload.video === "object"
      ? (payload.video as { url?: unknown; respect_moderation?: unknown })
      : null;
  const videoUrl = typeof video?.url === "string" ? video.url.trim() : "";
  const status = mapStatus(payload.status);
  if (status === "completed") {
    if (video?.respect_moderation === false || !videoUrl) {
      return {
        id: jobId,
        status: "failed",
        error:
          video?.respect_moderation === false ? "Video failed moderation" : "Video had no download URL",
      };
    }
    return { id: jobId, status: "completed", videoUrl };
  }
  const error =
    payload.error && typeof payload.error === "object"
      ? String((payload.error as { message?: unknown }).message ?? "Video generation failed")
      : undefined;
  return { id: jobId, status, error };
}

export async function downloadXaiVideo(jobId: string): Promise<Uint8Array> {
  const job = await retrieveXaiVideo(jobId);
  if (job.status !== "completed" || !job.videoUrl) {
    throw new Error(job.error || "Video is not ready to download");
  }
  const response = await fetch(job.videoUrl);
  if (!response.ok) throw new Error(await readError(response));
  return new Uint8Array(await response.arrayBuffer());
}
