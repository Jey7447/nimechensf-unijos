-- Grant the two comment columns required by the community discussion UI.
-- RLS continues to restrict rows to visible comments on published stories.

begin;

grant select (user_id, parent_comment_id)
  on public.story_comments to authenticated;

commit;
