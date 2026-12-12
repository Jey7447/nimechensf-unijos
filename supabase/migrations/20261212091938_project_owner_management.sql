-- Allow project owners to manage published work and moderators to remove any project.
drop policy if exists "Students revise unreviewed project submissions" on public.chapter_projects;
create policy "Students revise own project submissions"
  on public.chapter_projects for update to authenticated
  using (
    student_id = (select auth.uid())
    and status in ('pending_review','rejected','published')
  )
  with check (
    student_id = (select auth.uid())
    and status = 'pending_review'
    and reviewer_id is null
    and reviewed_at is null
    and published_at is null
  );

drop policy if exists "Students delete own projects" on public.chapter_projects;
create policy "Students delete own projects"
  on public.chapter_projects for delete to authenticated
  using (student_id = (select auth.uid()));

drop policy if exists "Project moderators delete projects" on public.chapter_projects;
create policy "Project moderators delete projects"
  on public.chapter_projects for delete to authenticated
  using (app_private.has_role(array[
    'president','administrator','vice_president','editor',
    'general_secretary','assistant_secretary_general','public_relations_officer'
  ]::public.chapter_role[]));

grant delete on public.chapter_projects to authenticated;

drop policy if exists "Project moderators remove project media" on storage.objects;
create policy "Project moderators remove project media" on storage.objects
for delete to authenticated using (
  bucket_id = 'project-media'
  and app_private.has_role(array[
    'president','administrator','vice_president','editor',
    'general_secretary','assistant_secretary_general','public_relations_officer'
  ]::public.chapter_role[])
);
