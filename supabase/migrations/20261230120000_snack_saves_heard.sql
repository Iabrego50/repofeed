-- Save and Heard this before are separate, per-user actions.
-- Apply this file in the Supabase SQL editor. Do not run it from the app.
-- Until it is applied, the viewer keeps both lists in localStorage.

begin;

create table if not exists public.snack_saves (
  reel uuid not null references public.snacks(id) on delete cascade,
  author uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (reel, author)
);

create table if not exists public.snack_heard (
  reel uuid not null references public.snacks(id) on delete cascade,
  author uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (reel, author)
);

alter table public.snack_saves enable row level security;
alter table public.snack_heard enable row level security;

revoke all on public.snack_saves, public.snack_heard from anon, authenticated, public;
grant select, insert, delete on public.snack_saves to authenticated;
grant select, insert, delete on public.snack_heard to authenticated;

create policy saves_own on public.snack_saves
  for all to authenticated
  using (author = (select auth.uid()))
  with check (
    author = (select auth.uid())
    and exists (
      select 1 from public.snacks s
      where s.id = reel and s.live
    )
  );

create policy heard_own on public.snack_heard
  for all to authenticated
  using (author = (select auth.uid()))
  with check (
    author = (select auth.uid())
    and exists (
      select 1 from public.snacks s
      where s.id = reel and s.live
    )
  );

-- Researchers can count Heard this before across the team.
create policy heard_researcher_read on public.snack_heard
  for select to authenticated
  using (
    exists (
      select 1 from public.snack_members
      where id = (select auth.uid()) and role = 'researcher'
    )
  );

commit;
