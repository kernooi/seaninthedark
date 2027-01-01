begin;
-- New stages are immutable display copies in the existing asset folder.
create policy studio_add_stage on storage.objects for insert to authenticated with check (
  bucket_id='studio' and name ~ '^[0-9a-f-]{36}/stage[0-9a-f]{32}[.]webp$'
  and exists(select 1 from public.media_assets a where a.id::text=split_part(name,'/',1) and a.owner_id=auth.uid())
);

create or replace function public.published_projects() returns setof jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'slug', r.data->>'slug', 'title',r.data->>'title','caption',r.data->>'caption',
    'story',r.data->>'story','alt',r.data->>'alt','tags',r.data->>'tags','category',r.data->>'category',
    'credit',r.data->>'credit','integration',r.data->'integration','date',r.data->>'date',
    'order',r.data->'order','asset',a.id,'width',a.width,'height',a.height,
    'wcs',case when r.mapped then s.wcs end,
    'stages', (select coalesce(jsonb_agg(jsonb_build_object(
        'file',s->>'file','label',s->>'label','note',s->>'note','aligned',s->'aligned',
        'width',s->'width','height',s->'height') order by n),'[]'::jsonb)
      from jsonb_array_elements(r.data->'stages') with ordinality as stage(s,n)
      where s->>'file' ~ '^stage[0-9a-f]{32}[.]webp$'),
    'former',array(select slug from public.project_slugs where project_id=p.id and slug<>r.data->>'slug')
  ) from public.projects p join public.project_revisions r on p.live_id=r.id
    join public.media_assets a on a.id=r.asset_id left join public.sky_solutions s on r.solution_id=s.id
  where p.archived_at is null order by p.published_at desc
$$;

create or replace function public.published_file(object_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.projects p join public.project_revisions r on p.live_id=r.id
    where object_name=r.asset_id::text||'/'||split_part(object_name,'/',2)
      and (split_part(object_name,'/',2) in ('thumb.webp','small.webp','medium.webp','display.webp','fallback.jpg','social.jpg')
        or (split_part(object_name,'/',2) ~ '^stage[0-9a-f]{32}[.]webp$'
          and r.data->'stages' @> jsonb_build_array(jsonb_build_object('file',split_part(object_name,'/',2))))
        or (r.mapped and split_part(object_name,'/',2)='atlas.jpg')))
$$;
commit;
