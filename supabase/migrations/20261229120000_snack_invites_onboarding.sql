-- Viewer onboarding fields, researcher-managed invites, and self-service profile updates.
-- Safe to run on an existing Snap Snacks project. Does not change existing roles.

begin;

alter table public.snack_members
  add column if not exists onboarded_at timestamptz,
  add column if not exists topics text[] not null default '{}';

alter table public.snack_members
  drop constraint if exists snack_members_topics_check;
alter table public.snack_members
  add constraint snack_members_topics_check
  check (cardinality(topics) <= 12);

create or replace function public.snack_guard_member()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    if new.id is distinct from old.id or new.role is distinct from old.role then
      raise exception 'Membership role cannot be changed';
    end if;
  end if;
  if new.topics is not null then
    new.topics := array(
      select distinct trim(topic)
      from unnest(new.topics) as topic
      where length(trim(topic)) between 1 and 24
    );
  end if;
  return new;
end
$$;

drop trigger if exists snack_guard_member on public.snack_members;
create trigger snack_guard_member
  before update on public.snack_members
  for each row execute function public.snack_guard_member();

grant update (display_name, onboarded_at, topics) on public.snack_members to authenticated;

drop policy if exists self_update on public.snack_members;
create policy self_update on public.snack_members
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create table if not exists public.snack_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(trim(email)) and email ~ '^[^@]+@[^@]+\.[^@]+$'),
  display_name text check (display_name is null or length(trim(display_name)) between 1 and 60),
  role text not null check (role in ('viewer', 'researcher')),
  token_hash text not null unique,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  last_sent_at timestamptz,
  accepted_user uuid references auth.users(id) on delete set null
);

create index if not exists snack_invites_email_idx on public.snack_invites (email);
create index if not exists snack_invites_status_idx on public.snack_invites (accepted_at, revoked_at, expires_at);

alter table public.snack_invites enable row level security;
revoke all on public.snack_invites from anon, authenticated, public;
grant select (
  id, email, display_name, role, expires_at, accepted_at, revoked_at,
  created_by, created_at, last_sent_at, accepted_user
) on public.snack_invites to authenticated;

drop policy if exists invites_researcher_read on public.snack_invites;
create policy invites_researcher_read on public.snack_invites
  for select to authenticated
  using (
    exists (
      select 1 from public.snack_members
      where id = (select auth.uid()) and role = 'researcher'
    )
  );

commit;
