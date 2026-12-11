-- Align profile read access with the student-record roles exposed in the admin UI.
-- The existing president/admin/finance/moderator and editor policies remain unchanged.

begin;

create policy "Executive officers can read all profiles"
  on public.profiles
  for select
  to authenticated
  using (
    (select app_private.has_role(array[
      'vice_president'::public.chapter_role,
      'general_secretary'::public.chapter_role,
      'assistant_secretary_general'::public.chapter_role,
      'financial_secretary'::public.chapter_role,
      'treasurer'::public.chapter_role,
      'public_relations_officer'::public.chapter_role,
      'director_socials'::public.chapter_role
    ]))
  );

commit;
