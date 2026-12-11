-- Align story-photo access with the roles authorised in the MechE Voices review desk.
drop policy if exists "Students and admins read photo submissions" on storage.objects;
create policy "Students and authorised executives read photo submissions"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'student-photo-submissions'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select app_private.has_role(array[
      'president'::public.chapter_role,
      'administrator'::public.chapter_role,
      'moderator'::public.chapter_role,
      'editor'::public.chapter_role,
      'general_secretary'::public.chapter_role,
      'assistant_secretary_general'::public.chapter_role,
      'public_relations_officer'::public.chapter_role
    ]))
  )
);

-- Allow authorised executives to remove attached photos as part of story deletion.
create policy "Authorised executives delete student story photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'student-photo-submissions'
  and (select app_private.has_role(array[
    'president'::public.chapter_role,
    'administrator'::public.chapter_role,
    'moderator'::public.chapter_role,
    'editor'::public.chapter_role,
    'general_secretary'::public.chapter_role,
    'assistant_secretary_general'::public.chapter_role,
    'public_relations_officer'::public.chapter_role
  ]))
);
