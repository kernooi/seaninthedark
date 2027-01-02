begin;
create table public.site_content (
  id text primary key,
  version integer not null default 0,
  draft jsonb not null,
  live jsonb,
  slugs text[] not null default '{}',
  published_at timestamptz
);
alter table public.site_content enable row level security;
revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to authenticated;
create policy owner_reads_content on public.site_content for select to authenticated
 using (exists(select 1 from public.site_owners where user_id=auth.uid() and active));

create function public.read_content() returns setof jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',id,'live',live,'slugs',slugs,'published_at',published_at)
 from public.site_content where live is not null order by published_at desc
$$;
revoke all on function public.read_content() from public;
grant execute on function public.read_content() to anon,authenticated;

create function public.write_content(item text, expected integer, action text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare rec public.site_content; handle text := payload->>'slug';
begin
 if not exists(select 1 from public.site_owners where user_id=auth.uid() and active) then raise exception 'Owner only'; end if;
 if action not in ('save','publish','withdraw') or jsonb_typeof(payload)<>'object'
   or octet_length(payload::text)>250000 then raise exception 'Invalid edit'; end if;
 lock table public.site_content in share row exclusive mode;
 select * into rec from public.site_content where id=item;
 if coalesce(rec.version,0) is distinct from expected then raise exception 'Stale version'; end if;
 if rec.id is null then
   insert into public.site_content(id,draft) values(item,payload) returning * into rec;
 end if;
 if action='publish' and payload->>'type'='article' then
   if handle is null or handle !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then raise exception 'Invalid address'; end if;
   if exists(select 1 from public.site_content where id<>item and handle=any(slugs)) then raise exception 'Slug in use'; end if;
   if not handle=any(rec.slugs) then rec.slugs:=array_append(rec.slugs,handle); end if;
 end if;
 update public.site_content set version=version+1, slugs=rec.slugs,
   draft=case when action='withdraw' then draft else payload end,
   live=case action when 'withdraw' then null when 'publish' then payload else live end,
   published_at=case when action='publish' then now() else published_at end
 where id=item returning * into rec;
 return to_jsonb(rec);
end $$;
revoke all on function public.write_content(text,integer,text,jsonb) from public,anon;
grant execute on function public.write_content(text,integer,text,jsonb) to authenticated;
commit;
