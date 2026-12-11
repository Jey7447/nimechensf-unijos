-- Fix reply-parent validation for MechE Voices comments.
-- Qualify outer-row columns so PostgreSQL does not bind them to the inner parent alias.

begin;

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
      where s.id = story_comments.story_id
        and s.status = 'published'
    )
    and (
      story_comments.parent_comment_id is null
      or exists (
        select 1
        from public.story_comments parent
        where parent.id = story_comments.parent_comment_id
          and parent.story_id = story_comments.story_id
          and parent.status = 'visible'
      )
    )
  );

commit;
