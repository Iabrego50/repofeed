-- Run once on a Snap Snacks database that already has setup.sql applied.
-- Fresh projects can run the updated setup.sql instead.
alter table public.snacks
  add column if not exists video_status text
    check (video_status is null or video_status in ('queued', 'generating', 'ready', 'failed')),
  add column if not exists video_error text,
  add column if not exists video_job_id text,
  add column if not exists video_attempts integer not null default 0,
  add column if not exists video_updated_at timestamptz;

create index if not exists snacks_video_status_idx
  on public.snacks (video_status)
  where video_status in ('queued', 'generating', 'failed');
