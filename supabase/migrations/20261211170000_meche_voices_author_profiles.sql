-- Minimal, authenticated-only author lookups for MechE Voices.
-- Use a private SECURITY DEFINER helper behind public SECURITY INVOKER RPCs.
-- This avoids a SECURITY DEFINER view and never returns private profile fields.

drop view if exists public.story_author_profiles;

create or replace function app_private.get_story_author_profiles(p_story_ids uuid[])
returns table (
  story_id uuid,
  author_id uuid,
  full_name text,
  username text,
  level_id smallint
)
language sql
stable
security definer
set search_path = ''
as $function$
  select s.id, p.id, p.full_name, p.username, p.level_id
  from public.stories s
  join public.profiles p on p.id = s.submitter_id
  where s.id = any(coalesce(p_story_ids, '{}'::uuid[]))
    and s.status = 'published'::public.content_status
    and s.is_anonymous = false
    and p.status = 'active'::public.member_status
    and (select auth.uid()) is not null;
$function$;

revoke all on function app_private.get_story_author_profiles(uuid[]) from public, anon, authenticated;
grant execute on function app_private.get_story_author_profiles(uuid[]) to authenticated;

create or replace function public.get_story_author_profiles(p_story_ids uuid[])
returns table (
  story_id uuid,
  author_id uuid,
  full_name text,
  username text,
  level_id smallint
)
language sql
stable
security invoker
set search_path = ''
as $function$
  select * from app_private.get_story_author_profiles(p_story_ids);
$function$;

revoke all on function public.get_story_author_profiles(uuid[]) from public, anon;
grant execute on function public.get_story_author_profiles(uuid[]) to authenticated;

create or replace function app_private.get_story_author_profile(p_username text)
returns table (
  author_id uuid,
  full_name text,
  username text,
  level_id smallint
)
language sql
stable
security definer
set search_path = ''
as $function$
  select p.id, p.full_name, p.username, p.level_id
  from public.profiles p
  where p.username = p_username
    and p.status = 'active'::public.member_status
    and (select auth.uid()) is not null
    and exists (
      select 1
      from public.stories s
      where s.submitter_id = p.id
        and s.status = 'published'::public.content_status
        and s.is_anonymous = false
    )
  limit 1;
$function$;

revoke all on function app_private.get_story_author_profile(text) from public, anon, authenticated;
grant execute on function app_private.get_story_author_profile(text) to authenticated;

create or replace function public.get_story_author_profile(p_username text)
returns table (
  author_id uuid,
  full_name text,
  username text,
  level_id smallint
)
language sql
stable
security invoker
set search_path = ''
as $function$
  select * from app_private.get_story_author_profile(p_username);
$function$;

revoke all on function public.get_story_author_profile(text) from public, anon;
grant execute on function public.get_story_author_profile(text) to authenticated;
