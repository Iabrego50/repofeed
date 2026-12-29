import { createServerSupabase } from "./supabase.js";
import {
  CLIP_BUCKET,
  MAX_VIDEO_ATTEMPTS,
  buildVideoPrompt,
  createXaiVideo,
  downloadXaiVideo,
  retrieveXaiVideo,
  videoSeconds,
  type SnackVideoRow,
} from "./video.js";

async function mark(
  supabase: ReturnType<typeof createServerSupabase>,
  id: string,
  patch: Record<string, unknown>,
) {
  const { error } = await supabase
    .from("snacks")
    .update({ ...patch, video_updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function processPendingVideos() {
  const supabase = createServerSupabase();
  const { data, error } = await supabase
    .from("snacks")
    .select(
      "id, title, topic, study, detail, media, duration, video_status, video_error, video_job_id, video_attempts",
    )
    .in("video_status", ["queued", "generating"])
    .order("video_updated_at", { ascending: true })
    .limit(6);
  if (error) throw new Error(error.message);

  const rows = ((data ?? []) as SnackVideoRow[]).filter(
    (row) => (row.video_attempts ?? 0) < MAX_VIDEO_ATTEMPTS || row.video_status === "generating",
  );
  const result = { started: 0, polled: 0, completed: 0, failed: 0 };

  for (const row of rows) {
    try {
      if (row.video_status === "queued") {
        const attempts = (row.video_attempts ?? 0) + 1;
        await mark(supabase, row.id, {
          video_status: "generating",
          video_attempts: attempts,
          video_error: null,
        });
        const job = await createXaiVideo(buildVideoPrompt(row));
        await mark(supabase, row.id, {
          video_status: "generating",
          video_job_id: job.id,
        });
        result.started += 1;
        continue;
      }
      if (row.video_status === "generating" && row.video_job_id) {
        const job = await retrieveXaiVideo(row.video_job_id);
        if (job.status === "queued" || job.status === "in_progress") {
          result.polled += 1;
          continue;
        }
        if (job.status !== "completed") {
          throw new Error(job.error || "Video generation failed");
        }
        const bytes = await downloadXaiVideo(row.video_job_id);
        const upload = await supabase.storage.from(CLIP_BUCKET).upload(row.id + ".mp4", bytes, {
          contentType: "video/mp4",
          upsert: true,
          cacheControl: "0",
        });
        if (upload.error) throw new Error(upload.error.message);
        await mark(supabase, row.id, {
          media: true,
          duration: videoSeconds(),
          video_status: "ready",
          video_error: null,
        });
        result.completed += 1;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Video generation failed";
      await mark(supabase, row.id, {
        video_status: "failed",
        video_error: message.slice(0, 500),
      });
      result.failed += 1;
    }
  }
  return result;
}

export async function recoverStaleVideos() {
  const supabase = createServerSupabase();
  const stale = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const reset = await supabase
    .from("snacks")
    .update({
      video_status: "queued",
      video_error: null,
      video_updated_at: new Date().toISOString(),
    })
    .eq("video_status", "generating")
    .lt("video_updated_at", stale)
    .select("id");
  if (reset.error) throw new Error(reset.error.message);
  return { reset: reset.data?.length ?? 0, ...(await processPendingVideos()) };
}
