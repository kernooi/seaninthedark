-- Execute in a transaction against a configured Studio, then roll back.
begin;
do $test$
declare
  u uuid;
  target uuid := gen_random_uuid();
  other uuid := gen_random_uuid();
  shared uuid := gen_random_uuid();
  exclusive uuid := gen_random_uuid();
  solution uuid := gen_random_uuid();
  rev uuid;
  address text := 'test-' || target::text;
begin
  select user_id into strict u from public.site_owners where active;
  perform set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
  begin
    perform public.studio_delete_photo(target,1);
    raise exception 'Non-owner accepted';
  exception when others then
    if sqlerrm <> 'Owner access required' then raise; end if;
  end;
  perform set_config('request.jwt.claim.sub',u::text,true);
  insert into public.media_assets(id,owner_id,width,height,digest,renditions)
    select unnest(array[shared,exclusive]),u,100,100,repeat('a',64),
      '{"atlas.jpg":{},"display.webp":{},"thumb.webp":{},"small.webp":{},"fallback.jpg":{},"social.jpg":{},"medium.webp":{}}'::jsonb;
  insert into public.sky_solutions(id,asset_id,owner_id,header,solver,wcs,geometry)
    values(solution,exclusive,u,'test','test','{}','{}');
  perform public.studio_commit(other,0,'save',jsonb_build_object('data','{}'::jsonb,'asset',shared,'mapped',false));
  perform public.studio_commit(target,0,'save',jsonb_build_object('data','{}'::jsonb,'asset',shared,'mapped',false));
  rev := public.studio_commit(target,1,'save',jsonb_build_object('data',
    jsonb_build_object('title','test','slug',address,'caption','test','alt','test'),
    'asset',exclusive,'solution',solution,'verified',true,'mapped',true));
  perform public.studio_commit(target,2,'publish');
  begin
    perform public.studio_delete_photo(target,2);
    raise exception 'Stale deletion accepted';
  exception when others then
    if sqlerrm <> 'Stale version' then raise; end if;
  end;
  if not exists(select 1 from public.projects where id=target and live_id=rev) then raise exception 'Lost live project'; end if;
  perform public.studio_delete_photo(target,3);
  if exists(select 1 from public.projects where id=target)
    or exists(select 1 from public.project_revisions where project_id=target)
    or exists(select 1 from public.project_slugs where slug=address)
    or exists(select 1 from public.media_assets where id=exclusive)
    or exists(select 1 from public.sky_solutions where id=solution)
    or not exists(select 1 from public.studio_file_deletions where asset_id=exclusive)
    or exists(select 1 from public.studio_file_deletions where asset_id=shared)
    or not exists(select 1 from public.media_assets where id=shared)
  then raise exception 'Photo deletion failed'; end if;
  perform public.studio_commit(other,1,'archive');
  perform public.studio_delete_photo(other,2);
  perform public.studio_pending_files();
  if exists(select 1 from public.studio_file_deletions where asset_id in (exclusive,shared)) then
    raise exception 'Cleanup failed';
  end if;
end $test$;
rollback;
