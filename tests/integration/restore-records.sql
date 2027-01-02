-- Round-trip the current application records in this connection only.
-- No writes to live tables. No row contents leave the database.
begin isolation level repeatable read;
do $$
declare
 relation text;
 backup jsonb;
 mismatch boolean;
begin
 foreach relation in array array['site_owners','projects','project_revisions','media_assets',
   'sky_solutions','project_slugs','site_content','studio_file_deletions'] loop
   execute format('select coalesce(jsonb_agg(t),''[]''::jsonb) from public.%I t',relation) into backup;
   execute format('create temporary table %I (like public.%I including constraints including indexes) on commit drop','copy_'||relation,relation);
   execute format('insert into pg_temp.%I select * from jsonb_populate_recordset(null::public.%I,$1)','copy_'||relation,relation) using backup;
   execute format('select exists((table public.%1$I except all table pg_temp.%2$I) union all (table pg_temp.%2$I except all table public.%1$I))',relation,'copy_'||relation) into mismatch;
   if mismatch then raise exception 'Record restore mismatch in %',relation;end if;
 end loop;
 if exists(select from pg_temp.copy_projects p left join pg_temp.copy_project_revisions r on r.id=p.live_id and r.project_id=p.id
   left join pg_temp.copy_media_assets a on a.id=r.asset_id where p.live_id is not null and a.id is null)
 then raise exception 'Live revision link missing';end if;
 if exists(select from pg_temp.copy_media_assets a cross join lateral jsonb_object_keys(a.renditions) f(file)
   left join storage.objects o on o.bucket_id='studio' and o.name=a.id::text||'/'||f.file where o.id is null)
 then raise exception 'Storage metadata missing for a derivative'; end if;
end $$;
rollback;
