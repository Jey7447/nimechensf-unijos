begin;
-- Student directory: leadership and relevant executive officers can read; VP is read-only.
drop policy if exists "Administrators can read all profiles" on public.profiles;
drop policy if exists "Executive officers can read all profiles" on public.profiles;
drop policy if exists "Chapter leadership and officers read student profiles" on public.profiles;
create policy "Chapter leadership and officers read student profiles" on public.profiles for select to authenticated
using (app_private.has_role(array['president','administrator','vice_president','finance','financial_secretary','treasurer','moderator','editor','general_secretary','assistant_secretary_general','public_relations_officer','director_socials']::public.chapter_role[]));

drop policy if exists "Chapter administrators can read membership review history" on public.membership_review_events;
create policy "Chapter leadership reads membership review history" on public.membership_review_events for select to authenticated
using (app_private.has_role(array['president','administrator','vice_president','editor','finance','moderator','general_secretary','assistant_secretary_general']::public.chapter_role[]));

-- Secretariat alone (alongside President/Admin) may decide membership applications.
drop policy if exists "Authorized officers review student membership" on public.profiles;
drop policy if exists "President and administrators can update profiles" on public.profiles;
create policy "Secretariat and chapter leadership review membership" on public.profiles for update to authenticated
using (app_private.has_role(array['president','administrator','general_secretary','assistant_secretary_general']::public.chapter_role[]))
with check (app_private.has_role(array['president','administrator','general_secretary','assistant_secretary_general']::public.chapter_role[]));

-- Restore intended office-specific content permissions in the live database.
do $policies$
declare r record;
begin
 for r in select * from (values
  ('announcements','Assigned officers manage announcements',array['president','administrator','editor','general_secretary','assistant_secretary_general','public_relations_officer','director_socials','welfare_secretary']::text[]),
  ('articles','Assigned officers manage articles',array['president','administrator','editor','general_secretary','assistant_secretary_general','public_relations_officer','director_socials']::text[]),
  ('events','Assigned officers manage events',array['president','administrator','editor','general_secretary','assistant_secretary_general','director_socials','director_sports']::text[]),
  ('gallery_albums','Assigned officers manage gallery albums',array['president','administrator','editor','public_relations_officer','director_socials']::text[]),
  ('gallery_photos','Assigned officers manage gallery photos',array['president','administrator','editor','public_relations_officer','director_socials']::text[]),
  ('stories','Assigned officers moderate stories',array['president','administrator','moderator','editor','general_secretary','assistant_secretary_general','public_relations_officer']::text[])
 ) as x(tbl,pol,roles)
 loop
  execute format('drop policy if exists %I on public.%I',r.pol,r.tbl);
  execute format('drop policy if exists %I on public.%I',
   case r.tbl when 'announcements' then 'Editors manage announcements' when 'articles' then 'Editors manage articles' when 'events' then 'Editors manage events' when 'gallery_albums' then 'Editors manage gallery albums' when 'gallery_photos' then 'Editors manage gallery photos' else 'Authorised executives manage story review' end,r.tbl);
  execute format('drop policy if exists %I on public.%I',
   case r.tbl when 'announcements' then 'Authorized officers manage announcements' when 'articles' then 'Authorized officers manage articles' when 'events' then 'Authorized officers manage events' when 'gallery_albums' then 'Authorized officers manage gallery albums' when 'gallery_photos' then 'Authorized officers manage gallery photos' else 'Moderators manage story review' end,r.tbl);
  execute(format('create policy %I on public.%I for all to authenticated using (app_private.has_role(array[%s]::public.chapter_role[])) with check (app_private.has_role(array[%s]::public.chapter_role[]))',
   r.pol,r.tbl,
   (select string_agg(quote_literal(v)||'::public.chapter_role',',') from unnest(r.roles) v),
   (select string_agg(quote_literal(v)||'::public.chapter_role',',') from unnest(r.roles) v)));
 end loop;
end $policies$;

-- Financial Secretary and Treasurer retain the existing finance-role mapping.
do $finance$
declare r record;
begin
 for r in select * from (values
  ('level_dues','Finance team manages dues configuration','all'),
  ('payment_settings','Finance team manages payment settings','all'),
  ('payments','Finance team reads all payments','select'),
  ('payment_evidence','Finance team reads payment evidence','select'),
  ('payment_audit_logs','Finance team reads payment audit','select')
 ) as x(tbl,pol,cmd)
 loop
  execute format('drop policy if exists %I on public.%I',r.pol,r.tbl);
  execute format('create policy %I on public.%I for %s to authenticated using (app_private.has_role(array[''administrator'',''president'',''finance'',''financial_secretary'',''treasurer'']::public.chapter_role[]))%s',
    r.pol,r.tbl,r.cmd,case when r.cmd='all' then ' with check (app_private.has_role(array[''administrator'',''president'',''finance'',''financial_secretary'',''treasurer'']::public.chapter_role[]))' else '' end);
 end loop;
end $finance$;
drop policy if exists "Finance records cash payments" on public.payments;
drop policy if exists "Finance officers record cash payments" on public.payments;
create policy "Finance team records cash payments" on public.payments for insert to authenticated
with check (payment_method in ('cash','offline') and provider='manual' and status='success'
and recorded_by=(select auth.uid()) and verified_by=(select auth.uid())
and app_private.has_role(array['administrator','finance','financial_secretary','treasurer']::public.chapter_role[]));
drop policy if exists "Finance verifies or rejects payments" on public.payments;
drop policy if exists "Finance officers and leadership verify transfers" on public.payments;
create policy "Finance team verifies transfers" on public.payments for update to authenticated
using (app_private.has_role(array['administrator','president','finance','financial_secretary','treasurer']::public.chapter_role[]))
with check (app_private.has_role(array['administrator','president','finance','financial_secretary','treasurer']::public.chapter_role[]) and verified_by=(select auth.uid()));

-- VP can inspect selected executive records, but has no write policies.
do $vp$
declare t text;
begin
 foreach t in array array['announcements','articles','events','gallery_albums','gallery_photos','stories','story_reports']
 loop
  execute format('drop policy if exists %I on public.%I','Vice President reads '||replace(t,'_',' '),t);
  execute format('create policy %I on public.%I for select to authenticated using (app_private.has_role(array[''vice_president''::public.chapter_role]))','Vice President reads '||replace(t,'_',' '),t);
 end loop;
end $vp$;
commit;