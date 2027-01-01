begin;

-- A committed deletion must survive a lost connection to the Storage API.
-- Only asset IDs remain until Storage confirms their folders are empty.
create table public.studio_file_deletions (
  asset_id uuid primary key,
  owner_id uuid not null references public.site_owners
);
alter table public.studio_file_deletions enable row level security;
revoke all on public.studio_file_deletions from public, anon, authenticated;
grant select on public.studio_file_deletions to authenticated;
create policy read_own_deletions on public.studio_file_deletions for select to authenticated
  using (owner_id in (select user_id from public.site_owners));

create policy studio_delete_queued_files on storage.objects for delete to authenticated
  using (bucket_id = 'studio' and split_part(name, '/', 1) in (
    select asset_id::text from public.studio_file_deletions
  ));
create policy studio_no_queued_uploads on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'studio' or split_part(name, '/', 1) not in (
    select asset_id::text from public.studio_file_deletions
  ));
create policy studio_no_queued_assets on public.media_assets as restrictive for insert to authenticated
  with check (id not in (select asset_id from public.studio_file_deletions));

create function public.studio_delete_photo(project uuid, expected int)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  assets uuid[];
begin
  if not exists(select 1 from public.site_owners where user_id=u and active) then
    raise exception 'Owner access required';
  end if;
  perform 1 from public.projects where id=project and owner_id=u and version=expected for update;
  if not found then raise exception 'Stale version'; end if;

  select array_agg(distinct asset_id) into assets from public.project_revisions
    where project_id=project and asset_id is not null;
  -- Lock in a fixed order before checking for other references.
  perform 1 from public.media_assets where id=any(assets) order by id for update;

  update public.projects set live_id=null, draft_id=null where id=project;
  delete from public.project_slugs where project_id=project;
  delete from public.project_revisions where project_id=project;
  delete from public.projects where id=project;

  select array_agg(a.id) into assets from public.media_assets a
    where a.id=any(assets) and a.owner_id=u
      and not exists(select 1 from public.project_revisions r where r.asset_id=a.id);
  insert into public.studio_file_deletions(asset_id,owner_id)
    select unnest(assets),u;
  delete from public.sky_solutions where asset_id=any(assets);
  delete from public.media_assets where id=any(assets);
  return true;
end $$;
revoke all on function public.studio_delete_photo from public,anon;
grant execute on function public.studio_delete_photo to authenticated;

-- Never delete storage metadata directly. Reconcile against actual objects,
-- including original uploads, replacements and every generated rendition.
create function public.studio_pending_files()
returns table(object_name text) language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
begin
  if not exists(select 1 from public.site_owners where user_id=u and active) then
    raise exception 'Owner access required';
  end if;
  delete from public.studio_file_deletions q where q.owner_id=u and not exists(
    select 1 from storage.objects o where o.bucket_id='studio' and split_part(o.name,'/',1)=q.asset_id::text
  );
  return query select o.name from storage.objects o join public.studio_file_deletions q
    on split_part(o.name,'/',1)=q.asset_id::text
    where q.owner_id=u and o.bucket_id='studio' order by o.name limit 100;
end $$;
revoke all on function public.studio_pending_files from public,anon;
grant execute on function public.studio_pending_files to authenticated;

commit;
