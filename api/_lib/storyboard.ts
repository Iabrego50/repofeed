export type VisualMode = "video" | "animation" | "hybrid";
export type BeatType = "kinetic" | "quote" | "steps" | "before_after" | "stat" | "diagram";

export type StoryBeat = {
  at: number;
  type: BeatType;
  text: string;
  sub?: string;
  items?: string[];
};

export type Storyboard = {
  mode: VisualMode;
  scene: string;
  beats: StoryBeat[];
};

const BEAT_TYPES: BeatType[] = ["kinetic", "quote", "steps", "before_after", "stat", "diagram"];
const MODES: VisualMode[] = ["video", "animation", "hybrid"];

function clip(value: unknown, max: number): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function fallbackStoryboard(row: {
  title: string;
  topic: string;
  detail: string;
}): Storyboard {
  const quote = row.detail.match(/[“"]([^”"]{12,140})[”"]/)?.[1];
  const abstract = /\b(strategy|framework|structure|process|principle|ethics|policy)\b/i.test(
    `${row.title} ${row.topic} ${row.detail}`,
  );
  const beats: StoryBeat[] = [
    { at: 0, type: "kinetic", text: clip(row.title, 90) },
    quote
      ? { at: 4, type: "quote", text: clip(quote, 140) }
      : { at: 4, type: "steps", text: "What to do", items: [clip(row.detail, 90)] },
    { at: 8, type: "kinetic", text: clip(row.detail, 110), sub: clip(row.topic, 24) },
  ];
  return {
    mode: abstract ? "animation" : "hybrid",
    scene: clip(
      `${row.topic}: a concrete everyday moment showing ${row.title}. ${row.detail}`,
      400,
    ),
    beats,
  };
}

export function normalizeStoryboard(raw: Partial<Storyboard> | null | undefined, fallback: Storyboard): Storyboard {
  const mode = MODES.includes(raw?.mode as VisualMode) ? (raw!.mode as VisualMode) : fallback.mode;
  const scene = clip(raw?.scene, 500) || fallback.scene;
  const beats = (Array.isArray(raw?.beats) ? raw!.beats : [])
    .map((beat, index) => {
      const type = BEAT_TYPES.includes(beat?.type as BeatType) ? (beat!.type as BeatType) : "kinetic";
      const text = clip(beat?.text, 140);
      if (!text) return null;
      const items = Array.isArray(beat?.items)
        ? beat!.items.map((item) => clip(item, 60)).filter(Boolean).slice(0, 4)
        : undefined;
      const next: StoryBeat = {
        at: Math.max(0, Math.min(11, Number(beat?.at) || index * 4)),
        type,
        text,
      };
      const sub = clip(beat?.sub, 80);
      if (sub) next.sub = sub;
      if (items?.length) next.items = items;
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
        required: ["at", "type", "text", "sub", "items"],
        properties: {
          at: { type: "number" },
          type: { type: "string", enum: BEAT_TYPES },
          text: { type: "string" },
          sub: { type: "string" },
          items: { type: "array", items: { type: "string" } },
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
          content: `You plan a 12-second vertical research reel.
Choose mode:
- video: a concrete person, place, or object can carry the finding
- animation: the finding is abstract, structural, ethical, or a framework
- hybrid: a concrete scene plus on-screen story beats
scene must describe a specific silent shot: who, where, what they are doing, and the objects that make the insight visible. No readable text in the shot.
beats: 3 to 5 timed cards. Use kinetic for the key line, quote for a real quote, steps for a sequence, before_after for a contrast, stat for a number, diagram for a simple relationship.
Keep text short enough to read on a phone. Do not invent quotes or numbers.`,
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
