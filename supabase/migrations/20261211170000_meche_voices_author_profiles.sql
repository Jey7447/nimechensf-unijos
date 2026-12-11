-- Public, minimal author cards for MechE Voices.
-- This view intentionally exposes only identity fields suitable for a student profile.
-- It excludes anonymous stories and inactive profiles; no matriculation number, email or phone is exposed.

create or replace view public.story_author_profiles
with (security_invoker = false)
as
select
  s.id as story_id,
  p.id as author_id,
  p.full_name,
  p.username,
  p.level_id
from public.stories s
join public.profiles p on p.id = s.submitter_id
where s.status = 'published'
  and s.is_anonymous = false
  and p.status = 'active';

revoke all on public.story_author_profiles from public, anon;
grant select on public.story_author_profiles to authenticated;
