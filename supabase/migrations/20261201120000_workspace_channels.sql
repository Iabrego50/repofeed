-- Workspace-owned channels (phone division feeds).
-- Studies still store the channel as studies.division (slug text).
-- Creating/deleting channels is editor+; members can read the list.
--
-- DO NOT apply to the live project until Isaac reviews.
-- Delete behavior (app): detach studies (division → null); do not delete
-- studies, reels/scenes, or workspace join codes.

create table if not exists public.workspace_channels (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  slug text not null,
  name text not null,
  hint text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workspace_channels_slug_format check (
    slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    and char_length(slug) between 1 and 48
  ),
  constraint workspace_channels_name_len check (
    char_length(trim(name)) between 1 and 60
  ),
  constraint workspace_channels_workspace_slug_unique unique (workspace_id, slug)
);

create index if not exists workspace_channels_workspace_sort_idx
  on public.workspace_channels (workspace_id, sort_order, name);

comment on table public.workspace_channels is
  'Named phone/channel feeds for a workspace. studies.division stores the slug.';

-- Allow any slug (or null); membership is enforced in app against this table.
alter table public.studies
  drop constraint if exists studies_division_check;

comment on column public.studies.division is
  'Optional channel feed slug for this workspace (workspace_channels.slug). Null = not on a phone channel.';

-- Seed the five historical defaults for every existing workspace.
insert into public.workspace_channels (workspace_id, slug, name, hint, sort_order)
select
  w.id,
  v.slug,
  v.name,
  v.hint,
  v.sort_order
from public.workspaces w
cross join (
  values
    ('auto', 'Auto', 'Automotive', 1),
    ('gi', 'GI', 'General Industrial', 2),
    ('wood', 'Wood', 'Wood', 3),
    ('marine', 'Marine', 'Marine', 4),
    ('website', 'Website', 'Website', 5)
) as v(slug, name, hint, sort_order)
on conflict (workspace_id, slug) do nothing;

-- New workspaces get the same starter set.
create or replace function public.seed_default_workspace_channels()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.workspace_channels (workspace_id, slug, name, hint, sort_order)
  values
    (new.id, 'auto', 'Auto', 'Automotive', 1),
    (new.id, 'gi', 'GI', 'General Industrial', 2),
    (new.id, 'wood', 'Wood', 'Wood', 3),
    (new.id, 'marine', 'Marine', 'Marine', 4),
    (new.id, 'website', 'Website', 'Website', 5)
  on conflict (workspace_id, slug) do nothing;
  return new;
end;
$$;

drop trigger if exists workspaces_seed_default_channels on public.workspaces;
create trigger workspaces_seed_default_channels
  after insert on public.workspaces
  for each row
  execute function public.seed_default_workspace_channels();

revoke all on function public.seed_default_workspace_channels() from public;
grant execute on function public.seed_default_workspace_channels() to authenticated, service_role;

alter table public.workspace_channels enable row level security;

create policy "Workspace members can view channels"
  on public.workspace_channels for select
  using (public.is_workspace_member(workspace_id));

create policy "Workspace editors can create channels"
  on public.workspace_channels for insert
  with check (public.can_edit_workspace(workspace_id));

create policy "Workspace editors can update channels"
  on public.workspace_channels for update
  using (public.can_edit_workspace(workspace_id));

create policy "Workspace editors can delete channels"
  on public.workspace_channels for delete
  using (public.can_edit_workspace(workspace_id));
