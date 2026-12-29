export type VisualMode = "video" | "animation" | "hybrid";
export type BeatType = "scene" | "icons" | "diagram" | "shapes" | "contrast";

export type StoryBeat = {
  at: number;
  type: BeatType;
  motif: string;
  image?: string;
  icons?: string[];
};

export type Storyboard = {
  mode: VisualMode;
  scene: string;
  beats: StoryBeat[];
};

const BEAT_TYPES: BeatType[] = ["scene", "icons", "diagram", "shapes", "contrast"];
const MODES: VisualMode[] = ["video", "animation", "hybrid"];
const ICON_NAMES = ["receipt", "clock", "shield", "path", "people", "check", "alert", "spark"];

function clip(value: unknown, max: number): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function isTextStoryboard(raw: unknown): boolean {
  if (!raw || typeof raw !== "object") return false;
  const beats = (raw as { beats?: unknown }).beats;
  if (!Array.isArray(beats) || !beats.length) return true;
  return beats.some((beat) => {
    if (!beat || typeof beat !== "object") return true;
    const row = beat as Record<string, unknown>;
    return Boolean(row.text || row.sub || row.items || !BEAT_TYPES.includes(row.type as BeatType));
  });
}

function iconsFor(text: string): string[] {
  const value = text.toLowerCase();
  if (/\b(price|cost|pay|payday|receipt|money)\b/.test(value)) return ["receipt", "clock", "check"];
  if (/\b(safe|safety|trust|ethics|consent|approval)\b/.test(value)) return ["shield", "people", "check"];
  if (/\b(story|decision|evidence|claim|support|reminder)\b/.test(value)) return ["path", "clock", "check"];
  return ["spark", "path", "check"];
}

export function fallbackStoryboard(row: {
  title: string;
  topic: string;
  detail: string;
}): Storyboard {
  const abstract = /\b(strategy|framework|structure|process|principle|ethics|policy)\b/i.test(
    `${row.title} ${row.topic} ${row.detail}`,
  );
  const motif = clip(`${row.topic} ${row.title} ${row.detail}`, 180);
  return {
    mode: abstract ? "animation" : "hybrid",
    scene: clip(
      `${row.topic}: a concrete everyday moment showing ${row.title}. ${row.detail}`,
      400,
    ),
    beats: [
      { at: 0, type: "scene", motif },
      { at: 4, type: "icons", motif, icons: iconsFor(motif) },
      { at: 8, type: abstract ? "diagram" : "contrast", motif },
    ],
  };
}

export function normalizeStoryboard(raw: Partial<Storyboard> | null | undefined, fallback: Storyboard): Storyboard {
  const mode = MODES.includes(raw?.mode as VisualMode) ? (raw!.mode as VisualMode) : fallback.mode;
  const scene = clip(raw?.scene, 500) || fallback.scene;
  const beats = (Array.isArray(raw?.beats) ? raw!.beats : [])
    .map((beat, index) => {
      const row = beat as StoryBeat & { text?: string; sub?: string; items?: string[] };
      if (row?.text || row?.sub || row?.items) return null;
      const type = BEAT_TYPES.includes(row?.type as BeatType) ? (row!.type as BeatType) : null;
      const motif = clip(row?.motif, 180);
      if (!type || !motif) return null;
      const next: StoryBeat = {
        at: Math.max(0, Math.min(11, Number(row?.at) || index * 4)),
        type,
        motif,
      };
      const image = clip(row?.image, 180);
      if (image) next.image = image;
      const icons = Array.isArray(row?.icons)
        ? row!.icons.map((icon) => clip(icon, 16)).filter((icon) => ICON_NAMES.includes(icon)).slice(0, 4)
        : undefined;
      if (icons?.length) next.icons = icons;
      return next;
    })
    .filter((beat): beat is StoryBeat => Boolean(beat))
    .slice(0, 5);
  return { mode, scene, beats: beats.length ? beats : fallback.beats };
}

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["mode", "scene", "beats"],
  properties: {
    mode: { type: "string", enum: ["video", "animation", "hybrid"] },
    scene: { type: "string" },
    beats: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["at", "type", "motif", "image", "icons"],
        properties: {
          at: { type: "number" },
          type: { type: "string", enum: BEAT_TYPES },
          motif: { type: "string" },
          image: { type: "string" },
          icons: { type: "array", items: { type: "string", enum: ICON_NAMES } },
        },
      },
    },
  },
} as const;

export async function planStoryboard(
  row: { title: string; topic: string; study: string; detail: string },
  forcedMode?: VisualMode | null,
  env: NodeJS.ProcessEnv = process.env,
): Promise<Storyboard> {
  const fallback = fallbackStoryboard(row);
  const key = String(env.OPENAI_API_KEY ?? "").trim();
  if (!key) return forcedMode ? { ...fallback, mode: forcedMode } : fallback;
  const model = String(env.OPENAI_TEXT_MODEL ?? "").trim() || "gpt-5.4-mini";
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content: `You plan a 12-second vertical research reel. The app already shows the title, topic, quote, and detail as UI text. The story layer must add no words, letters, numbers, captions, labels, or quote cards.
Choose mode:
- video: a concrete person, place, or object can carry the finding
- animation: the finding is abstract, structural, ethical, or a framework
- hybrid: a concrete silent scene plus wordless motion graphics
scene must describe a specific silent shot: who, where, what they are doing, and the objects that make the insight visible. No readable text, signs, screens, documents, or captions in the shot.
beats: 3 to 5 timed visual beats. Use scene for an illustrated moment, icons for pictorial symbols, diagram for a wordless relationship of shapes, shapes for abstract motion, contrast for a before-and-after picture.
motif is a short visual description for the renderer and image model. It is never shown on screen.
icons may only use: receipt, clock, shield, path, people, check, alert, spark.
image must be an empty string. Do not invent quotes or numbers.`,
        },
        {
          role: "user",
          content: `Title: ${row.title}\nTopic: ${row.topic}\nStudy: ${row.study}\nDetail: ${row.detail}`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "reel_storyboard", strict: true, schema },
      },
    }),
  });
  const payload = (await response.json()) as {
    error?: { message?: string };
    choices?: { message?: { content?: string } }[];
  };
  if (!response.ok) throw new Error(payload.error?.message || `OpenAI HTTP ${response.status}`);
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new Error("The model returned no storyboard");
  const planned = normalizeStoryboard(JSON.parse(content) as Storyboard, fallback);
  return forcedMode ? { ...planned, mode: forcedMode } : planned;
}
