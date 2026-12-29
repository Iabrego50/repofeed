-- Still-image visuals for existing Snap Snacks projects. Same as
-- supabase/migrations/20261229200000_snack_still_images.sql.
alter table public.snacks
  add column if not exists image_path text;

alter table public.snacks drop constraint if exists snacks_visual_mode_check;
alter table public.snacks
  add constraint snacks_visual_mode_check
  check (
    visual_mode is null
    or visual_mode in ('video', 'animation', 'hybrid', 'image')
  );

update storage.buckets
set allowed_mime_types = array['video/mp4', 'image/jpeg']
where id = 'snap-clips';

drop policy if exists clip_read on storage.objects;
create policy clip_read on storage.objects for select to authenticated using (
  bucket_id = 'snap-clips'
  and exists (
    select 1
    from public.snacks s
    where s.live
      and (
        (s.media and (s.id::text || '.mp4') = objects.name)
        or (
          s.image_path is not null
          and s.image_path = objects.name
        )
      )
  )
);
