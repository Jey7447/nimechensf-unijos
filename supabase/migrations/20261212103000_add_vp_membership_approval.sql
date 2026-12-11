begin;

-- The Vice President shares student membership approval authority with the
-- General Secretary and Assistant General Secretary. President and Admin
-- retain their existing authority.
drop policy if exists "Secretariat and chapter leadership review membership" on public.profiles;
create policy "Secretariat and chapter leadership review membership"
on public.profiles
for update
to authenticated
using (
  app_private.has_role(array[
    'president',
    'administrator',
    'vice_president',
    'general_secretary',
    'assistant_secretary_general'
  ]::public.chapter_role[])
)
with check (
  app_private.has_role(array[
    'president',
    'administrator',
    'vice_president',
    'general_secretary',
    'assistant_secretary_general'
  ]::public.chapter_role[])
);

commit;
