-- Grant the Vice President editorial management and story moderation access.
-- This migration mirrors the live Client Database policy updates.

drop policy if exists "Assigned officers moderate stories" on public.stories;
create policy "Assigned officers moderate stories"
on public.stories for all to authenticated
using (app_private.has_role(ARRAY[
  'president'::chapter_role,'administrator'::chapter_role,'vice_president'::chapter_role,
  'moderator'::chapter_role,'editor'::chapter_role,'general_secretary'::chapter_role,
  'assistant_secretary_general'::chapter_role,'public_relations_officer'::chapter_role
]))
with check (app_private.has_role(ARRAY[
  'president'::chapter_role,'administrator'::chapter_role,'vice_president'::chapter_role,
  'moderator'::chapter_role,'editor'::chapter_role,'general_secretary'::chapter_role,
  'assistant_secretary_general'::chapter_role,'public_relations_officer'::chapter_role
]));

drop policy if exists "Assigned officers manage announcements" on public.announcements;
create policy "Assigned officers manage announcements"
on public.announcements for all to authenticated
using (app_private.has_role(ARRAY[
  'president'::chapter_role,'administrator'::chapter_role,'vice_president'::chapter_role,
  'editor'::chapter_role,'general_secretary'::chapter_role,'assistant_secretary_general'::chapter_role,
  'public_relations_officer'::chapter_role,'director_socials'::chapter_role,'welfare_secretary'::chapter_role
]))
with check (app_private.has_role(ARRAY[
  'president'::chapter_role,'administrator'::chapter_role,'vice_president'::chapter_role,
  'editor'::chapter_role,'general_secretary'::chapter_role,'assistant_secretary_general'::chapter_role,
  'public_relations_officer'::chapter_role,'director_socials'::chapter_role,'welfare_secretary'::chapter_role
]));

drop policy if exists "Assigned officers manage articles" on public.articles;
create policy "Assigned officers manage articles"
on public.articles for all to authenticated
using (app_private.has_role(ARRAY[
  'president'::chapter_role,'administrator'::chapter_role,'vice_president'::chapter_role,
  'editor'::chapter_role,'general_secretary'::chapter_role,'assistant_secretary_general'::chapter_role,
  'public_relations_officer'::chapter_role,'director_socials'::chapter_role
]))
with check (app_private.has_role(ARRAY[
  'president'::chapter_role,'administrator'::chapter_role,'vice_president'::chapter_role,
  'editor'::chapter_role,'general_secretary'::chapter_role,'assistant_secretary_general'::chapter_role,
  'public_relations_officer'::chapter_role,'director_socials'::chapter_role
]));

drop policy if exists "Moderators can update reports" on public.story_reports;
create policy "Moderators can update reports"
on public.story_reports for update to authenticated
using (app_private.has_role(ARRAY[
  'president'::chapter_role,'administrator'::chapter_role,'vice_president'::chapter_role,
  'moderator'::chapter_role,'editor'::chapter_role,'general_secretary'::chapter_role,
  'assistant_secretary_general'::chapter_role,'public_relations_officer'::chapter_role
]))
with check (
  status = any (array['reviewed'::text,'dismissed'::text])
  and reviewed_by = (select auth.uid())
  and reviewed_at is not null
  and app_private.has_role(ARRAY[
    'president'::chapter_role,'administrator'::chapter_role,'vice_president'::chapter_role,
    'moderator'::chapter_role,'editor'::chapter_role,'general_secretary'::chapter_role,
    'assistant_secretary_general'::chapter_role,'public_relations_officer'::chapter_role
  ])
);

drop policy if exists "Students and authorised executives read photo submissions" on storage.objects;
create policy "Students and authorised executives read photo submissions"
on storage.objects for select to authenticated
using (
  bucket_id = 'student-photo-submissions'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or app_private.has_role(ARRAY[
      'president'::chapter_role,'administrator'::chapter_role,'vice_president'::chapter_role,
      'moderator'::chapter_role,'editor'::chapter_role,'general_secretary'::chapter_role,
      'assistant_secretary_general'::chapter_role,'public_relations_officer'::chapter_role
    ])
  )
);

drop policy if exists "Authorised executives delete student story photos" on storage.objects;
create policy "Authorised executives delete student story photos"
on storage.objects for delete to authenticated
using (
  bucket_id = 'student-photo-submissions'
  and app_private.has_role(ARRAY[
    'president'::chapter_role,'administrator'::chapter_role,'vice_president'::chapter_role,
    'moderator'::chapter_role,'editor'::chapter_role,'general_secretary'::chapter_role,
    'assistant_secretary_general'::chapter_role,'public_relations_officer'::chapter_role
  ])
);
