-- Run once in a fresh Supabase project. Membership is managed only through trusted SQL.
begin;
create table public.snack_members(
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check(role in ('viewer','researcher'))
);
create table public.snacks(
  id uuid primary key,
  created_at timestamptz not null default now(),
  title text not null check(length(trim(title)) between 1 and 90),
  topic text not null check(length(trim(topic)) between 1 and 24),
  study text not null check(length(trim(study)) between 1 and 80),
  detail text not null check(length(trim(detail)) between 1 and 330),
  live boolean not null default false,
  art integer not null check(art between 0 and 3),
  media boolean not null default false,
  duration integer not null default 12 check(duration between 1 and 60),
  video_status text check(video_status is null or video_status in ('queued','generating','ready','failed')),
  video_error text,
  video_job_id text,
  video_attempts integer not null default 0,
  video_updated_at timestamptz,
  visual_mode text check(visual_mode is null or visual_mode in ('video','animation','hybrid','image')),
  storyboard jsonb,
  image_path text
);
create index snacks_video_status_idx on public.snacks (video_status) where video_status in ('queued','generating','failed');
alter table public.snack_members enable row level security;
alter table public.snacks enable row level security;
revoke all on public.snacks, public.snack_members from anon, authenticated, public;
grant select on public.snack_members to authenticated;
grant select,insert,update,delete on public.snacks to authenticated;
create policy self_read on public.snack_members for select to authenticated using(id=(select auth.uid()));
create policy members_read on public.snacks for select to authenticated using(
 live and exists(select 1 from public.snack_members where id=(select auth.uid()))
);
create policy editors on public.snacks for all to authenticated
using (exists(select 1 from public.snack_members where id=(select auth.uid()) and role='researcher'))
with check (exists(select 1 from public.snack_members where id=(select auth.uid()) and role='researcher'));
commit;

-- Private Supabase Storage bucket. A viewer can read only an attached, published clip.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('snap-clips','snap-clips',false,26214400,array['video/mp4','image/jpeg']);
create policy clip_read on storage.objects for select to authenticated using (
 bucket_id='snap-clips' and exists(
   select 1 from public.snacks s
   where s.live and (
     (s.media and s.id::text||'.mp4'=objects.name)
     or (s.image_path is not null and s.image_path=objects.name)
   )
 )
);
create policy clip_edit on storage.objects for all to authenticated using (
 bucket_id='snap-clips' and exists(select 1 from public.snack_members where role='researcher' and id=(select auth.uid()))
) with check (
 bucket_id='snap-clips' and exists(select 1 from public.snack_members where role='researcher' and id=(select auth.uid()))
);
commit;
begin;
alter table public.snack_members add column display_name text check(length(trim(display_name)) between 1 and 60);
create table public.snack_discussion(
 id uuid primary key default gen_random_uuid(),
 reel uuid not null references public.snacks(id) on delete cascade,
 author uuid not null default auth.uid() references auth.users(id) on delete cascade,
 name text not null default 'Team member',
 parent uuid references public.snack_discussion(id) on delete set null,
 created_at timestamptz not null default now(),
 kind text not null,body text not null default '',
 handled_at timestamptz,
 check((kind in ('Agree','Surprised','Push back') and body='' and parent is null)
 or (kind in ('Note','Question','Action') and length(trim(body))>0 and length(body)<=1200))
);
create index discussion_reel on public.snack_discussion(reel,created_at);
create unique index one_reaction on public.snack_discussion(reel,author,kind) where body='';
create function public.snack_prepare_post() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 select coalesce(display_name,'Member '||left(id::text,5)) into new.name from public.snack_members where id=auth.uid();
 if new.parent is not null and not exists(select 1 from public.snack_discussion c where c.id=new.parent and c.reel=new.reel and c.parent is null and c.body<>'') then
 raise exception 'Invalid discussion parent'; end if;
 return new;
end $$;
create trigger prepare_post before insert on public.snack_discussion for each row execute function public.snack_prepare_post();
alter table public.snack_discussion enable row level security;
revoke all on public.snack_discussion from anon,authenticated,public;
grant select,delete on public.snack_discussion to authenticated;
grant insert(id,reel,parent,kind,body) on public.snack_discussion to authenticated;
grant update(handled_at) on public.snack_discussion to authenticated;
create policy discussion_read on public.snack_discussion for select to authenticated using(exists(select 1 from public.snacks s where s.id=reel and s.live));
create policy discussion_post on public.snack_discussion for insert to authenticated with check(author=auth.uid() and exists(select 1 from public.snacks s where s.id=reel and s.live));
create policy discussion_remove on public.snack_discussion for delete to authenticated using(author=auth.uid() and exists(select 1 from public.snacks s where s.id=reel and s.live));
create policy discussion_researcher_read on public.snack_discussion for select to authenticated using(exists(select 1 from public.snack_members where id=(select auth.uid()) and role='researcher'));
create policy discussion_researcher_post on public.snack_discussion for insert to authenticated with check(author=auth.uid() and exists(select 1 from public.snack_members where id=(select auth.uid()) and role='researcher') and exists(select 1 from public.snacks s where s.id=reel));
create policy discussion_researcher_handle on public.snack_discussion for update to authenticated using(exists(select 1 from public.snack_members where id=(select auth.uid()) and role='researcher')) with check(exists(select 1 from public.snack_members where id=(select auth.uid()) and role='researcher'));
commit;

-- Invites and viewer onboarding. Existing projects should run
-- supabase/migrations/20261229120000_snack_invites_onboarding.sql instead.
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
