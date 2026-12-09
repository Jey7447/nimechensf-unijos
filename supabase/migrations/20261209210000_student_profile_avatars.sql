-- Student profile avatars: public display, private ownership for writes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'student-avatars',
  'student-avatars',
  true,
  3145728,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Active students upload own avatar"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'student-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.status = 'active'::public.member_status
  )
);

create policy "Students manage own avatar objects"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'student-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Students replace own avatar"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'student-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'student-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.status = 'active'::public.member_status
  )
);

create policy "Students delete own avatar"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'student-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);