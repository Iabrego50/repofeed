import { db } from "../data";

const saveKey = (user: string) => "saved-" + user;
const heardKey = (user: string) => "heard-" + user;

function readIds(key: string): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(raw) ? raw.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function writeIds(key: string, ids: string[]) {
  localStorage.setItem(key, JSON.stringify(ids));
}

export function readSaved(user: string) {
  return readIds(saveKey(user));
}

export function readHeard(user: string) {
  return readIds(heardKey(user));
}

export function writeSavedLocal(user: string, ids: string[]) {
  writeIds(saveKey(user), ids);
}

export function writeHeardLocal(user: string, ids: string[]) {
  writeIds(heardKey(user), ids);
}

/** Load account lists when the tables exist; otherwise keep the local copy. */
export async function loadLibrary(user: string) {
  const local = { saved: readSaved(user), heard: readHeard(user) };
  if (!db) return local;
  const [saves, heard] = await Promise.all([
    db.from("snack_saves").select("reel"),
    db.from("snack_heard").select("reel"),
  ]);
  if (saves.error || heard.error) return local;
  const saved = (saves.data ?? []).map((row) => String(row.reel));
  const heardIds = (heard.data ?? []).map((row) => String(row.reel));
  writeSavedLocal(user, saved);
  writeHeardLocal(user, heardIds);
  return { saved, heard: heardIds };
}

export async function persistSave(user: string, reel: string, on: boolean) {
  const next = on
    ? [...new Set([...readSaved(user), reel])]
    : readSaved(user).filter((id) => id !== reel);
  writeSavedLocal(user, next);
  if (!db) return next;
  const result = on
    ? await db.from("snack_saves").upsert({ reel })
    : await db.from("snack_saves").delete().eq("reel", reel);
  if (result.error) return next;
  return next;
}

export async function persistHeard(user: string, reel: string, on: boolean) {
  const next = on
    ? [...new Set([...readHeard(user), reel])]
    : readHeard(user).filter((id) => id !== reel);
  writeHeardLocal(user, next);
  if (!db) return next;
  const result = on
    ? await db.from("snack_heard").upsert({ reel })
    : await db.from("snack_heard").delete().eq("reel", reel);
  if (result.error) return next;
  return next;
}

/** Researcher counts. Empty when the table is not applied yet. */
export async function heardCounts(): Promise<Record<string, number>> {
  if (!db) return {};
  const { data, error } = await db.from("snack_heard").select("reel");
  if (error || !data) return {};
  const counts: Record<string, number> = {};
  for (const row of data) {
    const id = String(row.reel);
    counts[id] = (counts[id] ?? 0) + 1;
  }
  return counts;
}
