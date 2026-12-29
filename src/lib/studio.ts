import { db, type Snack } from "../data";

export type ExtractedInsight = {
  title: string;
  topic: string;
  study: string;
  detail: string;
  quote?: string;
};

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
    visual_mode: "hybrid",
    storyboard: {
      mode: "hybrid",
      scene: `${topic}: ${detail.slice(0, 80)}`,
      beats: [
        { at: 0, type: "scene", motif: `${topic} ${detail.slice(0, 80)}` },
        { at: 4, type: "icons", motif: detail.slice(0, 80), icons: ["spark", "path", "check"] },
        { at: 8, type: "shapes", motif: study },
      ],
    },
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
  await api("/api/videos/enqueue", { ids });
  void api("/api/videos/process");
}

export async function retryVideo(id: string, mode?: Snack["visual_mode"]) {
  if (!db) return;
  await api("/api/videos/retry", { id, mode });
  void api("/api/videos/process");
}

export async function backfillVisuals() {
  if (!db) return;
  await api("/api/videos/backfill", {});
  void api("/api/videos/process");
}

export async function pumpVideos() {
  if (!db) return;
  await api("/api/videos/process");
}
