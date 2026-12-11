-- MechE Voices community foundation.
-- Review and apply through a controlled database rollout. This file is not applied automatically.

begin;

alter table public.stories
  add column if not exists category text not null default 'general'
    check (category in ('general','question','achievement','project','campus_life'));

-- Keep the submitter identity out of every ordinary story read.
revoke select on table public.stories from anon, authenticated;
revoke insert on table public.stories from anon;
grant insert (title, body, display_name, is_anonymous, submitter_id, category, status)
  on table public.stories to authenticated;
grant select (id, title, body, display_name, is_anonymous, category, status, reviewed_by,
  reviewed_at, rejection_reason, published_at, created_at, updated_at)
  on table public.stories to authenticated;

drop policy if exists "Anyone can submit a story" on public.stories;
create or replace function app_private.set_story_author_display()
returns trigger language plpgsql security definer set search_path = '' as $
begin
  if new.submitter_id is distinct from (select auth.uid()) then
    raise exception 'Story author must match the signed-in student.';
  end if;
  if new.is_anonymous then
    new.display_name := null;
  else
    select p.full_name into new.display_name from public.profiles p
    where p.id = (select auth.uid()) and p.status = 'active';
    if new.display_name is null then raise exception 'An active student profile is required.'; end if;
  end if;
  return new;
end;
$;
drop trigger if exists set_story_author_display on public.stories;
create trigger set_story_author_display before insert on public.stories
  for each row execute function app_private.set_story_author_display();

create policy "Active students can submit stories"
  on public.stories for insert to authenticated
  with check (
    submitter_id = (select auth.uid())
    and status = 'pending_review'
    and reviewed_by is null and reviewed_at is null and published_at is null
    and exists (select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.status = 'active')
  );

-- Public, read-only projection. Deliberately excludes submitter_id and moderation identity.
create or replace view public.stories_public with (security_invoker = true) as
select id, title, body,
  case when is_anonymous then 'Anonymous' else coalesce(nullif(trim(display_name),''),'Student') end as author_label,
  is_anonymous, category, published_at, created_at
from public.stories
where status = 'published';
grant select (id, title, body, display_name, is_anonymous, category, status, reviewed_by, reviewed_at, rejection_reason, published_at, created_at, updated_at) on public.stories to anon, authenticated;
grant select on public.stories_public to anon, authenticated;

create table if not exists public.story_likes (
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);
alter table public.story_likes enable row level security;
revoke all on public.story_likes from anon, authenticated;
grant insert, delete on public.story_likes to authenticated;
create policy "Active students can like published stories"
  on public.story_likes for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.status = 'active')
    and exists (select 1 from public.stories s where s.id = story_id and s.status = 'published')
  );
create policy "Students can remove their own likes"
  on public.story_likes for delete to authenticated
  using (user_id = (select auth.uid()));

create or replace view public.story_like_counts with (security_invoker = true) as
select story_id, count(*)::integer as like_count
from public.story_likes
group by story_id;
grant select on public.story_like_counts to anon, authenticated;
-- Counts are public, but individual liker identities are never exposed.
grant select (story_id) on public.story_likes to anon, authenticated;
create policy "Public can count likes on published stories" on public.story_likes
  for select to anon, authenticated
  using (exists (select 1 from public.stories s where s.id = story_id and s.status = 'published'));

create table if not exists public.story_comments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  body text not null check (length(trim(body)) between 1 and 1200),
  status text not null default 'visible' check (status in ('visible','hidden')),
  created_at timestamptz not null default now()
);
create index if not exists story_comments_story_created_idx
  on public.story_comments(story_id, created_at desc);
alter table public.story_comments enable row level security;
revoke all on public.story_comments from anon, authenticated;
grant select (id, story_id, display_name, body, created_at) on public.story_comments to authenticated;
grant insert (story_id, user_id, display_name, body) on public.story_comments to authenticated;
create or replace function app_private.set_story_comment_author()
returns trigger language plpgsql security definer set search_path = '' as $
begin
  select p.full_name into new.display_name from public.profiles p
  where p.id = (select auth.uid()) and p.status = 'active';
  if new.display_name is null then raise exception 'An active student profile is required.'; end if;
  return new;
end;
$;
drop trigger if exists set_story_comment_author on public.story_comments;
create trigger set_story_comment_author before insert on public.story_comments
  for each row execute function app_private.set_story_comment_author();

create policy "Active students read visible comments"
  on public.story_comments for select to authenticated
  using (
    status = 'visible'
    and exists (select 1 from public.stories s where s.id = story_id and s.status = 'published')
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.status = 'active')
  );
create policy "Active students add comments"
  on public.story_comments for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.status = 'active')
    and exists (select 1 from public.stories s where s.id = story_id and s.status = 'published')
  );

create table if not exists public.story_reports (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('spam','harassment','inappropriate','misinformation','other')),
  details text check (details is null or length(details) <= 1000),
  status text not null default 'open' check (status in ('open','reviewed','dismissed')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (story_id, reporter_id)
);
alter table public.story_reports enable row level security;
revoke all on public.story_reports from anon, authenticated;
grant insert (story_id, reporter_id, reason, details) on public.story_reports to authenticated;
grant select (id, story_id, reason, details, status, created_at) on public.story_reports to authenticated;
create policy "Active students can report published stories"
  on public.story_reports for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.status = 'active')
    and exists (select 1 from public.stories s where s.id = story_id and s.status = 'published')
  );
create policy "Moderators can review reports"
  on public.story_reports for select to authenticated
  using ((select app_private.has_role(array['president'::chapter_role,'administrator'::chapter_role,'moderator'::chapter_role,'editor'::chapter_role])));

-- A narrow privileged lookup: only authorised story reviewers can resolve an anonymous author's identity.
create or replace function public.get_story_submitter(p_story_id uuid)
returns table (submitter_id uuid, full_name text)
language sql
security definer
set search_path = ''
as $$
  select s.submitter_id, p.full_name
  from public.stories s
  left join public.profiles p on p.id = s.submitter_id
  where s.id = p_story_id
    and (select auth.uid()) is not null
    and (select app_private.has_role(array['president'::chapter_role,'administrator'::chapter_role,'moderator'::chapter_role,'editor'::chapter_role]))
$$;
revoke all on function public.get_story_submitter(uuid) from public, anon;
grant execute on function public.get_story_submitter(uuid) to authenticated;

commit;
