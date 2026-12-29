import { db } from "./data";
const bucket = "snap-clips";
/** Browser/CDN cache for delivered clips (seconds). */
const CLIP_CACHE_CONTROL = "86400";
/** Signed URL lifetime; refresh before expiry. */
const SIGNED_TTL_SEC = 60 * 60;
const SIGNED_REFRESH_MS = 5 * 60 * 1000;

type CachedUrl = { url: string; expires: number; local?: boolean };
const urlCache = new Map<string, CachedUrl>();
const stillCache = new Map<string, CachedUrl>();

async function local(id: string, op: "get" | "put" | "delete", file?: Blob) {
  return new Promise<Blob | undefined>((resolve, reject) => {
    const open = indexedDB.open(bucket, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("media");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const conn = open.result,
        tx = conn.transaction("media", op === "get" ? "readonly" : "readwrite"),
        store = tx.objectStore("media");
      const req =
        op === "put"
          ? store.put(file, id)
          : op === "get"
            ? store.get(id)
            : store.delete(id);
      tx.oncomplete = () => {
        conn.close();
        resolve(req.result);
      };
      tx.onabort = () => {
        conn.close();
        reject(tx.error);
      };
    };
  });
}

function cached(id: string) {
  const hit = urlCache.get(id);
  if (!hit) return;
  if (hit.expires && hit.expires < Date.now() + SIGNED_REFRESH_MS) {
    if (hit.local) URL.revokeObjectURL(hit.url);
    urlCache.delete(id);
    return;
  }
  return hit.url;
}

/** Streamable playback URL (signed when using Supabase). Cached for reuse. */
export async function clipUrl(id: string) {
  const hit = cached(id);
  if (hit) return hit;
  if (!db) {
    const blob = await local(id, "get");
    if (!blob) return "";
    const url = URL.createObjectURL(blob);
    urlCache.set(id, {
      url,
      expires: Date.now() + SIGNED_TTL_SEC * 1000,
      local: true,
    });
    return url;
  }
  const { data, error } = await db.storage
    .from(bucket)
    .createSignedUrl(id + ".mp4", SIGNED_TTL_SEC);
  if (error) throw error;
  const url = data.signedUrl;
  urlCache.set(id, {
    url,
    expires: Date.now() + SIGNED_TTL_SEC * 1000,
  });
  return url;
}

function cachedStill(id: string) {
  const hit = stillCache.get(id);
  if (!hit) return;
  if (hit.expires && hit.expires < Date.now() + SIGNED_REFRESH_MS) {
    stillCache.delete(id);
    return;
  }
  return hit.url;
}

/** Signed URL for a reel still (`{id}.jpg`). */
export async function stillUrl(id: string) {
  const hit = cachedStill(id);
  if (hit) return hit;
  if (!db) return "";
  const { data, error } = await db.storage
    .from(bucket)
    .createSignedUrl(id + ".jpg", SIGNED_TTL_SEC);
  if (error) throw error;
  const url = data.signedUrl;
  stillCache.set(id, {
    url,
    expires: Date.now() + SIGNED_TTL_SEC * 1000,
  });
  return url;
}

/** Drop cached URLs for clips that are no longer near the viewer. */
export function releaseClipUrls(keep: Iterable<string>) {
  const hold = new Set(keep);
  for (const [id, entry] of urlCache) {
    if (hold.has(id)) continue;
    if (entry.local) URL.revokeObjectURL(entry.url);
    urlCache.delete(id);
  }
  for (const [id] of stillCache) {
    if (hold.has(id)) continue;
    stillCache.delete(id);
  }
}

export async function saveClip(id: string, file: File) {
  urlCache.delete(id);
  if (!db) return local(id, "put", file);
  const { error } = await db.storage.from(bucket).upload(id + ".mp4", file, {
    contentType: "video/mp4",
    cacheControl: CLIP_CACHE_CONTROL,
    upsert: true,
  });
  if (error) throw error;
}

export async function removeClip(id: string) {
  const hit = urlCache.get(id);
  if (hit?.local) URL.revokeObjectURL(hit.url);
  urlCache.delete(id);
  if (!db) return local(id, "delete");
  const { error } = await db.storage.from(bucket).remove([id + ".mp4"]);
  if (error)
    throw Error("Reel deleted. Storage cleanup failed for " + id + ".mp4.");
}

/** Full blob download — for studio preview/download, not feed playback. */
export async function fetchClip(id: string) {
  if (!db) return local(id, "get");
  const { data, error } = await db.storage.from(bucket).download(id + ".mp4");
  if (error) throw error;
  return data;
}

export async function duration(file: File) {
  if (file.size > 25 * 1024 * 1024) throw Error("Use a clip under 25 MB.");
  const v = document.createElement("video");
  v.preload = "metadata";
  const url = URL.createObjectURL(file);
  try {
    await new Promise<void>((resolve, reject) => {
      v.onloadedmetadata = () => resolve();
      v.onerror = () => reject(Error("Use a playable MP4 file."));
      v.src = url;
    });
    if (!v.videoWidth || !v.duration || v.duration > 60)
      throw Error("Use a video clip up to 60 seconds long.");
    return Math.ceil(v.duration);
  } finally {
    URL.revokeObjectURL(url);
  }
}
