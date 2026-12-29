import { createClient } from "@supabase/supabase-js";
import { Capacitor } from "@capacitor/core";
import { createAuthStorage } from "./lib/auth-storage";

export const native = Capacitor.isNativePlatform();
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const db =
  url && key
    ? createClient(url, key, {
        auth: { storage: createAuthStorage(), storageKey: "snap-snacks-auth" },
      })
    : null;
export const incomplete = !!url !== !!key;
export type Snack = {
  id: string;
  title: string;
  topic: string;
  study: string;
  detail: string;
  live: boolean;
  art: number;
  clip?: string;
  duration: number;
  media?: boolean;
  video_status?: "queued" | "generating" | "ready" | "failed" | null;
  video_error?: string | null;
  visual_mode?: "video" | "animation" | "hybrid" | null;
  storyboard?: {
    mode: "video" | "animation" | "hybrid";
    scene: string;
    beats: {
      at: number;
      type: "scene" | "icons" | "diagram" | "shapes" | "contrast" | string;
      motif?: string;
      image?: string;
      icons?: string[];
      text?: string;
      sub?: string;
      items?: string[];
    }[];
  } | null;
};
export const seed: Snack[] = [
  [
    "Customers want to see the total cost earlier",
    "Checkout",
    "Checkout interviews",
    "“I knew what I’d pay every two weeks. I still had to ask what the couch would cost me in the end.”",
    "1",
  ],
  [
    "Payday shapes the payment schedule",
    "Payments",
    "Payment preferences",
    "“If it comes out on Friday, I know the money is there. Thursday makes me nervous.”",
    "",
  ],
  [
    "An approval still leaves one big question",
    "Application",
    "First-time applicants",
    "“It said approved. Do I show the cashier my phone, or did they get something too?”",
    "2",
  ],
  [
    "A reminder can prevent a support call",
    "Support",
    "Support diary study",
    "“When the text says the date and amount, I don’t need to call to check.”",
    "",
  ],
  [
    "Store associates need simpler language",
    "Checkout",
    "Merchant interviews",
    "“I need a way to explain the difference in one sentence while someone is waiting in line.”",
    "3",
  ],
].map(([title, topic, study, detail, clip], i) => ({
  id: "sample" + i,
  title,
  topic,
  study,
  detail,
  art: i,
  clip: clip || undefined,
  duration: 12,
  live: true,
  visual_mode: "hybrid" as const,
  storyboard:
    i === 1
      ? {
          mode: "hybrid" as const,
          scene: "old text storyboard",
          beats: [{ at: 0, type: "kinetic", text: title }],
        }
      : {
          mode: "hybrid" as const,
          scene: `${topic}: ${title}`,
          beats: [
            { at: 0, type: "scene" as const, motif: `${topic} ${title}` },
            {
              at: 4,
              type: "icons" as const,
              motif: `${topic} ${detail}`,
              icons:
                topic === "Payments" || topic === "Checkout"
                  ? ["receipt", "clock", "check"]
                  : topic === "Application"
                    ? ["shield", "people", "alert"]
                    : ["path", "clock", "check"],
            },
            { at: 8, type: "contrast" as const, motif: `${topic} ${title}` },
          ],
        },
}));
const localKey = "snacks-preview-visual-2";

function clip(value: string, max: number) {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function visualIcons(text: string) {
  const value = text.toLowerCase();
  if (/\b(price|cost|pay|payday|receipt|money)\b/.test(value)) return ["receipt", "clock", "check"];
  if (/\b(safe|safety|trust|ethics|consent|approval)\b/.test(value)) return ["shield", "people", "check"];
  if (/\b(story|decision|evidence|claim|support|reminder)\b/.test(value)) return ["path", "clock", "check"];
  return ["spark", "path", "check"];
}

export function isTextStoryboard(board: Snack["storyboard"]) {
  if (!board?.beats?.length) return true;
  return board.beats.some(
    (beat) =>
      Boolean(beat.text || beat.sub || beat.items) ||
      !["scene", "icons", "diagram", "shapes", "contrast"].includes(beat.type),
  );
}

export function fallbackStoryboard(
  row: Pick<Snack, "title" | "topic" | "detail" | "media">,
): NonNullable<Snack["storyboard"]> {
  const abstract = /\b(strategy|framework|structure|process|principle|ethics|policy)\b/i.test(
    `${row.title} ${row.topic} ${row.detail}`,
  );
  const motif = clip(`${row.topic} ${row.title} ${row.detail}`, 180);
  const mode = row.media ? "hybrid" : abstract ? "animation" : "hybrid";
  return {
    mode,
    scene: clip(`${row.topic}: ${row.title}. ${row.detail}`, 400),
    beats: [
      { at: 0, type: "scene", motif },
      { at: 4, type: "icons", motif, icons: visualIcons(motif) },
      { at: 8, type: abstract ? "diagram" : "contrast", motif },
    ],
  };
}

export function withStoryboard(row: Snack): Snack {
  if (row.storyboard && !isTextStoryboard(row.storyboard)) return row;
  const storyboard = fallbackStoryboard(row);
  return {
    ...row,
    visual_mode: storyboard.mode,
    storyboard,
    duration: Math.max(row.duration || 12, 12),
  };
}

export async function load(): Promise<Snack[]> {
  if (!db) {
    const rows = JSON.parse(
      localStorage.getItem(localKey) ?? JSON.stringify(seed),
    ) as Snack[];
    return rows.map((row) => {
      const sample = seed.find((item) => item.id === row.id);
      return withStoryboard(
        sample
          ? {
              ...row,
              ...sample,
              live: row.live,
            }
          : row,
      );
    });
  }
  const { data, error } = await db
    .from("snacks")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as Snack[]).map(withStoryboard);
}
export async function write(items: Snack[], remove?: string) {
  if (!db) {
    const rows = await load();
    localStorage.setItem(
      localKey,
      JSON.stringify([
        ...items,
        ...rows.filter(
          (r) => r.id !== remove && !items.some((i) => i.id === r.id),
        ),
      ]),
    );
    return;
  }
  const rows = items.map((item) => ({
    id: item.id,
    title: item.title,
    topic: item.topic,
    study: item.study,
    detail: item.detail,
    live: item.live,
    art: item.art,
    media: item.media ?? false,
    duration: item.duration,
  }));
  const { error } = remove
    ? await db.from("snacks").delete().eq("id", remove)
    : await db.from("snacks").upsert(rows);
  if (error) throw error;
}
export function split(text: string, study: string, topic: string): Snack[] {
  const chunks: string[] = [];
  for (const line of text.trim().split(/\n+/)) {
    let part = line.trim();
    while (part) {
      let end = part.length;
      if (end > 330) {
        const breaks = [...part.slice(0, 330).matchAll(/[.!?](?=\s)/g)];
        end = (breaks.at(-1)?.index ?? -1) + 1 || part.lastIndexOf(" ", 330);
        if (end <= 0) end = 330;
      }
      const s = part.slice(0, end);
      if (chunks.length && chunks.at(-1)!.length + s.length < 280)
        chunks[chunks.length - 1] += " " + s;
      else chunks.push(s);
      part = part.slice(end).trim();
    }
  }
  return chunks.map((detail, i) => ({
    id: crypto.randomUUID(),
    title: detail
      .split(/(?<=[.!?])\s/)[0]
      .replace(/^.{81,}$/u, (s) => s.slice(0, 76).replace(/\s+\S*$/, "") + "…"),
    study,
    topic,
    detail,
    art: i % 4,
    live: false,
    duration: 12,
  }));
}
