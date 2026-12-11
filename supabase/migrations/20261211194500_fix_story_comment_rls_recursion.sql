-- Avoid recursive RLS evaluation when validating a reply's parent comment.
-- The private SECURITY DEFINER helper reads only the parent/story/status tuple.

begin;

create or replace function app_private.is_visible_story_comment_parent(
  p_parent_comment_id uuid,
  p_story_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.story_comments parent
    where parent.id = p_parent_comment_id
      and parent.story_id = p_story_id
      and parent.status = 'visible'
  );
$function$;

revoke all on function app_private.is_visible_story_comment_parent(uuid, uuid)
  from public, anon, authenticated;
grant execute on function app_private.is_visible_story_comment_parent(uuid, uuid)
  to authenticated;

drop policy if exists "Active students add comments" on public.story_comments;

create policy "Active students add comments"
  on public.story_comments for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.status = 'active'
    )
    and exists (
      select 1
      from public.stories s
      where s.id = public.story_comments.story_id
        and s.status = 'published'
    )
    and (
      public.story_comments.parent_comment_id is null
      or (select app_private.is_visible_story_comment_parent(
        public.story_comments.parent_comment_id,
        public.story_comments.story_id
      ))
    )
  );

commit;
