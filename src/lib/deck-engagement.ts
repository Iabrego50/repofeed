import { db } from "../data";
import { readHeard, readSaved } from "./library";
import { postsOf, reactionsOf } from "./responses";
import { readLocalTalk, type TalkEntry } from "./talk";

/** Counts the signed-in account can read. Null means the source was unavailable. */
export type ReelStats = {
  saves: number | null;
  heard: number | null;
  comments: number | null;
  agree: number | null;
  surprised: number | null;
  pushBack: number | null;
  questions: number | null;
  actions: number | null;
  notes: number | null;
};

export type EngagementScope = "team" | "account";

export type DeckEngagement = {
  stats: Record<string, ReelStats>;
  /** Heard counts are team totals for researchers, and the viewer's own marks otherwise. */
  heardScope: EngagementScope;
  /** Saves are the rows this session can read. Current access is the viewer's own saves. */
  saveScope: EngagementScope;
};

export function blankStats(): ReelStats {
  return {
    saves: 0,
    heard: 0,
    comments: 0,
    agree: 0,
    surprised: 0,
    pushBack: 0,
    questions: 0,
    actions: 0,
    notes: 0,
  };
}

function unavailableStats(): ReelStats {
  return {
    saves: null,
    heard: null,
    comments: null,
    agree: null,
    surprised: null,
    pushBack: null,
    questions: null,
    actions: null,
    notes: null,
  };
}

function applyTalk(stats: ReelStats, entries: TalkEntry[]) {
  const posts = postsOf(entries);
  const reactions = reactionsOf(entries);
  stats.comments = posts.length;
  stats.agree = reactions.Agree;
  stats.surprised = reactions.Surprised;
  stats.pushBack = reactions["Push back"];
  stats.questions = posts.filter((post) => post.kind === "Question").length;
  stats.actions = posts.filter((post) => post.kind === "Action").length;
  stats.notes = posts.filter((post) => post.kind === "Note").length;
}

function countByReel(
  rows: { reel: string }[] | null,
  reelIds: string[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const id of reelIds) counts[id] = 0;
  for (const row of rows ?? []) {
    const id = String(row.reel);
    if (id in counts) counts[id] += 1;
  }
  return counts;
}

/**
 * Load engagement for the selected reels with the current session.
 * Researchers receive team Heard-this-before totals. Saves stay limited to
 * rows the session can read. A failed source is left null so the deck omits it.
 */
export async function loadDeckEngagement(
  reelIds: string[],
  user: string,
  researcher: boolean,
): Promise<DeckEngagement> {
  const stats: Record<string, ReelStats> = {};
  for (const id of reelIds) stats[id] = blankStats();
  const heardScope: EngagementScope = researcher ? "team" : "account";

  if (!db) {
    const saved = new Set(readSaved(user));
    const heard = new Set(readHeard(user));
    for (const id of reelIds) {
      stats[id].saves = saved.has(id) ? 1 : 0;
      stats[id].heard = heard.has(id) ? 1 : 0;
      applyTalk(stats[id], readLocalTalk(id));
    }
    return { stats, heardScope: "account", saveScope: "account" };
  }

  if (!reelIds.length) {
    return { stats, heardScope, saveScope: "account" };
  }

  const [saves, heard, talk] = await Promise.all([
    db.from("snack_saves").select("reel").in("reel", reelIds),
    db.from("snack_heard").select("reel").in("reel", reelIds),
    db.from("snack_discussion").select("reel, kind, body").in("reel", reelIds),
  ]);

  if (saves.error) {
    for (const id of reelIds) stats[id].saves = null;
  } else {
    const counts = countByReel(
      (saves.data ?? []) as { reel: string }[],
      reelIds,
    );
    for (const id of reelIds) stats[id].saves = counts[id] ?? 0;
  }

  if (heard.error) {
    for (const id of reelIds) stats[id].heard = null;
  } else {
    const counts = countByReel(
      (heard.data ?? []) as { reel: string }[],
      reelIds,
    );
    for (const id of reelIds) stats[id].heard = counts[id] ?? 0;
  }

  if (talk.error) {
    for (const id of reelIds) {
      stats[id].comments = null;
      stats[id].agree = null;
      stats[id].surprised = null;
      stats[id].pushBack = null;
      stats[id].questions = null;
      stats[id].actions = null;
      stats[id].notes = null;
    }
  } else {
    const rows = (talk.data ?? []) as TalkEntry[];
    for (const id of reelIds) {
      applyTalk(
        stats[id],
        rows.filter((entry) => entry.reel === id),
      );
    }
  }

  return { stats, heardScope, saveScope: "account" };
}

export function missingStats(): ReelStats {
  return unavailableStats();
}
