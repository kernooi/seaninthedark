create table public.site_owners (
  user_id uuid primary key references auth.users on delete restrict,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index one_active_owner on public.site_owners(active) where active;
alter table public.site_owners enable row level security;
revoke all on public.site_owners from anon, authenticated;
grant select on public.site_owners to authenticated;
grant select, insert, update on public.site_owners to service_role;
create policy own_membership on public.site_owners for select to authenticated
  using (user_id = (select auth.uid()) and active);

create table public.media_assets (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references public.site_owners,
  width int not null check (width between 1 and 2560),
  height int not null check (height between 1 and 2560),
  digest text not null check (digest ~ '^[0-9a-f]{64}$'),
  renditions jsonb not null check (renditions ?& array['atlas.jpg','display.webp','thumb.webp','small.webp','fallback.jpg','social.jpg','medium.webp']),
  created_at timestamptz not null default now(),
  unique (id,owner_id)
);

create table public.sky_solutions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  asset_id uuid not null,
  header text not null check (octet_length(header) between 1 and 131072),
  solver text not null check (length(solver) between 1 and 120),
  wcs jsonb not null,
  geometry jsonb not null,
  created_at timestamptz not null default now(),
  unique (id,asset_id),
  foreign key (asset_id, owner_id) references public.media_assets(id,owner_id)
);

create table public.projects (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references public.site_owners,
  version int not null default 0,
  draft_id uuid,
  live_id uuid,
  archived_at timestamptz,
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  check (live_id is null or archived_at is null),
  unique(id,owner_id)
);
create table public.project_revisions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  project_id uuid not null,
  data jsonb not null check (jsonb_typeof(data)='object' and octet_length(data::text)<131072),
  asset_id uuid,
  solution_id uuid,
  verified_at timestamptz,
  mapped boolean not null default false,
  created_at timestamptz not null default now(),
  unique(id,project_id),
  foreign key (project_id,owner_id) references public.projects(id,owner_id),
  foreign key (asset_id,owner_id) references public.media_assets(id,owner_id),
  foreign key (solution_id,asset_id) references public.sky_solutions(id,asset_id),
  check (solution_id is null or asset_id is not null),
  check (verified_at is null or solution_id is not null),
  check (not mapped or verified_at is not null)
);
create index revisions_history on public.project_revisions(project_id,created_at desc);
alter table public.projects
  add foreign key (draft_id,id) references public.project_revisions(id,project_id),
  add foreign key (live_id,id) references public.project_revisions(id,project_id);
create table public.project_slugs (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug)<=80 and slug <> 'sky'),
  project_id uuid not null references public.projects,
  created_at timestamptz not null default now()
);
create index slugs_by_project on public.project_slugs(project_id);

alter table public.project_slugs enable row level security;
alter table public.projects enable row level security;
alter table public.project_revisions enable row level security;
alter table public.media_assets enable row level security;
alter table public.sky_solutions enable row level security;
revoke all on public.projects, public.project_revisions, public.project_slugs, public.media_assets, public.sky_solutions from anon, authenticated;
grant select on public.projects, public.project_revisions, public.media_assets, public.sky_solutions to authenticated;
grant insert on public.media_assets, public.sky_solutions to authenticated;
create policy read_projects on public.projects for select to authenticated using (owner_id in (select user_id from public.site_owners));
create policy read_revisions on public.project_revisions for select to authenticated using (owner_id in (select user_id from public.site_owners));
create policy manage_assets on public.media_assets to authenticated using (owner_id in (select user_id from public.site_owners)) with check (owner_id in (select user_id from public.site_owners));
create policy manage_solutions on public.sky_solutions to authenticated using (owner_id in (select user_id from public.site_owners)) with check (owner_id in (select user_id from public.site_owners));

-- Only this transaction can move a pointer. History and registered media are immutable.
create function public.studio_commit(project uuid, expected int, op text, payload jsonb default '{}')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  p public.projects;
  r public.project_revisions;
  u uuid := auth.uid();
  rid uuid;
  taken uuid;
begin
  if not exists(select 1 from public.site_owners where user_id=u and active) then
    raise exception 'Owner access required';
  end if;
  if expected=0 and op='save' then
    insert into public.projects(id,owner_id) values(project,u) on conflict do nothing;
  end if;
  select * into p from public.projects where id=project and owner_id=u for update;
  if not found or expected is distinct from p.version then raise exception 'Stale version'; end if;
  if p.archived_at is not null and op <> 'reopen' then raise exception 'Archived project'; end if;
  if op='save' then
    insert into public.project_revisions(project_id,owner_id,data,asset_id,solution_id,verified_at,mapped)
    values (project,u,payload->'data',(payload->>'asset')::uuid,(payload->>'solution')::uuid,
      case when (payload->>'verified')::boolean then coalesce(
        (select verified_at from public.project_revisions where project_id=project and solution_id=(payload->>'solution')::uuid and verified_at is not null limit 1),now()) end,
      (payload->>'mapped')::boolean) returning id into p.draft_id;
  elsif op='publish' then
    select * into strict r from public.project_revisions where id=p.draft_id and project_id=project;
    if r.asset_id is null or coalesce(trim(r.data->>'title'),'')='' or coalesce(trim(r.data->>'alt'),'')=''
      or coalesce(trim(r.data->>'slug'),'')='' or coalesce(trim(r.data->>'caption'),'')='' then raise exception 'Incomplete project'; end if;
    insert into public.project_slugs(slug,project_id) values(r.data->>'slug',project) on conflict do nothing;
    select project_id into taken from public.project_slugs where slug=r.data->>'slug';
    if taken is distinct from project then raise exception 'Slug in use'; end if;
    p.live_id := r.id;
    p.published_at := now();
  elsif op='withdraw' then p.live_id:=null;
  elsif op='archive' then p.live_id:=null; p.archived_at:=now();
  elsif op='reopen' then p.archived_at:=null;
  elsif op='discard' and p.live_id is not null then p.draft_id:=p.live_id;
  elsif op='restore' then
    select id into strict rid from public.project_revisions where id=(payload->>'revision')::uuid and project_id=project;
    p.draft_id:=rid;
  else raise exception 'Unknown operation'; end if;
  update public.projects set draft_id=p.draft_id,live_id=p.live_id,version=version+1,updated_at=now(),
    archived_at=p.archived_at,published_at=p.published_at where id=project;
  return p.draft_id;
end $$;
revoke all on function public.studio_commit from public,anon;
grant execute on function public.studio_commit to authenticated;

-- Explicit projection only. Never expose headers, source keys, notes or draft references.
create function public.published_projects() returns setof jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'slug', r.data->>'slug', 'title',r.data->>'title','caption',r.data->>'caption',
    'story',r.data->>'story','alt',r.data->>'alt','tags',r.data->>'tags','category',r.data->>'category',
    'credit',r.data->>'credit','integration',r.data->'integration','date',r.data->>'date',
    'order',r.data->'order','asset',a.id,'width',a.width,'height',a.height,
    'wcs',case when r.mapped then s.wcs end,
    'former',array(select slug from public.project_slugs where project_id=p.id and slug<>r.data->>'slug')
  ) from public.projects p join public.project_revisions r on p.live_id=r.id
    join public.media_assets a on a.id=r.asset_id left join public.sky_solutions s on r.solution_id=s.id
  where p.archived_at is null order by p.published_at desc
$$;
revoke all on function public.published_projects from public;
grant execute on function public.published_projects to anon, authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('studio','studio',false,25165824,array['image/jpeg','image/png','image/webp']);
create policy studio_upload on storage.objects for insert to authenticated with check (
  bucket_id='studio' and exists(select 1 from public.site_owners)
  and name ~ '^[0-9a-f-]{36}/[a-z]+[.](jpg|webp|png)$'
  and not exists(select 1 from public.media_assets where id::text=split_part(name,'/',1))
);
create policy studio_owner_files on storage.objects for select to authenticated
  using (bucket_id='studio' and exists(select 1 from public.site_owners));
create function public.published_file(object_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.projects p join public.project_revisions r on p.live_id=r.id
    where object_name=r.asset_id::text||'/'||split_part(object_name,'/',2)
      and (split_part(object_name,'/',2) in ('thumb.webp','small.webp','medium.webp','display.webp','fallback.jpg','social.jpg')
        or (r.mapped and split_part(object_name,'/',2)='atlas.jpg')))
$$;
revoke all on function public.published_file from public;
grant execute on function public.published_file to anon,authenticated;
create policy published_derivatives on storage.objects for select to anon,authenticated
  using(bucket_id='studio' and public.published_file(name));
