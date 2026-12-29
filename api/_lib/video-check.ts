import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isModelNotFoundError, warnModelNotFound } from "./video.js";

const DEFAULT_XAI_BASE = "https://api.x.ai/v1";
export const DEFAULT_VISION_MODEL = "grok-4.20-0309-non-reasoning";

export type FrameCheckResult = {
  ok: boolean;
  hasText: boolean;
  hasSplit: boolean;
  reasons: string[];
  /** Set when the check itself errored — callers should fail open. */
  error?: string;
};

function xaiKey(): string {
  const value = String(process.env.XAI_API_KEY ?? "").trim();
  if (!value) throw new Error("XAI_API_KEY is not configured");
  return value;
}

function xaiBase(): string {
  return String(process.env.XAI_VIDEO_BASE_URL || process.env.XAI_BASE_URL || DEFAULT_XAI_BASE)
    .trim()
    .replace(/\/$/, "");
}

export function visionModel(): string {
  return String(process.env.XAI_VISION_MODEL || "").trim() || DEFAULT_VISION_MODEL;
}

/** Higher is better. Prefer no text, then no split layout. */
export function scoreFrameCheck(result: Pick<FrameCheckResult, "hasText" | "hasSplit" | "ok">): number {
  if (result.ok && !result.hasText && !result.hasSplit) return 3;
  let score = 0;
  if (!result.hasText) score += 2;
  if (!result.hasSplit) score += 1;
  return score;
}

/**
 * Parse a vision-model reply into structured flags.
 * Accepts JSON or plain yes/no phrasing.
 */
export function parseFrameCheckResponse(content: string): Omit<FrameCheckResult, "error"> {
  const raw = String(content || "").trim();
  if (!raw) {
    return { ok: false, hasText: true, hasSplit: true, reasons: ["empty_response"] };
  }

  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
      const hasText = Boolean(parsed.hasText ?? parsed.has_text ?? parsed.text);
      const hasSplit = Boolean(
        parsed.hasSplit ?? parsed.has_split ?? parsed.split ?? parsed.triptych,
      );
      const reasons: string[] = [];
      if (hasText) reasons.push("text");
      if (hasSplit) reasons.push("split");
      return { ok: !hasText && !hasSplit, hasText, hasSplit, reasons };
    } catch {
      // fall through to heuristic parse
    }
  }

  const lower = raw.toLowerCase();
  const noText =
    /\bhastext\s*[:=]\s*false\b/.test(lower) ||
    /\bno (visible )?text\b/.test(lower) ||
    /\bwithout (any )?(visible )?text\b/.test(lower) ||
    /\btext:\s*no\b/.test(lower);
  const hasText =
    !noText &&
    (/\bhastext\s*[:=]\s*true\b/.test(lower) ||
      /\b(has text|contains text|readable (letters|text)|captions?)\b/.test(lower));
  const noSplit =
    /\bhassplit\s*[:=]\s*false\b/.test(lower) ||
    /\bno (split|triptych|panels?)\b/.test(lower) ||
    /\bwithout (a )?(split|triptych)\b/.test(lower);
  const hasSplit =
    !noSplit &&
    (/\bhassplit\s*[:=]\s*true\b/.test(lower) ||
      /\b(split[- ]screen|triptych|blurred band|letterbox panel|three panels)\b/.test(lower));

  const resolvedText =
    hasText || (!noText && /\byes\b/.test(lower) && /\btext\b/.test(lower) && !/\bno text\b/.test(lower));
  const resolvedSplit =
    hasSplit ||
    (!noSplit && /\byes\b/.test(lower) && /\b(split|triptych)\b/.test(lower));
  const reasons: string[] = [];
  if (resolvedText) reasons.push("text");
  if (resolvedSplit) reasons.push("split");
  return {
    ok: !resolvedText && !resolvedSplit,
    hasText: resolvedText,
    hasSplit: resolvedSplit,
    reasons,
  };
}

/**
 * Resolve ffmpeg without bundling a native binary into the Vercel function.
 * Prefer FFMPEG_BIN; otherwise rely on PATH. Missing binaries fail open upstream.
 */
export function resolveFfmpegBin(): string {
  const fromEnv = String(process.env.FFMPEG_BIN || "").trim();
  if (fromEnv) return fromEnv;
  return "ffmpeg";
}

function runFfmpeg(args: string[]): Promise<void> {
  const bin = resolveFfmpegBin();
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", (error) => {
      reject(
        new Error(
          error instanceof Error
            ? `ffmpeg unavailable (${error.message}); frame check failing open`
            : "ffmpeg unavailable; frame check failing open",
        ),
      );
    });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr.slice(-400) || `ffmpeg exited ${code}`));
    });
  });
}

/** Extract a few JPEG stills from an MP4 buffer when ffmpeg is available on PATH. */
export async function extractClipFrames(
  mp4: Uint8Array,
  timesSec: number[] = [0.8, 2.5, 4.2],
): Promise<Buffer[]> {
  const dir = await mkdtemp(join(tmpdir(), "snap-clip-"));
  try {
    const input = join(dir, "in.mp4");
    await writeFile(input, mp4);
    const frames: Buffer[] = [];
    for (let i = 0; i < timesSec.length; i++) {
      const out = join(dir, `f${i}.jpg`);
      await runFfmpeg([
        "-y",
        "-ss",
        String(timesSec[i]),
        "-i",
        input,
        "-frames:v",
        "1",
        "-q:v",
        "5",
        out,
      ]);
      frames.push(await readFile(out));
    }
    return frames;
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}

const CHECK_PROMPT = `Inspect these video stills from a vertical 9:16 reel.
Reply with ONLY a JSON object: {"hasText":boolean,"hasSplit":boolean}
hasText is true if any frame shows readable letters, numbers, captions, watermarks, logos, or UI text.
hasSplit is true if any frame shows a split-screen, triptych, stacked panels, or a middle band with blurred/zoomed copies above and below.
Otherwise both false.`;

async function askVision(frames: Buffer[]): Promise<string> {
  const content: Array<Record<string, unknown>> = frames.map((frame) => ({
    type: "image_url",
    image_url: {
      url: `data:image/jpeg;base64,${frame.toString("base64")}`,
      detail: "low",
    },
  }));
  content.push({ type: "text", text: CHECK_PROMPT });

  const response = await fetch(`${xaiBase()}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${xaiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: visionModel(),
      temperature: 0,
      messages: [{ role: "user", content }],
    }),
  });
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    let message = text.slice(0, 300) || `Vision HTTP ${response.status}`;
    try {
      const json = JSON.parse(text) as { error?: { message?: string }; message?: string };
      message = json.error?.message || json.message || message;
    } catch {
      // keep raw text
    }
    if (response.status === 404 || isModelNotFoundError(message)) {
      warnModelNotFound("vision", visionModel(), message);
    }
    throw new Error(message);
  }
  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const reply = payload.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error("Vision model returned empty content");
  return reply;
}

/**
 * Quality-check a generated clip. On infrastructure/API errors (including
 * missing ffmpeg on Vercel), returns `{ ok: true, error }` so callers fail open.
 */
export async function checkClipFrames(mp4: Uint8Array): Promise<FrameCheckResult> {
  try {
    const frames = await extractClipFrames(mp4);
    if (!frames.length) throw new Error("No frames extracted");
    const reply = await askVision(frames);
    return parseFrameCheckResponse(reply);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Visual check failed";
    return {
      ok: true,
      hasText: false,
      hasSplit: false,
      reasons: [],
      error: message.slice(0, 300),
    };
  }
}
