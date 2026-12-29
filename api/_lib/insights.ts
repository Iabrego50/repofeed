export const TITLE_MAX = 90;
export const TOPIC_MAX = 24;
export const STUDY_MAX = 80;
export const DETAIL_MAX = 330;
export const MAX_TEXT_CHARS = 80_000;
export const CHUNK_SIZE = 10_000;
export const CHUNK_OVERLAP = 800;
export const MAX_CHUNKS = 8;
export const MAX_INSIGHTS = 24;

export type Insight = {
  title: string;
  topic: string;
  study: string;
  detail: string;
  quote?: string;
};

export function clamp(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const broke = cut.replace(/\s+\S*$/, "").trim();
  return (broke || cut).slice(0, max - 1) + "…";
}

export function chunkText(text: string): string[] {
  const source = text.replace(/\r\n/g, "\n").trim();
  if (!source) return [];
  if (source.length <= CHUNK_SIZE) return [source];
  const chunks: string[] = [];
  let start = 0;
  while (start < source.length && chunks.length < MAX_CHUNKS) {
    let end = Math.min(source.length, start + CHUNK_SIZE);
    if (end < source.length) {
      const window = source.slice(start, end);
      const breakAt = Math.max(
        window.lastIndexOf("\n\n"),
        window.lastIndexOf(". "),
        window.lastIndexOf("\n"),
      );
      if (breakAt > CHUNK_SIZE * 0.5) end = start + breakAt + 1;
    }
    chunks.push(source.slice(start, end).trim());
    if (end >= source.length) break;
    start = Math.max(end - CHUNK_OVERLAP, start + 1);
  }
  return chunks.filter(Boolean);
}

function fingerprint(insight: Insight): string {
  return `${insight.title} ${insight.detail}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function similar(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  const left = new Set(a.split(" ").filter((w) => w.length > 3));
  const right = new Set(b.split(" ").filter((w) => w.length > 3));
  if (!left.size || !right.size) return false;
  let overlap = 0;
  for (const word of left) if (right.has(word)) overlap += 1;
  return overlap / Math.min(left.size, right.size) >= 0.72;
}

export function normalizeInsight(
  raw: Partial<Insight>,
  fallback: { study: string; topic: string },
): Insight | null {
  const title = clamp(String(raw.title ?? ""), TITLE_MAX);
  const detailBase = String(raw.detail ?? "").trim();
  const quote = String(raw.quote ?? "").trim();
  let detail = detailBase;
  if (quote && !detail.includes(quote.replace(/^["“]|["”]$/g, ""))) {
    const quoted = quote.startsWith("“") || quote.startsWith('"') ? quote : `“${quote}”`;
    const joined = detail ? `${detail} ${quoted}` : quoted;
    detail = joined;
  }
  detail = clamp(detail, DETAIL_MAX);
  if (!title || !detail) return null;
  return {
    title,
    topic: clamp(String(raw.topic || fallback.topic), TOPIC_MAX) || fallback.topic,
    study: clamp(String(raw.study || fallback.study), STUDY_MAX) || fallback.study,
    detail,
    quote: quote ? clamp(quote, 180) : undefined,
  };
}

export function dedupeInsights(items: Insight[]): Insight[] {
  const kept: Insight[] = [];
  for (const item of items) {
    const key = fingerprint(item);
    if (kept.some((other) => similar(fingerprint(other), key))) continue;
    kept.push(item);
    if (kept.length >= MAX_INSIGHTS) break;
  }
  return kept;
}

const insightSchema = {
  type: "object",
  additionalProperties: false,
  required: ["insights"],
  properties: {
    insights: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "topic", "study", "detail", "quote"],
        properties: {
          title: { type: "string" },
          topic: { type: "string" },
          study: { type: "string" },
          detail: { type: "string" },
          quote: { type: "string" },
        },
      },
    },
  },
} as const;

type ChatResult = {
  insights: Insight[];
  usage: { input: number; output: number };
};

async function openaiJson(
  messages: { role: "system" | "user"; content: string }[],
  env: NodeJS.ProcessEnv = process.env,
): Promise<ChatResult> {
  const key = String(env.OPENAI_API_KEY ?? "").trim();
  if (!key) throw new Error("OPENAI_API_KEY is not configured");
  const model = String(env.OPENAI_TEXT_MODEL ?? "").trim() || "gpt-5.4-mini";
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages,
      response_format: {
        type: "json_schema",
        json_schema: { name: "research_insights", strict: true, schema: insightSchema },
      },
    }),
  });
  const payload = (await response.json()) as {
    error?: { message?: string };
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  if (!response.ok) {
    throw new Error(payload.error?.message || `OpenAI HTTP ${response.status}`);
  }
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new Error("The model returned no insights");
  const parsed = JSON.parse(content) as { insights?: Partial<Insight>[] };
  return {
    insights: (parsed.insights ?? []) as Insight[],
    usage: {
      input: payload.usage?.prompt_tokens ?? 0,
      output: payload.usage?.completion_tokens ?? 0,
    },
  };
}

const SYSTEM = `You extract executive research insights from study notes.
Return distinct findings a product or operations leader can act on.
Each insight needs a clear title, a short topic or segment, the study name, a detail that states the finding, and a supporting quote when the source has one.
Do not invent quotes, numbers, or findings that are not in the source.
Keep title <= 90 characters, topic <= 24, study <= 80, detail <= 330.
Prefer 4 to 12 insights for a typical study. Skip methodology boilerplate unless it changes the finding.`;

export async function extractInsights(
  input: { text: string; study: string; topic: string },
  env: NodeJS.ProcessEnv = process.env,
): Promise<{ insights: Insight[]; usage: { input: number; output: number }; chunks: number }> {
  const text = input.text.trim().slice(0, MAX_TEXT_CHARS);
  if (!text) throw new Error("Add research text first");
  const study = clamp(input.study, STUDY_MAX);
  const topic = clamp(input.topic, TOPIC_MAX);
  if (!study || !topic) throw new Error("Study and topic are required");

  const chunks = chunkText(text);
  const mapped: Insight[] = [];
  let inputTokens = 0;
  let outputTokens = 0;

  for (const [index, chunk] of chunks.entries()) {
    const result = await openaiJson(
      [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `Study: ${study}\nDefault topic: ${topic}\nChunk ${index + 1} of ${chunks.length}:\n\n${chunk}`,
        },
      ],
      env,
    );
    inputTokens += result.usage.input;
    outputTokens += result.usage.output;
    for (const raw of result.insights) {
      const insight = normalizeInsight(raw, { study, topic });
      if (insight) mapped.push(insight);
    }
  }

  let reduced = mapped;
  if (chunks.length > 1 || mapped.length > 8) {
    const result = await openaiJson(
      [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `Merge and dedupe these candidate insights for study "${study}". Keep the strongest distinct findings. Preserve real quotes.\n\n${JSON.stringify(mapped)}`,
        },
      ],
      env,
    );
    inputTokens += result.usage.input;
    outputTokens += result.usage.output;
    reduced = result.insights
      .map((raw) => normalizeInsight(raw, { study, topic }))
      .filter((item): item is Insight => Boolean(item));
  }

  return {
    insights: dedupeInsights(reduced.length ? reduced : mapped),
    usage: { input: inputTokens, output: outputTokens },
    chunks: chunks.length,
  };
}
