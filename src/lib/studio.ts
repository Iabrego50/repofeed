import { db, type Snack } from "../data";

export type ExtractedInsight = {
  title: string;
  topic: string;
  study: string;
  detail: string;
  quote?: string;
};

export type ImageSkip = { id: string; reason: string };

export type VisualJobResult = {
  mode?: string;
  generated?: string[];
  skipped?: ImageSkip[] | string[];
  errors?: { id: string; error: string }[];
  queued?: string[];
};

/** Human-readable summary of generate / regenerate / backfill API results. */
export function summarizeVisualResult(result: VisualJobResult): string {
  const lines: string[] = [];
  if (result.generated?.length) {
    lines.push(`Generated ${result.generated.length} image(s).`);
  }
  if (result.queued?.length) {
    lines.push(`Queued ${result.queued.length} video(s).`);
  }
  for (const skip of result.skipped ?? []) {
    if (typeof skip === "string") {
      lines.push(`Skipped ${skip}.`);
    } else {
      lines.push(`Skipped: ${skip.reason}.`);
    }
  }
  for (const err of result.errors ?? []) {
    const short = err.id.length > 10 ? err.id.slice(0, 8) + "…" : err.id;
    lines.push(`Failed (${short}): ${err.error}`);
  }
  return lines.join(" ").trim();
}

/** Split status vs errors so the studio shows each failure only once. */
export function splitVisualFeedback(result: VisualJobResult): {
  note: string;
  alert: string;
} {
  return {
    note: summarizeVisualResult({
      generated: result.generated,
      skipped: result.skipped,
      queued: result.queued,
    }),
    alert: summarizeVisualResult({ errors: result.errors }),
  };
}

async function token() {
  const session = await db?.auth.getSession();
  const access = session?.data.session?.access_token;
  if (!access) throw Error("Sign in again to use Research studio.");
  return access;
}

async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + (await token()),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body ?? {}),
  });
  const payload = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw Error(payload.error || "Request failed");
  return payload;
}

export function previewInsights(text: string, study: string, topic: string): Snack[] {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 40);
  const picks = (sentences.length ? sentences : [text.trim()]).slice(0, 6);
  return picks.map((detail, i) => ({
    id: crypto.randomUUID(),
    title: detail
      .replace(/^["“]|["”]$/g, "")
      .split(/(?<=[.!?])\s/)[0]
      .slice(0, 90),
    topic,
    study,
    detail: detail.slice(0, 330),
    art: i % 4,
    live: false,
    duration: 12,
  }));
}

export async function prepareInsights(
  text: string,
  study: string,
  topic: string,
): Promise<Snack[]> {
  if (!db) return previewInsights(text, study, topic);
  const result = await api<{ insights: ExtractedInsight[] }>("/api/insights/extract", {
    text,
    study,
    topic,
  });
  return result.insights.map((insight, i) => ({
    id: crypto.randomUUID(),
    title: insight.title,
    topic: insight.topic,
    study: insight.study,
    detail: insight.detail,
    art: i % 4,
    live: false,
    duration: 12,
  }));
}

export async function enqueueVideos(ids: string[]) {
  if (!db || !ids.length) return;
  // Routes by VISUAL_MODE: image (default) generates stills; video queues jobs.
  const result = await api<VisualJobResult>("/api/visuals/enqueue", { ids });
  if (result.mode === "video") void api("/api/videos/process");
  return result;
}

/** Generate stills for specific reel ids (max 25). Does not backfill all reels. */
export async function generateImages(ids: string[]) {
  if (!db || !ids.length) return;
  return api<VisualJobResult>("/api/images/generate", { ids });
}

export async function retryVideo(id: string) {
  if (!db) return;
  // Routes by VISUAL_MODE: force-regenerate image, or re-queue video.
  const result = await api<VisualJobResult>("/api/visuals/retry", { id });
  if (result.mode === "video") void api("/api/videos/process");
  return result;
}

export async function backfillVisuals() {
  if (!db) return;
  // Image mode only fills reels missing image_path (no re-bill).
  const result = await api<VisualJobResult>("/api/visuals/backfill", {});
  if (result.mode === "video") void api("/api/videos/process");
  return result;
}

export async function pumpVideos() {
  if (!db) return;
  await api("/api/videos/process");
}
