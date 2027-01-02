-- Rehearsal uses random keys. All changes roll back.
begin;
do $test$
declare
 u uuid;
 key text := gen_random_uuid()::text;
 gear text := gen_random_uuid()::text;
 rig jsonb := '{"type":"equipment","title":"Travel","parts":["Camera","Tracker"]}';
 article jsonb := jsonb_build_object('type','article','title','Test','slug','entry-'||key,'photos',jsonb_build_array('orion','pleiades'),'rigs',jsonb_build_array(gear));
 prior text;
 photo uuid:=gen_random_uuid();
 asset uuid:=gen_random_uuid();
 fields jsonb:=jsonb_build_object('title','Test','slug','test-'||photo::text,'caption','Test','alt','Test','order',100);
begin
 select user_id into strict u from public.site_owners where active;
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 begin
  perform public.write_content(key,0,'save',article);
  raise exception 'Unauthorised write';
 exception when others then if sqlerrm<>'Owner only' then raise; end if; end;
 perform set_config('request.jwt.claim.sub',u::text,true);
 select md5(coalesce(string_agg(data::text,'' order by id),'')) into prior from public.project_revisions;
 perform public.write_content(gear,0,'publish',rig);
 perform public.write_content(key,0,'save',article);
 if exists(select from public.read_content() r where r->>'id'=key) then raise exception 'Draft visible'; end if;
 perform public.write_content(key,1,'publish',article);
 perform public.write_content(key,2,'save',article||'{"title":"Private edit"}');
 if not exists(select from public.read_content() r where r->>'id'=key and r->'live'=article and not r?'draft') then raise exception 'Public version changed'; end if;
 begin
  perform public.write_content(key,2,'publish',article);
  raise exception 'Stale edit accepted';
 exception when others then if sqlerrm<>'Stale version' then raise; end if; end;
 perform public.write_content(key,3,'publish',article||jsonb_build_object('slug','renamed-'||key));
 begin
  perform public.write_content(gen_random_uuid()::text,0,'publish',article);
  raise exception 'Old address reused';
 exception when others then if sqlerrm<>'Slug in use' then raise; end if; end;
 perform public.write_content(gear,1,'publish',rig||'{"end":"2027-01-02"}');
 if prior<>(select md5(coalesce(string_agg(data::text,'' order by id),'')) from public.project_revisions) then raise exception 'Photos changed'; end if;
 insert into public.media_assets(id,owner_id,width,height,digest,renditions)
 values(asset,u,100,100,repeat('a',64),'{"atlas.jpg":{},"display.webp":{},"thumb.webp":{},"small.webp":{},"fallback.jpg":{},"social.jpg":{},"medium.webp":{}}');
 perform public.studio_commit(photo,0,'save',jsonb_build_object('data',fields,'asset',asset,'mapped',false));
 perform public.studio_commit(photo,1,'publish');
 perform public.studio_commit(photo,2,'save',jsonb_build_object('data',fields||'{"order":1}','asset',asset,'mapped',false));
 if not exists(select from public.published_projects() p where p->>'asset'=asset::text and p->>'order'='100') then raise exception 'Draft reordered the live photo'; end if;
 perform public.studio_commit(photo,3,'publish');
 if not exists(select from public.published_projects() p where p->>'asset'=asset::text and p->>'order'='1') then raise exception 'Order unchanged'; end if;
 perform public.studio_commit(photo,4,'withdraw');
 if exists(select from public.published_projects() p where p->>'asset'=asset::text) then raise exception 'Photo still public'; end if;
 perform public.write_content(key,4,'withdraw',article);
 if exists(select from public.read_content() r where r->>'id'=key) then raise exception 'Withdrawal failed'; end if;
end
$test$;
rollback;
