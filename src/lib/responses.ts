import { db, type Snack } from "../data";
import {
  csvCell,
  postKinds,
  reactionKinds,
  readLocalTalk,
  writeLocalTalk,
  type TalkEntry,
} from "./talk";

export type ResponseFilters = {
  reel: string;
  topic: string;
  kind: string;
  from: string;
  to: string;
  query: string;
  handled: string;
};

export type ReelTalk = {
  reel: Snack;
  entries: TalkEntry[];
};

export async function loadResponses(reels: Snack[]): Promise<ReelTalk[]> {
  if (!db) {
    return reels.map((reel) => ({ reel, entries: readLocalTalk(reel.id) }));
  }
  const { data, error } = await db
    .from("snack_discussion")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as TalkEntry[];
  return reels.map((reel) => ({
    reel,
    entries: rows.filter((entry) => entry.reel === reel.id),
  }));
}

export async function replyToResponse(
  reel: string,
  parent: string,
  body: string,
  user: string,
) {
  const item: TalkEntry = {
    id: crypto.randomUUID(),
    reel,
    author: user,
    name: "You",
    kind: "Note",
    body: body.trim(),
    parent,
    created_at: new Date().toISOString(),
    handled_at: null,
  };
  if (!db) {
    const rows = readLocalTalk(reel);
    writeLocalTalk(reel, [...rows, item]);
    return item;
  }
  const { data, error } = await db
    .from("snack_discussion")
    .insert({
      id: item.id,
      reel,
      kind: "Note",
      parent,
      body: item.body,
    })
    .select()
    .single();
  if (error) throw error;
  return data as TalkEntry;
}

export async function markResponseHandled(
  reel: string,
  id: string,
  handled: boolean,
) {
  const handled_at = handled ? new Date().toISOString() : null;
  if (!db) {
    const rows = readLocalTalk(reel).map((entry) =>
      entry.id === id ? { ...entry, handled_at } : entry,
    );
    writeLocalTalk(reel, rows);
    return handled_at;
  }
  const { error } = await db
    .from("snack_discussion")
    .update({ handled_at })
    .eq("id", id);
  if (error) throw error;
  return handled_at;
}

function inDateRange(value: string, from: string, to: string) {
  const time = Date.parse(value);
  if (from && time < Date.parse(from)) return false;
  if (to && time > Date.parse(to) + 24 * 60 * 60 * 1000 - 1) return false;
  return true;
}

export function postsOf(entries: TalkEntry[]) {
  return entries.filter((entry) => entry.body);
}

export function reactionsOf(entries: TalkEntry[]) {
  return Object.fromEntries(
    reactionKinds.map((kind) => [
      kind,
      entries.filter((entry) => entry.kind === kind && !entry.body).length,
    ]),
  ) as Record<(typeof reactionKinds)[number], number>;
}

export function filterThreads(groups: ReelTalk[], filters: ResponseFilters) {
  const query = filters.query.trim().toLowerCase();
  return groups
    .filter((group) => !filters.reel || group.reel.id === filters.reel)
    .filter((group) => !filters.topic || group.reel.topic === filters.topic)
    .map((group) => {
      const posts = postsOf(group.entries);
      const roots = posts
        .filter((post) => !post.parent)
        .filter((post) => !filters.kind || post.kind === filters.kind)
        .filter((post) => inDateRange(post.created_at, filters.from, filters.to))
        .filter((post) => {
          if (filters.handled === "open") return !post.handled_at;
          if (filters.handled === "handled") return Boolean(post.handled_at);
          return true;
        })
        .filter((post) => {
          if (!query) return true;
          const replies = posts.filter((reply) => reply.parent === post.id);
          return [post.name, post.body, post.kind, group.reel.title, group.reel.topic, group.reel.study]
            .concat(replies.flatMap((reply) => [reply.name, reply.body]))
            .join(" ")
            .toLowerCase()
            .includes(query);
        })
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
      return { ...group, roots, posts };
    })
    .filter((group) => group.roots.length);
}

export function summarize(groups: ReelTalk[]) {
  const posts = groups.flatMap((group) =>
    postsOf(group.entries).map((post) => ({ ...post, reel: group.reel })),
  );
  const openQuestions = posts.filter(
    (post) => post.kind === "Question" && !post.parent && !post.handled_at,
  ).length;
  const openActions = posts.filter(
    (post) => post.kind === "Action" && !post.parent && !post.handled_at,
  ).length;
  const discussed = groups
    .map((group) => ({
      reel: group.reel,
      count: postsOf(group.entries).length,
    }))
    .filter((row) => row.count)
    .sort((a, b) => b.count - a.count);
  return { openQuestions, openActions, discussed, total: posts.length };
}

export function responsesCsv(groups: ReturnType<typeof filterThreads>) {
  const header = [
    "created_at",
    "reel",
    "topic",
    "kind",
    "name",
    "body",
    "parent",
    "handled_at",
    "agree",
    "surprised",
    "push_back",
  ];
  const lines = [header.join(",")];
  for (const group of groups) {
    const reactions = reactionsOf(group.entries);
    for (const root of group.roots) {
      const thread = [root, ...group.posts.filter((post) => post.parent === root.id)];
      for (const post of thread) {
        lines.push(
          [
            post.created_at,
            group.reel.title,
            group.reel.topic,
            post.kind,
            post.name,
            post.body,
            post.parent ?? "",
            post.handled_at ?? "",
            String(reactions.Agree),
            String(reactions.Surprised),
            String(reactions["Push back"]),
          ]
            .map(csvCell)
            .join(","),
        );
      }
    }
  }
  return lines.join("\n");
}

export { postKinds };
