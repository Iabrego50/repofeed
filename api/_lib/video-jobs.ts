import { createServerSupabase } from "./supabase.js";
import { ensureFaststart } from "./mp4-faststart.js";
import { checkClipFrames, scoreFrameCheck } from "./video-check.js";
import {
  CLIP_BUCKET,
  MAX_VIDEO_ATTEMPTS,
  buildVideoPromptForReel,
  canStartVisualRetry,
  createXaiVideo,
  downloadXaiVideo,
  isVisualRetry,
  parseVisualRetry,
  retrieveXaiVideo,
  videoGenerationEnabled,
  videoSeconds,
  visualFlagMessage,
  visualRetryMarker,
  type SnackVideoRow,
} from "./video.js";

const SELECT =
  "id, title, topic, study, detail, media, duration, video_status, video_error, video_job_id, video_attempts";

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
  return (data ?? []) as SnackVideoRow[];
}

async function uploadClip(
  supabase: ReturnType<typeof createServerSupabase>,
  id: string,
  bytes: Uint8Array,
) {
  const upload = await supabase.storage.from(CLIP_BUCKET).upload(id + ".mp4", bytes, {
    contentType: "video/mp4",
    upsert: true,
    cacheControl: "86400",
  });
  if (upload.error) throw new Error(upload.error.message);
}

async function acceptFlaggedClip(
  supabase: ReturnType<typeof createServerSupabase>,
  row: SnackVideoRow,
  reasons: string[],
  bytes?: Uint8Array,
) {
  if (bytes) await uploadClip(supabase, row.id, bytes);
  const flag = visualFlagMessage(reasons);
  console.warn(`[video-check] accepting flagged clip for ${row.id}: ${flag}`);
  await mark(supabase, row.id, {
    media: true,
    duration: videoSeconds(),
    video_status: "ready",
    video_error: flag,
    video_job_id: null,
  });
}

/**
 * After a completed generation: vision-check frames, optionally regen once,
 * then mark ready. Check infrastructure errors fail open (keep the clip).
 * At most one extra paid generation from the frame check per reel.
 */
export async function finalizeCompletedClip(
  supabase: ReturnType<typeof createServerSupabase>,
  row: SnackVideoRow,
  bytes: Uint8Array,
): Promise<"ready" | "retry"> {
  const check = await checkClipFrames(bytes);
  const prior = parseVisualRetry(row.video_error);

  if (check.error) {
    console.warn(`[video-check] fail-open for ${row.id}: ${check.error}`);
    await uploadClip(supabase, row.id, bytes);
    await mark(supabase, row.id, {
      media: true,
      duration: videoSeconds(),
      video_status: "ready",
      video_error: null,
    });
    return "ready";
  }

  if (!check.ok && canStartVisualRetry(row)) {
    // Keep this clip as a fallback in storage, then regenerate once.
    await uploadClip(supabase, row.id, bytes);
    console.warn(
      `[video-check] regenerating ${row.id} once (${check.reasons.join(",") || "failed"})`,
    );
    await mark(supabase, row.id, {
      video_status: "queued",
      video_job_id: null,
      video_error: visualRetryMarker(scoreFrameCheck(check), check.reasons),
      media: false,
    });
    return "retry";
  }

  if (!check.ok) {
    // Already used the one visual retry, or no attempt slots left — keep best clip.
    if (prior.retried) {
      const retryScore = scoreFrameCheck(check);
      const keepRetry = retryScore >= prior.score;
      if (keepRetry) {
        await acceptFlaggedClip(supabase, row, check.reasons, bytes);
      } else {
        await acceptFlaggedClip(supabase, row, prior.reasons);
      }
      return "ready";
    }
    await acceptFlaggedClip(supabase, row, check.reasons, bytes);
    return "ready";
  }

  await uploadClip(supabase, row.id, bytes);
  await mark(supabase, row.id, {
    media: true,
    duration: videoSeconds(),
    video_status: "ready",
    video_error: null,
  });
  return "ready";
}

/** When a visual-retry generation errors, keep the saved first clip instead of failing. */
export async function acceptSavedFallbackClip(
  supabase: ReturnType<typeof createServerSupabase>,
  row: SnackVideoRow,
  cause: string,
): Promise<boolean> {
  const prior = parseVisualRetry(row.video_error);
  if (!prior.retried) return false;
  console.warn(
    `[video-check] retry generation failed for ${row.id} (${cause.slice(0, 120)}); keeping saved clip`,
  );
  await acceptFlaggedClip(supabase, row, prior.reasons.length ? prior.reasons : ["retry_failed"]);
  return true;
}

export async function processPendingVideos(budgetMs = 90_000) {
  const supabase = createServerSupabase();
  const deadline = Date.now() + budgetMs;
  const result = { started: 0, polled: 0, completed: 0, failed: 0, visualRetries: 0 };

  while (Date.now() < deadline) {
    const rows = (await loadPending(supabase)).filter(
      (row) => (row.video_attempts ?? 0) < MAX_VIDEO_ATTEMPTS || row.video_status === "generating",
    );
    if (!rows.length) break;
    let waiting = false;

    for (const row of rows) {
      try {
        if (!videoGenerationEnabled()) throw new Error("AI video generation is off");

        if (!row.video_job_id) {
          if ((row.video_attempts ?? 0) >= MAX_VIDEO_ATTEMPTS) {
            // Visual-retry queued with no remaining attempts: keep saved clip.
            if (await acceptSavedFallbackClip(supabase, row, "Max video attempts reached")) {
              result.completed += 1;
              continue;
            }
            throw new Error("Max video attempts reached");
          }
          const attempts = (row.video_attempts ?? 0) + 1;
          const retryError = isVisualRetry(row.video_error) ? row.video_error : null;
          await mark(supabase, row.id, {
            video_status: "generating",
            video_attempts: attempts,
            // Preserve visual_retry marker (with first-pass score) across the new job.
            video_error: retryError,
          });
          const prompt = await buildVideoPromptForReel(row);
          const job = await createXaiVideo(prompt);
          await mark(supabase, row.id, {
            video_status: "generating",
            video_job_id: job.id,
            video_error: retryError,
          });
          result.started += 1;
          waiting = true;
          continue;
        }

        const job = await retrieveXaiVideo(row.video_job_id);
        if (job.status === "queued" || job.status === "in_progress") {
          await mark(supabase, row.id, {
            video_status: "generating",
            // Keep visual-retry marker while polling.
            ...(isVisualRetry(row.video_error) ? { video_error: row.video_error } : {}),
          });
          result.polled += 1;
          waiting = true;
          continue;
        }
        if (job.status !== "completed") throw new Error(job.error || "Video generation failed");
        const bytes = ensureFaststart(await downloadXaiVideo(row.video_job_id));
        const outcome = await finalizeCompletedClip(supabase, row, bytes);
        if (outcome === "retry") {
          result.visualRetries += 1;
          waiting = true;
          continue;
        }
        result.completed += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Video generation failed";
        if (await acceptSavedFallbackClip(supabase, row, message)) {
          result.completed += 1;
          continue;
        }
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

async function recoverStaleRow(
  supabase: ReturnType<typeof createServerSupabase>,
  row: SnackVideoRow,
): Promise<"fallback" | "requeue"> {
  // A stale job that already spent the one visual-retry must not buy another regen.
  if (isVisualRetry(row.video_error)) {
    await acceptSavedFallbackClip(supabase, row, "stale visual-retry job");
    return "fallback";
  }
  await mark(supabase, row.id, {
    video_status: "queued",
    video_error: null,
    video_job_id: null,
  });
  return "requeue";
}

export async function recoverStaleVideos() {
  const supabase = createServerSupabase();
  const stale = new Date(Date.now() - 4 * 60 * 1000).toISOString();
  const missingJob = new Date(Date.now() - 90 * 1000).toISOString();

  const staleRows = await supabase
    .from("snacks")
    .select(SELECT)
    .eq("video_status", "generating")
    .lt("video_updated_at", stale);
  if (staleRows.error) throw new Error(staleRows.error.message);

  const orphanedRows = await supabase
    .from("snacks")
    .select(SELECT)
    .eq("video_status", "generating")
    .is("video_job_id", null)
    .lt("video_updated_at", missingJob);
  if (orphanedRows.error) throw new Error(orphanedRows.error.message);

  const seen = new Set<string>();
  let reset = 0;
  for (const row of [...(staleRows.data ?? []), ...(orphanedRows.data ?? [])] as SnackVideoRow[]) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    await recoverStaleRow(supabase, row);
    reset += 1;
  }

  return {
    reset,
    ...(await processPendingVideos(50_000)),
  };
}
