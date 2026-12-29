import { CLIP_BUCKET } from "./video.js";
import type { Storyboard } from "./storyboard.js";
import type { createServerSupabase } from "./supabase.js";

export async function illustrateStoryboard(
  supabase: ReturnType<typeof createServerSupabase>,
  id: string,
  board: Storyboard,
  env: NodeJS.ProcessEnv = process.env,
): Promise<Storyboard> {
  const key = String(env.OPENAI_API_KEY ?? "").trim();
  if (!key) return board;
  const model = String(env.OPENAI_IMAGE_MODEL ?? "").trim() || "gpt-image-2.6-flare";
  const beats = [];
  let frame = 0;
  for (const beat of board.beats) {
    if (beat.type !== "scene" || frame >= 2) {
      beats.push(beat);
      continue;
    }
    try {
      const response = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          prompt: `Vertical illustrated frame for a research reel. ${beat.motif}. Soft editorial illustration, muted navy and lime palette, simple shapes, calm composition with empty space in the lower third. No text, letters, numbers, captions, labels, logos, signs, screens, documents, or watermarks.`,
          size: "1024x1536",
          quality: "low",
          output_format: "jpeg",
        }),
      });
      const payload = (await response.json()) as {
        data?: { b64_json?: string }[];
        error?: { message?: string };
      };
      const encoded = payload.data?.[0]?.b64_json;
      if (!response.ok || !encoded) throw new Error(payload.error?.message || "Image generation failed");
      const name = `${id}-story-${frame}.jpg`;
      const upload = await supabase.storage.from(CLIP_BUCKET).upload(name, Buffer.from(encoded, "base64"), {
        contentType: "image/jpeg",
        upsert: true,
        cacheControl: "0",
      });
      if (upload.error) throw new Error(upload.error.message);
      beats.push({ ...beat, image: name });
      frame += 1;
    } catch {
      beats.push(beat);
    }
  }
  return { ...board, beats };
}
