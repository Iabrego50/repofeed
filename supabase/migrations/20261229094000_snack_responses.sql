-- Researcher inbox for reel discussions. Safe to run on an existing Snap Snacks project.
begin;
alter table public.snack_discussion
  add column if not exists handled_at timestamptz;
grant update(handled_at) on public.snack_discussion to authenticated;
drop policy if exists discussion_researcher_read on public.snack_discussion;
create policy discussion_researcher_read on public.snack_discussion
  for select to authenticated
  using (
    exists (
      select 1 from public.snack_members
      where id = (select auth.uid()) and role = 'researcher'
    )
  );
drop policy if exists discussion_researcher_post on public.snack_discussion;
create policy discussion_researcher_post on public.snack_discussion
  for insert to authenticated
  with check (
    author = auth.uid()
    and exists (
      select 1 from public.snack_members
      where id = (select auth.uid()) and role = 'researcher'
    )
    and exists (select 1 from public.snacks s where s.id = reel)
  );
drop policy if exists discussion_researcher_handle on public.snack_discussion;
create policy discussion_researcher_handle on public.snack_discussion
  for update to authenticated
  using (
    exists (
      select 1 from public.snack_members
      where id = (select auth.uid()) and role = 'researcher'
    )
  )
  with check (
    exists (
      select 1 from public.snack_members
      where id = (select auth.uid()) and role = 'researcher'
    )
  );
commit;
