import { db } from "./data";
const bucket = "snap-clips";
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
export async function saveClip(id: string, file: File) {
  if (!db) return local(id, "put", file);
  const { error } = await db.storage
    .from(bucket)
    .upload(id + ".mp4", file, {
      contentType: "video/mp4",
      cacheControl: "0",
      upsert: true,
    });
  if (error) throw error;
}
export async function removeClip(id: string) {
  if (!db) return local(id, "delete");
  const { error } = await db.storage.from(bucket).remove([id + ".mp4"]);
  if (error)
    throw Error("Reel deleted. Storage cleanup failed for " + id + ".mp4.");
}
export async function fetchClip(id: string) {
  if (!db) return local(id, "get");
  const { data, error } = await db.storage.from(bucket).download(id + ".mp4");
  if (error) throw error;
  return data;
}
export async function fetchStoryFrame(name: string) {
  if (!db) return undefined;
  const { data, error } = await db.storage.from(bucket).download(name);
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
