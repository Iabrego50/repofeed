-- Storyboard and visual mode for insight reels. Safe to run on an existing Snap Snacks project.
alter table public.snacks
  add column if not exists visual_mode text
    check (visual_mode is null or visual_mode in ('video', 'animation', 'hybrid')),
  add column if not exists storyboard jsonb;
