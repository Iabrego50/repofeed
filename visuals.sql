-- Run once on a Snap Snacks database that already has the video columns.
alter table public.snacks
  add column if not exists visual_mode text
    check (visual_mode is null or visual_mode in ('video', 'animation', 'hybrid')),
  add column if not exists storyboard jsonb;
