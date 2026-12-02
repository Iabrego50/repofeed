-- Fix share_channel_reels to use correct reel columns (r.* instead of non-existent columns).
-- This replaces the initial version that referenced kind, prompt, thumbnail_time, video_id.
-- The output now mirrors share_feed: r.* plus a studies object with title and status.
-- DO NOT apply to the live project manually; apply after reviewing.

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
  -- Mirrors share_feed: r.* plus studies object with title and status
  select coalesce(
    jsonb_agg(
      row_to_json(reel_row)::jsonb order by reel_row.position, reel_row.created_at
    ),
    '[]'::jsonb
  )
  into v_reels
  from (
    select
      r.*,
      jsonb_build_object('title', s.title, 'status', s.status) as studies
    from public.reels r
    join public.studies s on s.id = r.study_id
    where s.workspace_id = v_link.workspace_id
      and s.division = trim(p_channel_slug)
      and s.status = 'published'
      and s.deleting = false
      and r.enabled = true
  ) reel_row;

  return v_reels;
end;
$$;

revoke all on function public.share_channel_reels(text, text) from public;
grant execute on function public.share_channel_reels(text, text) to anon, authenticated, service_role;
