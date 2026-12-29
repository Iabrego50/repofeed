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
