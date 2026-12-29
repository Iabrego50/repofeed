import { createServerSupabase } from "./supabase.js";
import { illustrateStoryboard } from "./illustrate.js";
import { isTextStoryboard, planStoryboard, type Storyboard, type VisualMode } from "./storyboard.js";
import {
  CLIP_BUCKET,
  MAX_VIDEO_ATTEMPTS,
  buildVideoPrompt,
  createXaiVideo,
  downloadXaiVideo,
  retrieveXaiVideo,
  videoGenerationEnabled,
  videoSeconds,
  type SnackVideoRow,
} from "./video.js";

type VisualRow = SnackVideoRow & {
  visual_mode: VisualMode | null;
  storyboard: Storyboard | null;
};

const SELECT =
  "id, title, topic, study, detail, media, duration, video_status, video_error, video_job_id, video_attempts, visual_mode, storyboard";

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

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function loadPending(supabase: ReturnType<typeof createServerSupabase>) {
  const { data, error } = await supabase
    .from("snacks")
    .select(SELECT)
    .in("video_status", ["queued", "generating"])
    .order("video_updated_at", { ascending: true })
    .limit(8);
  if (error) throw new Error(error.message);
  return (data ?? []) as VisualRow[];
}

async function finishAnimation(
  supabase: ReturnType<typeof createServerSupabase>,
  row: VisualRow,
  board: Storyboard,
) {
  await mark(supabase, row.id, {
    visual_mode: "animation",
    storyboard: board,
    video_status: "ready",
    video_error: null,
    video_job_id: null,
    duration: 12,
    media: false,
  });
}

export async function processPendingVideos(budgetMs = 90_000) {
  const supabase = createServerSupabase();
  const deadline = Date.now() + budgetMs;
  const result = { started: 0, polled: 0, completed: 0, failed: 0, planned: 0 };

  while (Date.now() < deadline) {
    const rows = (await loadPending(supabase)).filter(
      (row) => (row.video_attempts ?? 0) < MAX_VIDEO_ATTEMPTS || row.video_status === "generating",
    );
    if (!rows.length) break;
    let waiting = false;

    for (const row of rows) {
      try {
        let board = row.storyboard;
        let mode = row.visual_mode;
        if (!board || !mode || isTextStoryboard(board)) {
          board = await planStoryboard(row, mode);
          board = await illustrateStoryboard(supabase, row.id, board);
          mode = board.mode;
          await mark(supabase, row.id, {
            storyboard: board,
            visual_mode: mode,
            video_status: "generating",
            video_error: null,
          });
          result.planned += 1;
        }

        if (mode === "animation" || !videoGenerationEnabled()) {
          if (mode !== "animation") {
            mode = "animation";
            board = { ...board, mode: "animation" };
          }
          await finishAnimation(supabase, row, board);
          result.completed += 1;
          continue;
        }

        if (!row.video_job_id) {
          const attempts = (row.video_attempts ?? 0) + 1;
          await mark(supabase, row.id, {
            video_status: "generating",
            video_attempts: attempts,
            video_error: null,
            visual_mode: mode,
            storyboard: board,
          });
          const job = await createXaiVideo(buildVideoPrompt({ ...row, scene: board.scene }));
          await mark(supabase, row.id, {
            video_status: "generating",
            video_job_id: job.id,
          });
          result.started += 1;
          waiting = true;
          continue;
        }

        const job = await retrieveXaiVideo(row.video_job_id);
        if (job.status === "queued" || job.status === "in_progress") {
          await mark(supabase, row.id, { video_status: "generating" });
          result.polled += 1;
          waiting = true;
          continue;
        }
        if (job.status !== "completed") throw new Error(job.error || "Video generation failed");
        const bytes = await downloadXaiVideo(row.video_job_id);
        const upload = await supabase.storage.from(CLIP_BUCKET).upload(row.id + ".mp4", bytes, {
          contentType: "video/mp4",
          upsert: true,
          cacheControl: "0",
        });
        if (upload.error) throw new Error(upload.error.message);
        await mark(supabase, row.id, {
          media: true,
          duration: mode === "hybrid" ? 12 : videoSeconds(),
          video_status: "ready",
          video_error: null,
          visual_mode: mode,
          storyboard: board,
        });
        result.completed += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Visual generation failed";
        await mark(supabase, row.id, {
          video_status: "failed",
          video_error: message.slice(0, 500),
        });
        result.failed += 1;
      }
    }

    if (!waiting) continue;
    if (Date.now() + 4000 >= deadline) break;
    await sleep(4000);
  }

  return result;
}

export async function recoverStaleVideos() {
  const supabase = createServerSupabase();
  const stale = new Date(Date.now() - 4 * 60 * 1000).toISOString();
  const missingJob = new Date(Date.now() - 90 * 1000).toISOString();
  const reset = await supabase
    .from("snacks")
    .update({
      video_status: "queued",
      video_error: null,
      video_job_id: null,
      video_updated_at: new Date().toISOString(),
    })
    .eq("video_status", "generating")
    .lt("video_updated_at", stale)
    .select("id");
  if (reset.error) throw new Error(reset.error.message);
  const orphaned = await supabase
    .from("snacks")
    .update({
      video_status: "queued",
      video_error: null,
      video_updated_at: new Date().toISOString(),
    })
    .eq("video_status", "generating")
    .is("video_job_id", null)
    .lt("video_updated_at", missingJob)
    .select("id");
  if (orphaned.error) throw new Error(orphaned.error.message);
  return {
    reset: (reset.data?.length ?? 0) + (orphaned.data?.length ?? 0),
    ...(await processPendingVideos(50_000)),
  };
}
