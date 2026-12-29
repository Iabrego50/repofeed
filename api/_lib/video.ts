const DEFAULT_XAI_BASE = "https://api.x.ai/v1";
export const DEFAULT_VIDEO_MODEL = "grok-imagine-video-1.5-lite";
export const DEFAULT_VIDEO_SECONDS = 5;
export const DEFAULT_VIDEO_RESOLUTION = "720p";
export const DEFAULT_VIDEO_ASPECT_RATIO = "9:16";
export const DEFAULT_SCENE_MODEL = "grok-4.20-0309-non-reasoning";
export const MAX_VIDEO_ATTEMPTS = 4;
export const CLIP_BUCKET = "snap-clips";

export const VISUAL_RETRY_MARKER = "visual_retry";
export const VISUAL_FLAG_PREFIX = "visual_flag:";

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

export function sceneModel(): string {
  return String(process.env.XAI_SCENE_MODEL || "").trim() || DEFAULT_SCENE_MODEL;
}

const TOPIC_SCENES: Record<string, string> = {
  users: "two people seated at a small table in soft daylight, one gesturing with empty hands while the other listens quietly",
  checkout: "hands sorting cards and receipts on a store counter under warm fluorescent light",
  pricing: "someone pausing beside a shelf of everyday goods, weighing a choice with empty hands",
  onboarding: "a newcomer following a guide through a quiet workspace, learning by watching",
  retention: "a person returning to a familiar desk in morning light, settling back into a routine",
  trust: "two colleagues standing side by side outdoors, sharing a calm moment without facing the camera",
  safety: "people moving carefully through a busy aisle, giving each other space",
  teams: "a small group gathered around a whiteboard-height surface, bodies angled away from the lens",
  research: "hands spreading papers across a wood table near a window, soft afternoon light",
  product: "fingers exploring a physical object on a kitchen counter, curiosity in the motion",
};

/** Deterministic visual scene — never copies title/detail wording. */
export function sceneTemplate(row: Pick<SnackVideoRow, "topic">): string {
  const key = String(row.topic || "")
    .trim()
    .toLowerCase();
  const setting =
    TOPIC_SCENES[key] ||
    "people moving through an everyday indoor space in natural light, captured as one quiet continuous moment";
  return `${setting}, muted colors, practical light, subtle handheld camera`;
}

const STYLE_PREFIX =
  "Native vertical 9:16 full-frame portrait composition, single continuous live-action shot, photorealistic, silent.";

const STYLE_SUFFIX =
  "Practical light, subtle handheld camera, muted colors. People seen from behind, as hands, silhouettes, or softly out of focus.";

/** Pure prompt assembler from a visual scene description (no finding text). */
export function buildVideoPrompt(scene: string): string {
  const cleaned = String(scene || "")
    .replace(/\s+/g, " ")
    .trim();
  const body = cleaned || sceneTemplate({ topic: "" });
  return [STYLE_PREFIX, body, STYLE_SUFFIX].join(" ");
}

/** True if the prompt still contains long literal finding phrases. */
export function promptContainsFindingText(
  prompt: string,
  row: Pick<SnackVideoRow, "title" | "topic" | "detail">,
): boolean {
  const hay = prompt.toLowerCase();
  const chunks = [row.title, row.detail]
    .flatMap((value) =>
      String(value || "")
        .split(/[.!?;:\n]+/)
        .map((part) => part.trim())
        .filter((part) => part.length >= 18),
    )
    .map((part) => part.toLowerCase());
  for (const chunk of chunks) {
    if (hay.includes(chunk)) return true;
  }
  const title = String(row.title || "")
    .trim()
    .toLowerCase();
  if (title.length >= 12 && hay.includes(title)) return true;
  return false;
}

export function scrubSceneOfFinding(
  scene: string,
  row: Pick<SnackVideoRow, "title" | "topic" | "detail">,
): string {
  let out = String(scene || "").replace(/\s+/g, " ").trim();
  const phrases = [row.title, row.detail, row.topic]
    .flatMap((value) =>
      String(value || "")
        .split(/[.!?;:\n,"]+/)
        .map((part) => part.trim())
        .filter((part) => part.length >= 8),
    )
    .sort((a, b) => b.length - a.length);
  for (const phrase of phrases) {
    const re = new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    out = out.replace(re, " ").replace(/\s+/g, " ").trim();
  }
  out = out.replace(/["'`]/g, "").replace(/\s+/g, " ").trim();
  if (!out || out.length < 24 || promptContainsFindingText(out, row)) {
    return sceneTemplate(row);
  }
  return out;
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

/** True when an xAI error indicates the requested model id is unavailable. */
export function isModelNotFoundError(message: string): boolean {
  const lower = String(message || "").toLowerCase();
  return (
    /\bmodel\b[\s\S]{0,80}\bnot[_\s-]?found\b/.test(lower) ||
    /\bnot[_\s-]?found\b[\s\S]{0,40}\bmodel\b/.test(lower) ||
    /\bdoes not exist\b/.test(lower) ||
    /\binvalid model\b/.test(lower) ||
    /\bunknown model\b/.test(lower) ||
    /\bno such model\b/.test(lower) ||
    (/\b404\b/.test(lower) && /\bmodel\b/.test(lower))
  );
}

export function warnModelNotFound(kind: "scene" | "vision", model: string, message: string) {
  console.warn(
    `[video-${kind}] model not found: "${model}". ${message.slice(0, 200)}. ` +
      `Set XAI_${kind === "scene" ? "SCENE" : "VISION"}_MODEL to a model from GET /v1/models.`,
  );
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

const SCENE_SYSTEM = `You write short visual scene descriptions for silent vertical video.
Return 1-2 sentences describing people, setting, action, and mood only.
Never quote, paraphrase, or reuse words from the finding title, topic, or detail.
No on-screen text, captions, signs, logos, documents, charts, or readable UI.
Do not mention split screens, panels, collage, or letterboxing.
Output plain prose only — no quotes, labels, or markdown.`;

/** Ask a cheap xAI text model for a visual scene; falls back to sceneTemplate. */
export async function describeSceneWithXai(
  row: Pick<SnackVideoRow, "title" | "topic" | "detail">,
): Promise<string> {
  const response = await xaiFetch("/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: sceneModel(),
      temperature: 0.4,
      messages: [
        { role: "system", content: SCENE_SYSTEM },
        {
          role: "user",
          content: [
            "Turn this research finding into a silent visual moment.",
            "Do not use any of its wording in your answer.",
            `Topic label (for mood only, do not repeat): ${row.topic}`,
            `Finding title (do not repeat): ${row.title}`,
            `Finding detail (do not repeat): ${row.detail}`,
          ].join("\n"),
        },
      ],
    }),
  });
  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = payload.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("Scene model returned empty content");
  return scrubSceneOfFinding(content, row);
}

export async function sceneForReel(
  row: Pick<SnackVideoRow, "title" | "topic" | "detail">,
): Promise<string> {
  try {
    return await describeSceneWithXai(row);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (isModelNotFoundError(message)) {
      warnModelNotFound("scene", sceneModel(), message);
    }
    return sceneTemplate(row);
  }
}

/** Full video prompt for a reel: visual scene + positive style framing. */
export async function buildVideoPromptForReel(
  row: Pick<SnackVideoRow, "title" | "topic" | "detail">,
): Promise<string> {
  const scene = await sceneForReel(row);
  const prompt = buildVideoPrompt(scene);
  if (promptContainsFindingText(prompt, row)) {
    return buildVideoPrompt(sceneTemplate(row));
  }
  return prompt;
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

export function isVisualRetry(error: string | null | undefined): boolean {
  return String(error || "")
    .trim()
    .startsWith(VISUAL_RETRY_MARKER);
}

/**
 * Frame-check may start at most one extra paid generation, and only when
 * another attempt slot remains under MAX_VIDEO_ATTEMPTS.
 */
export function canStartVisualRetry(
  row: Pick<SnackVideoRow, "video_attempts" | "video_error">,
): boolean {
  if (isVisualRetry(row.video_error)) return false;
  return (row.video_attempts ?? 0) < MAX_VIDEO_ATTEMPTS;
}

/** Encode first-pass check score so a single retry can keep the better clip. */
export function visualRetryMarker(score: number, reasons: string[]): string {
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.round(score)) : 0;
  const list = reasons.filter(Boolean).join(",") || "failed";
  return `${VISUAL_RETRY_MARKER}:${safeScore}:${list}`;
}

export function parseVisualRetry(error: string | null | undefined): {
  retried: boolean;
  score: number;
  reasons: string[];
} {
  const raw = String(error || "").trim();
  if (!raw.startsWith(VISUAL_RETRY_MARKER)) {
    return { retried: false, score: 0, reasons: [] };
  }
  const parts = raw.split(":");
  const score = Number(parts[1]);
  return {
    retried: true,
    score: Number.isFinite(score) ? score : 0,
    reasons: (parts[2] || "").split(",").filter(Boolean),
  };
}

export function visualFlagMessage(reasons: string[]): string {
  const list = reasons.filter(Boolean).join(",") || "failed";
  return `${VISUAL_FLAG_PREFIX}${list}`;
}
