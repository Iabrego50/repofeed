-- Add channel tabs to guest share feed.
-- New RPCs: share_workspace_channels, share_channel_reels
-- DO NOT apply to the live project until Isaac reviews.

-- ---------------------------------------------------------------------------
-- share_workspace_channels: list channels for a workspace (from share token)
-- with published study counts. Guests see only channels with published content.
-- ---------------------------------------------------------------------------
create or replace function public.share_workspace_channels(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_link public.share_live_row;
  v_channels jsonb;
  v_current_channel text;
begin
  if p_token is null or length(trim(p_token)) = 0 then
    return null;
  end if;

  select * into v_link from public.share_live_link(trim(p_token));
  if v_link.link_id is null then
    return null;
  end if;

  -- Get the current study's channel
  select s.division into v_current_channel
  from public.studies s
  where s.id = v_link.study_id;

  -- Get channels with counts of published studies
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', wc.id,
        'slug', wc.slug,
        'name', wc.name,
        'hint', wc.hint,
        'sortOrder', wc.sort_order,
        'publishedCount', coalesce(pub_counts.count, 0)
      )
      order by wc.sort_order, wc.name
    ),
    '[]'::jsonb
  )
  into v_channels
  from public.workspace_channels wc
  left join lateral (
    select count(*) as count
    from public.studies s
    where s.workspace_id = v_link.workspace_id
      and s.division = wc.slug
      and s.status = 'published'
      and s.deleting = false
  ) pub_counts on true
  where wc.workspace_id = v_link.workspace_id;

  return jsonb_build_object(
    'currentChannel', v_current_channel,
    'channels', v_channels
  );
end;
$$;

revoke all on function public.share_workspace_channels(text) from public;
grant execute on function public.share_workspace_channels(text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- share_channel_reels: get published reels for a channel (from share token + channel slug)
-- Only returns reels from published studies in that channel.
-- ---------------------------------------------------------------------------
create or replace function public.share_channel_reels(
  p_token text,
  p_channel_slug text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_link public.share_live_row;
  v_reels jsonb;
begin
  if p_token is null or length(trim(p_token)) = 0 then
    return null;
  end if;

  if p_channel_slug is null or length(trim(p_channel_slug)) = 0 then
    return '[]'::jsonb;
  end if;

  select * into v_link from public.share_live_link(trim(p_token));
  if v_link.link_id is null then
    return null;
  end if;

  -- Verify the channel exists for this workspace
  if not exists (
    select 1
    from public.workspace_channels wc
    where wc.workspace_id = v_link.workspace_id
      and wc.slug = trim(p_channel_slug)
  ) then
    return '[]'::jsonb;
  end if;

  -- Get all published reels from studies in this channel
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'study_id', r.study_id,
        'title', r.title,
        'kind', r.kind,
        'prompt', r.prompt,
        'position', r.position,
        'thumbnail_time', r.thumbnail_time,
        'video_id', r.video_id,
        'enabled', r.enabled,
        'finding_ids', r.finding_ids,
        'created_at', r.created_at,
        'updated_at', r.updated_at,
        'studies', jsonb_build_object(
          'title', s.title,
          'status', s.status
        )
      )
      order by r.position, r.created_at
    ),
    '[]'::jsonb
  )
  into v_reels
  from public.reels r
  join public.studies s on s.id = r.study_id
  where s.workspace_id = v_link.workspace_id
    and s.division = trim(p_channel_slug)
    and s.status = 'published'
    and s.deleting = false
    and r.enabled = true;

  return v_reels;
end;
$$;

revoke all on function public.share_channel_reels(text, text) from public;
grant execute on function public.share_channel_reels(text, text) to anon, authenticated, service_role;
