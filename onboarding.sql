-- Viewer onboarding and single-use invite tokens. Safe to run on an existing Snap Snacks project.
-- Do not re-run setup.sql on a live database.
begin;

alter table public.snack_members
  add column if not exists onboarded_at timestamptz,
  add column if not exists topics text[] not null default '{}';

grant update (display_name, onboarded_at, topics) on public.snack_members to authenticated;

drop policy if exists self_update on public.snack_members;
create policy self_update on public.snack_members
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create table if not exists public.snack_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null check (length(trim(email)) between 3 and 120),
  display_name text not null check (length(trim(display_name)) between 1 and 60),
  role text not null check (role in ('viewer', 'researcher')),
  token_hash text not null unique,
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  accepted_user uuid references auth.users(id) on delete set null
);

create index if not exists snack_invites_email_idx on public.snack_invites (lower(email));

alter table public.snack_invites enable row level security;
revoke all on public.snack_invites from anon, authenticated, public;

commit;
