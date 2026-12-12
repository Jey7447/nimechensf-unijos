-- Allow explicitly authorized poll managers to retrieve aggregate results
-- even if their linked profile has not yet satisfied the student eligibility
-- checks. Student access remains restricted to active, email-verified profiles.
-- Individual ballots and voter identities are never returned.

create or replace function public.chapter_poll_results(p_poll_id uuid)
returns table(option_id uuid, option_label text, vote_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.label, count(v.id)::bigint
  from public.chapter_poll_options o
  left join public.chapter_poll_votes v
    on v.option_id = o.id and v.poll_id = o.poll_id
  where o.poll_id = p_poll_id
    and exists (
      select 1
      from public.chapter_polls p
      where p.id = p_poll_id
        and p.status in ('published','closed')
        and (
          (p.status = 'closed' or p.ends_at <= now())
          or exists (
            select 1
            from public.chapter_poll_votes mine
            where mine.poll_id = p.id
              and mine.voter_id = (select auth.uid())
          )
          or app_private.has_role(
            array[
              'president',
              'administrator',
              'general_secretary',
              'assistant_secretary_general',
              'public_relations_officer',
              'director_socials'
            ]::public.chapter_role[]
          )
        )
    )
    and (
      exists (
        select 1
        from public.profiles me
        where me.id = (select auth.uid())
          and me.status = 'active'
          and me.email_verified_at is not null
      )
      or app_private.has_role(
        array[
          'president',
          'administrator',
          'general_secretary',
          'assistant_secretary_general',
          'public_relations_officer',
          'director_socials'
        ]::public.chapter_role[]
      )
    )
  group by o.id, o.label, o.sort_order
  order by o.sort_order
$$;

revoke all on function public.chapter_poll_results(uuid) from public, anon;
grant execute on function public.chapter_poll_results(uuid) to authenticated;
