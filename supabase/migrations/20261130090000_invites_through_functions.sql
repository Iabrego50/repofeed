-- Invites: look up and accept through functions; close open table access.
--
-- Before this:
--   * anyone, signed in or not, could read every live invite row (token and
--     workspace id included) from workspace_invites;
--   * any signed-in user could insert themselves into any workspace with any
--     role, owner included, because the membership insert policy only checked
--     that user_id was their own;
--   * the invite page read the workspace name through a join the invitee had
--     no right to see, so every real invitee was told the link was dead.

create or replace function public.workspace_has_no_members(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select not exists (
    select 1 from public.workspace_members m where m.workspace_id = p_workspace_id
  );
$$;

revoke all on function public.workspace_has_no_members(uuid) from public, anon;
grant execute on function public.workspace_has_no_members(uuid) to authenticated;

-- What an invite link offers, for the page shown before joining.
create or replace function public.peek_invite(p_token text)
returns table (status text, workspace_name text, role text)
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  inv record;
begin
  select i.revoked, i.expires_at, i.max_uses, i.uses, i.role, w.name as ws_name
    into inv
  from public.workspace_invites i
  join public.workspaces w on w.id = i.workspace_id
  where i.token = p_token
  limit 1;

  if not found or inv.revoked then
    return query select 'invalid'::text, null::text, null::text;
  elsif inv.expires_at <= now() then
    return query select 'expired'::text, null::text, null::text;
  elsif inv.max_uses is not null and inv.uses >= inv.max_uses then
    return query select 'used up'::text, null::text, null::text;
  else
    return query select 'ok'::text, inv.ws_name::text, inv.role::text;
  end if;
end;
$$;

revoke all on function public.peek_invite(text) from public;
grant execute on function public.peek_invite(text) to anon, authenticated;

-- Join with an invite link. The role comes from the invite, never the caller.
create or replace function public.accept_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  uid uuid := auth.uid();
  inv public.workspace_invites%rowtype;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into inv
  from public.workspace_invites i
  where i.token = p_token
  for update;

  if not found then
    raise exception 'Invite not found';
  end if;
  if inv.revoked then
    raise exception 'Invite has been revoked';
  end if;
  if inv.expires_at <= now() then
    raise exception 'Invite has expired';
  end if;

  -- Someone already in the workspace keeps the role they have.
  if exists (
    select 1 from public.workspace_members m
    where m.workspace_id = inv.workspace_id and m.user_id = uid
  ) then
    return inv.workspace_id;
  end if;

  if inv.max_uses is not null and inv.uses >= inv.max_uses then
    raise exception 'Invite has been used up';
  end if;

  if exists (
    select 1 from public.workspace_removals r
    where r.workspace_id = inv.workspace_id and r.user_id = uid
  ) then
    raise exception 'You were removed from this workspace and cannot rejoin';
  end if;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (inv.workspace_id, uid, inv.role);

  update public.workspace_invites set uses = uses + 1 where id = inv.id;

  return inv.workspace_id;
end;
$$;

revoke all on function public.accept_invite(text) from public, anon;
grant execute on function public.accept_invite(text) to authenticated;

-- Invite rows are for the people who manage them.
drop policy if exists "Anyone can view valid invites by token" on public.workspace_invites;
drop policy if exists "Owners and editors can view workspace invites" on public.workspace_invites;
create policy "Owners and editors can view workspace invites"
  on public.workspace_invites
  for select
  to authenticated
  using (public.get_workspace_role(workspace_id) in ('owner', 'editor'));

-- Membership rows: owners add people; a creator adds themselves as the first
-- owner of a workspace they just made. Everyone else joins through
-- accept_invite or redeem_join_code.
drop policy if exists "Users or owners can insert workspace members" on public.workspace_members;
drop policy if exists "Owners add members; creators add themselves first" on public.workspace_members;
create policy "Owners add members; creators add themselves first"
  on public.workspace_members
  for insert
  to authenticated
  with check (
    public.get_workspace_role(workspace_id) = 'owner'
    or (
      user_id = (select auth.uid())
      and role = 'owner'
      and public.workspace_has_no_members(workspace_id)
      and exists (
        select 1 from public.workspaces w
        where w.id = workspace_id and w.created_by = (select auth.uid())
      )
    )
  );
