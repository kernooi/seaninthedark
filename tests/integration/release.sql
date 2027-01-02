-- Exercise publication and role boundaries using temporary records only.
begin;
do $$
declare
 u uuid;
 photo uuid := gen_random_uuid();
 a uuid := gen_random_uuid();
 b uuid := gen_random_uuid();
 sol uuid := gen_random_uuid();
 fields jsonb := jsonb_build_object('title','Trial','slug','trial-'||photo::text,'caption','Public','alt','Field','notes','PRIVATE-NOTES');
 frame jsonb := jsonb_build_object('data',fields,'asset',a,'solution',sol,'verified',true,'mapped',true);
begin
 select user_id into strict u from public.site_owners where active;
 perform set_config('request.jwt.claim.sub',u::text,true);
 perform set_config('test.photo',photo::text,true);
 perform set_config('test.draft',b::text,true);
 insert into public.media_assets(id,owner_id,width,height,digest,renditions)
 select unnest(array[a,b]),u,100,100,repeat('a',64),
 '{"atlas.jpg":{},"display.webp":{},"thumb.webp":{},"small.webp":{},"fallback.jpg":{},"social.jpg":{},"medium.webp":{}}';
 insert into public.sky_solutions(id,asset_id,owner_id,header,solver,wcs,geometry)
 values(sol,a,u,'PRIVATE-HEADER','test','{}','{}');
 perform public.studio_commit(photo,0,'save',frame);
 perform public.studio_commit(photo,1,'publish');
 perform public.studio_commit(photo,2,'save',jsonb_set(frame,'{data,caption}','"Revised"'));
 perform public.studio_commit(photo,3,'publish');
 if not public.published_file(a::text||'/atlas.jpg') or public.published_file(a::text||'/source.jpg') then raise exception 'Wrong file access'; end if;
 perform public.studio_commit(photo,4,'save',jsonb_build_object('data',fields-'caption','asset',b,'mapped',false));
 begin
  perform public.studio_commit(photo,5,'publish');
  raise exception 'Incomplete replacement accepted';
 exception when others then if sqlerrm<>'Incomplete project' then raise; end if; end;
 if not exists(select from public.published_projects() p where p->>'asset'=a::text and p->>'caption'='Revised' and p::text not like '%PRIVATE-%') then raise exception 'Live revision mismatch';end if;
 if exists(select from storage.buckets where id='studio' and public) then raise exception 'Public bucket';end if;
end $$;
set local role anon;
do $$
begin
 if has_table_privilege(current_user,'public.project_revisions','select') or has_table_privilege(current_user,'public.site_content','select') then raise exception 'Unexpected anonymous access';end if;
 if public.published_file(current_setting('test.draft')||'/social.jpg') or exists(select from public.published_projects() p where p->>'asset'=current_setting('test.draft')) then raise exception 'Draft exposure';end if;
end $$;
reset role;
set local role authenticated;
do $$
begin
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 if exists(select from public.project_revisions where project_id=current_setting('test.photo')::uuid)
 or exists(select from public.media_assets where id=current_setting('test.draft')::uuid)
 or exists(select from public.site_content)
 or public.published_file(current_setting('test.draft')||'/display.webp') then raise exception 'Non-owner access'; end if;
end $$;
rollback;
