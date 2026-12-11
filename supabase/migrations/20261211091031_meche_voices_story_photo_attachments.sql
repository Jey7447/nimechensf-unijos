-- MechE Voices: secure student photo attachments.
-- Uploaded files remain private until their parent story is published.

begin;

alter table public.stories
  add column if not exists image_paths text[] not null default '{}'::text[];

alter table public.stories
  drop constraint if exists stories_image_paths_limit_check;
alter table public.stories
  add constraint stories_image_paths_limit_check
  check (cardinality(image_paths) <= 5);

grant insert (title, body, display_name, is_anonymous, submitter_id, category, status, image_paths)
  on public.stories to authenticated;
grant select (id, title, body, display_name, is_anonymous, category, status, published_at, created_at, updated_at, image_paths)
  on public.stories to anon, authenticated;

create or replace function app_private.set_story_author_display()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  path text;
begin
  if new.submitter_id is distinct from (select auth.uid()) then
    raise exception 'Story author must match the signed-in student.';
  end if;

  if new.is_anonymous then
    new.display_name := null;
  else
    select p.full_name into new.display_name
    from public.profiles p
    where p.id = (select auth.uid()) and p.status = 'active';
    if new.display_name is null then
      raise exception 'An active student profile is required.';
    end if;
  end if;

  if cardinality(coalesce(new.image_paths, '{}'::text[])) > 5 then
    raise exception 'A story can contain at most five photos.';
  end if;

  foreach path in array coalesce(new.image_paths, '{}'::text[]) loop
    if path !~ ('^' || (select auth.uid())::text || '/[0-9a-fA-F-]{36}/[A-Za-z0-9._-]+$')
       or lower(path) !~ '\\.(jpg|jpeg|png|webp)$' then
      raise exception 'Story photos must belong to the signed-in student and use an accepted image format.';
    end if;
  end loop;
  return new;
end;
$$;

create or replace view public.stories_public
with (security_invoker = true)
as
select
  id, title, body,
  case when is_anonymous then 'Anonymous'
       else coalesce(nullif(trim(display_name), ''), 'Student') end as author_label,
  is_anonymous, category, published_at, created_at, image_paths
from public.stories
where status = 'published';

drop policy if exists "Active students read published story photos" on storage.objects;
create policy "Active students read published story photos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'student-photo-submissions'
    and exists (
      select 1
      from public.stories s
      join public.profiles p on p.id = (select auth.uid())
      where p.status = 'active'
        and s.status = 'published'
        and objects.name = any(s.image_paths)
    )
  );

commit;
