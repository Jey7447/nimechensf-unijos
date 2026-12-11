-- MechE Voices: student self-management, discussion replies, notifications and report triage.
begin;

-- Students may revise their own stories. Any revision returns the story to moderation.
grant select (id, submitter_id) on public.stories to authenticated;
grant update (title, body, category, is_anonymous, display_name, status, reviewed_by, reviewed_at, published_at)
  on public.stories to authenticated;
grant delete on public.stories to authenticated;

drop policy if exists "Students can update own stories" on public.stories;
create policy "Students can update own stories"
  on public.stories for update to authenticated
  using (
    submitter_id = (select auth.uid())
    and status in ('pending_review'::public.content_status, 'published'::public.content_status, 'rejected'::public.content_status)
  )
  with check (
    submitter_id = (select auth.uid())
    and status = 'pending_review'::public.content_status
    and reviewed_by is null and reviewed_at is null and published_at is null
    and exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.status='active')
  );

drop policy if exists "Students can delete own unreviewed stories" on public.stories;
create policy "Students can delete own unreviewed stories"
  on public.stories for delete to authenticated
  using (submitter_id=(select auth.uid()) and status in ('pending_review'::public.content_status,'rejected'::public.content_status));

-- The existing author validation trigger also protects edits from changing ownership or display identity.
drop trigger if exists set_story_author_display on public.stories;
create trigger set_story_author_display
before insert or update of submitter_id, is_anonymous, display_name, image_paths on public.stories
for each row execute function app_private.set_story_author_display();

-- Replies are linked to a parent comment, while remaining within the same story.
alter table public.story_comments add column if not exists parent_comment_id uuid
  references public.story_comments(id) on delete cascade;
create index if not exists story_comments_parent_idx on public.story_comments(parent_comment_id, created_at);
create index if not exists story_comments_user_id_idx on public.story_comments(user_id);
grant insert (story_id,user_id,display_name,body,parent_comment_id) on public.story_comments to authenticated;
grant update (body) on public.story_comments to authenticated;
grant delete on public.story_comments to authenticated;

drop policy if exists "Active students add comments" on public.story_comments;
create policy "Active students add comments"
  on public.story_comments for insert to authenticated
  with check (
    user_id=(select auth.uid())
    and exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.status='active')
    and exists (select 1 from public.stories s where s.id=story_id and s.status='published')
    and (
      parent_comment_id is null or exists (
        select 1 from public.story_comments parent
        where parent.id=parent_comment_id and parent.story_id=story_id and parent.status='visible'
      )
    )
  );

drop policy if exists "Students can edit own comments" on public.story_comments;
create policy "Students can edit own comments"
  on public.story_comments for update to authenticated
  using (user_id=(select auth.uid()) and status='visible')
  with check (user_id=(select auth.uid()) and status='visible' and length(trim(body)) between 1 and 1200);
drop policy if exists "Students can delete own comments" on public.story_comments;
create policy "Students can delete own comments"
  on public.story_comments for delete to authenticated
  using (user_id=(select auth.uid()));

-- A private per-student inbox. Notifications are written by database triggers, not client inserts.
create table if not exists public.story_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  story_id uuid references public.stories(id) on delete cascade,
  comment_id uuid references public.story_comments(id) on delete cascade,
  kind text not null check (kind in ('like','comment','reply')),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists story_notifications_recipient_created_idx
  on public.story_notifications(recipient_id, created_at desc);
create index if not exists story_likes_user_story_idx on public.story_likes(user_id, story_id);
create index if not exists story_reports_reporter_id_idx on public.story_reports(reporter_id);
create index if not exists story_reports_reviewed_by_idx on public.story_reports(reviewed_by);
alter table public.story_notifications enable row level security;
revoke all on public.story_notifications from anon, authenticated;
grant select (id,actor_id,story_id,comment_id,kind,created_at,read_at) on public.story_notifications to authenticated;
grant update (read_at) on public.story_notifications to authenticated;
drop policy if exists "Students read own story notifications" on public.story_notifications;
create policy "Students read own story notifications"
  on public.story_notifications for select to authenticated
  using (recipient_id=(select auth.uid()));
drop policy if exists "Students mark own story notifications read" on public.story_notifications;
create policy "Students mark own story notifications read"
  on public.story_notifications for update to authenticated
  using (recipient_id=(select auth.uid()))
  with check (recipient_id=(select auth.uid()));

create or replace function app_private.notify_story_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient uuid;
  parent_author uuid;
  target_story uuid;
  notification_kind text;
begin
  if tg_table_name = 'story_likes' then
    select submitter_id into recipient from public.stories where id=new.story_id;
    target_story := new.story_id;
    notification_kind := 'like';
  else
    target_story := new.story_id;
    select submitter_id into recipient from public.stories where id=new.story_id;
    if new.parent_comment_id is not null then
      select user_id into parent_author from public.story_comments where id=new.parent_comment_id;
      if parent_author is not null and parent_author <> new.user_id then
        recipient := parent_author;
        notification_kind := 'reply';
      else
        notification_kind := 'comment';
      end if;
    else
      notification_kind := 'comment';
    end if;
  end if;
  if recipient is not null and recipient <> new.user_id then
    insert into public.story_notifications(recipient_id,actor_id,story_id,comment_id,kind)
    values(recipient,new.user_id,target_story,
      case when tg_table_name='story_comments' then new.id else null end,notification_kind);
  end if;
  return new;
end;
$$;

revoke all on function app_private.notify_story_activity() from public, anon, authenticated;

-- Trigger-only author validation function; it must not be directly callable by API roles.
revoke all on function app_private.set_story_author_display() from public, anon, authenticated;

drop trigger if exists notify_story_like on public.story_likes;
create trigger notify_story_like after insert on public.story_likes
for each row execute function app_private.notify_story_activity();
drop trigger if exists notify_story_comment on public.story_comments;
create trigger notify_story_comment after insert on public.story_comments
for each row execute function app_private.notify_story_activity();

-- Moderators can update report disposition without exposing reporter identities to students.
grant update (status,reviewed_by,reviewed_at) on public.story_reports to authenticated;
drop policy if exists "Moderators can update reports" on public.story_reports;
create policy "Moderators can update reports"
  on public.story_reports for update to authenticated
  using ((select app_private.has_role(array[
    'president'::public.chapter_role,'administrator'::public.chapter_role,'moderator'::public.chapter_role,
    'editor'::public.chapter_role,'general_secretary'::public.chapter_role,
    'assistant_secretary_general'::public.chapter_role,'public_relations_officer'::public.chapter_role
  ])))
  with check (
    status in ('reviewed','dismissed')
    and reviewed_by=(select auth.uid())
    and reviewed_at is not null
    and (select app_private.has_role(array[
      'president'::public.chapter_role,'administrator'::public.chapter_role,'moderator'::public.chapter_role,
      'editor'::public.chapter_role,'general_secretary'::public.chapter_role,
      'assistant_secretary_general'::public.chapter_role,'public_relations_officer'::public.chapter_role
    ]))
  );


-- Keep the aggregate like-count endpoint safe without exposing individual likes.
-- The view runs with caller permissions; this narrowly scoped helper returns only
-- a count for a published story and never returns user identifiers.
create or replace function app_private.story_like_count(p_story_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $function$
  select count(*)::integer
  from public.story_likes l
  join public.stories s on s.id=l.story_id
  where l.story_id=p_story_id
    and s.status='published'::public.content_status;
$function$;
revoke all on function app_private.story_like_count(uuid) from public, anon;
grant execute on function app_private.story_like_count(uuid) to anon, authenticated;

create or replace view public.story_like_counts
with (security_invoker=true)
as
select s.id as story_id,
       app_private.story_like_count(s.id) as like_count
from public.stories_public s;

commit;
