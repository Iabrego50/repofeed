-- Let signed-in members read illustrated story frames for published reels.
begin;
update storage.buckets
set allowed_mime_types = array['video/mp4', 'image/jpeg']
where id = 'snap-clips';
drop policy if exists story_frame_read on storage.objects;
create policy story_frame_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'snap-clips'
    and name ~ '^[0-9a-f-]{36}-story-[0-9]+\.jpg$'
    and exists (
      select 1
      from public.snacks s
      join public.snack_members m on m.id = (select auth.uid())
      where s.live
        and s.id::text = split_part(name, '-story-', 1)
    )
  );
commit;
