import { createServerSupabase } from "./supabase.js";
import {
  CLIP_BUCKET,
  promptContainsFindingText,
  sceneForReel,
  sceneTemplate,
  scrubSceneOfFinding,
  type SnackVideoRow,
} from "./video.js";

const DEFAULT_XAI_BASE = "https://api.x.ai/v1";
/** Cheaper than grok-imagine-image-2.0 ($0.02/img at 1K or 2K). */
export const DEFAULT_IMAGE_MODEL = "grok-imagine-image";
export const DEFAULT_IMAGE_ASPECT_RATIO = "9:16";
export const DEFAULT_IMAGE_RESOLUTION = "2k";
export const MAX_IMAGE_IDS = 25;

export type SnackImageRow = Pick<
  SnackVideoRow,
  "id" | "title" | "topic" | "detail" | "media" | "duration"
> & {
  image_path: string | null;
  visual_mode: string | null;
  video_status: string | null;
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

/** `image` (default) | `video` — controls what new reels get. */
export function visualMode(): "image" | "video" {
  const raw = String(process.env.VISUAL_MODE || "")
    .trim()
    .toLowerCase();
  return raw === "video" ? "video" : "image";
}

export function imageGenerationEnabled(): boolean {
  return envFlag("IMAGE_ENABLED", true);
}

export function imageModel(): string {
  return String(process.env.XAI_IMAGE_MODEL || "").trim() || DEFAULT_IMAGE_MODEL;
}

export function imageAspectRatio(): string {
  return String(process.env.XAI_IMAGE_ASPECT_RATIO || "").trim() || DEFAULT_IMAGE_ASPECT_RATIO;
}

export function imageResolution(): string {
  const raw = String(process.env.XAI_IMAGE_RESOLUTION || "").trim().toLowerCase();
  if (raw === "1k" || raw === "2k") return raw;
  return DEFAULT_IMAGE_RESOLUTION;
}

export function stillObjectName(id: string): string {
  return `${id}.jpg`;
}

const IMAGE_STYLE_PREFIX =
  "Native vertical 9:16 full-frame portrait photograph, single continuous photorealistic frame, cinematic still.";

const IMAGE_STYLE_SUFFIX =
  "Practical light, muted colors, shallow depth of field. People seen from behind, as hands, silhouettes, or softly out of focus. Pure visual scene with no lettering of any kind.";

/** Pure prompt assembler from a visual scene (no finding text). */
export function buildImagePrompt(scene: string): string {
  const cleaned = String(scene || "")
    .replace(/\s+/g, " ")
    .trim();
  const body = cleaned || sceneTemplate({ topic: "" });
  return [IMAGE_STYLE_PREFIX, body, IMAGE_STYLE_SUFFIX].join(" ");
}

export async function buildImagePromptForReel(
  row: Pick<SnackVideoRow, "title" | "topic" | "detail">,
): Promise<string> {
  const scene = scrubSceneOfFinding(await sceneForReel(row), row);
  const prompt = buildImagePrompt(scene);
  if (promptContainsFindingText(prompt, row)) {
    return buildImagePrompt(sceneTemplate(row));
  }
  return prompt;
}

function xaiKey(): string {
  const value = String(process.env.XAI_API_KEY ?? "").trim();
  if (!value) throw new Error("XAI_API_KEY is not configured");
  return value;
}

function xaiBase(): string {
  return String(process.env.XAI_BASE_URL || DEFAULT_XAI_BASE)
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

/** Generate one JPEG via xAI Images API and return raw bytes. */
export async function createXaiImage(prompt: string): Promise<Uint8Array> {
  const response = await fetch(`${xaiBase()}/images/generations`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${xaiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: imageModel(),
      prompt,
      n: 1,
      aspect_ratio: imageAspectRatio(),
      resolution: imageResolution(),
      response_format: "b64_json",
    }),
  });
  if (!response.ok) throw new Error(await readError(response));
  const payload = (await response.json()) as {
    data?: { b64_json?: string; url?: string; respect_moderation?: boolean }[];
  };
  const first = payload.data?.[0];
  if (first?.respect_moderation === false) throw new Error("Image failed moderation");
  if (first?.b64_json) {
    return Uint8Array.from(Buffer.from(first.b64_json, "base64"));
  }
  if (first?.url) {
    const download = await fetch(first.url);
    if (!download.ok) throw new Error(await readError(download));
    return new Uint8Array(await download.arrayBuffer());
  }
  throw new Error("Image API returned no image data");
}

export async function uploadStill(
  supabase: ReturnType<typeof createServerSupabase>,
  id: string,
  bytes: Uint8Array,
) {
  const path = stillObjectName(id);
  const upload = await supabase.storage.from(CLIP_BUCKET).upload(path, bytes, {
    contentType: "image/jpeg",
    upsert: true,
    cacheControl: "86400",
  });
  if (upload.error) throw new Error(upload.error.message);
  return path;
}

export async function generateReelStill(
  supabase: ReturnType<typeof createServerSupabase>,
  row: SnackImageRow,
): Promise<{ id: string; path: string }> {
  const prompt = await buildImagePromptForReel(row);
  const bytes = await createXaiImage(prompt);
  const path = await uploadStill(supabase, row.id, bytes);
  const { error } = await supabase
    .from("snacks")
    .update({
      image_path: path,
      visual_mode: "image",
      // Keep timed duration for Ken Burns + ReelStory; do not force video seconds.
      video_updated_at: new Date().toISOString(),
    })
    .eq("id", row.id);
  if (error) throw new Error(error.message);
  return { id: row.id, path };
}

export type GenerateImagesOptions = {
  /** When true, replace an existing still. Default false — never re-bill saves. */
  force?: boolean;
};

export type ImageSkip = { id: string; reason: string };

/**
 * Generate stills for explicit reel ids. Caps at MAX_IMAGE_IDS.
 * Skips ready videos/user clips. Skips existing image_path unless force.
 * Never replaces a playable video with an image — reports a skip reason instead.
 */
export async function generateImagesForIds(
  ids: string[],
  opts: GenerateImagesOptions = {},
) {
  if (!imageGenerationEnabled()) throw new Error("AI image generation is off");
  const unique = [...new Set(ids.map(String).filter(Boolean))].slice(0, MAX_IMAGE_IDS);
  if (!unique.length) {
    return {
      generated: [] as string[],
      skipped: [] as ImageSkip[],
      errors: [] as { id: string; error: string }[],
    };
  }

  const supabase = createServerSupabase();
  const { data, error } = await supabase
    .from("snacks")
    .select("id, title, topic, detail, media, duration, image_path, visual_mode, video_status")
    .in("id", unique);
  if (error) throw new Error(error.message);

  const byId = new Map((data ?? []).map((row) => [row.id as string, row as SnackImageRow]));
  const generated: string[] = [];
  const skipped: ImageSkip[] = [];
  const errors: { id: string; error: string }[] = [];
  const force = Boolean(opts.force);

  for (const id of unique) {
    const row = byId.get(id);
    if (!row) {
      errors.push({ id, error: "Reel not found" });
      continue;
    }
    // Ready AI video (or user-uploaded clip) keeps playing as video.
    if (row.media && (row.video_status === "ready" || !row.video_status)) {
      skipped.push({ id, reason: "Reel already has a video" });
      continue;
    }
    if (row.image_path && !force) {
      skipped.push({ id, reason: "Reel already has an image" });
      continue;
    }
    try {
      await generateReelStill(supabase, row);
      generated.push(id);
    } catch (err) {
      errors.push({
        id,
        error: err instanceof Error ? err.message.slice(0, 300) : "Image generation failed",
      });
    }
  }

  return { generated, skipped, errors };
}

/** Ids that still need an image (no still, not a video reel). */
export async function listMissingImageIds(limit = MAX_IMAGE_IDS): Promise<string[]> {
  const supabase = createServerSupabase();
  // Exclude video reels in SQL so the limit applies to real image candidates.
  const { data, error } = await supabase
    .from("snacks")
    .select("id, media, image_path, video_status")
    .is("image_path", null)
    .or("media.is.null,media.eq.false")
    .limit(Math.min(200, Math.max(1, limit)));
  if (error) throw new Error(error.message);
  const ids: string[] = [];
  for (const row of data ?? []) {
    // Safety net if a video row slips past the filter.
    if (row.media && (row.video_status === "ready" || !row.video_status)) continue;
    ids.push(row.id as string);
    if (ids.length >= limit) break;
  }
  return ids;
}
