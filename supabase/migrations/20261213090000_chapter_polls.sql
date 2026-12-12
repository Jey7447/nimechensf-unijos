-- Chapter polls: private ballots, one vote per active student, controlled publishing.
create table if not exists public.chapter_polls (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(btrim(question)) between 8 and 240),
  description text,
  status text not null default 'draft' check (status in ('draft','published','closed')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chapter_polls_valid_window check (ends_at > starts_at)
);
create table if not exists public.chapter_poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.chapter_polls(id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 160),
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  unique (poll_id, sort_order),
  unique (poll_id, id)
);
create table if not exists public.chapter_poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.chapter_polls(id) on delete cascade,
  option_id uuid not null,
  voter_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint chapter_poll_votes_one_vote unique (poll_id, voter_id),
  constraint chapter_poll_votes_option_belongs_to_poll
    foreign key (poll_id, option_id)
    references public.chapter_poll_options(poll_id, id) on delete cascade
);
create index if not exists chapter_polls_status_window_idx on public.chapter_polls(status, starts_at, ends_at);
create index if not exists chapter_poll_votes_poll_idx on public.chapter_poll_votes(poll_id);

alter table public.chapter_polls enable row level security;
alter table public.chapter_poll_options enable row level security;
alter table public.chapter_poll_votes enable row level security;

drop policy if exists "Active students read published polls" on public.chapter_polls;
create policy "Active students read published polls" on public.chapter_polls
for select to authenticated using (
  status in ('published','closed') and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.status = 'active' and p.email_verified_at is not null
  )
);
drop policy if exists "Poll managers read all polls" on public.chapter_polls;
create policy "Poll managers read all polls" on public.chapter_polls
for select to authenticated using (
  app_private.has_role(array['president','administrator','general_secretary','assistant_secretary_general','public_relations_officer','director_socials']::public.chapter_role[])
);
drop policy if exists "Poll managers create polls" on public.chapter_polls;
create policy "Poll managers create polls" on public.chapter_polls
for insert to authenticated with check (
  created_by = (select auth.uid()) and
  app_private.has_role(array['president','administrator','general_secretary','assistant_secretary_general','public_relations_officer','director_socials']::public.chapter_role[])
);
drop policy if exists "Poll managers delete drafts" on public.chapter_polls;
create policy "Poll managers delete drafts" on public.chapter_polls
for delete to authenticated using (
  status = 'draft' and app_private.has_role(array['president','administrator','general_secretary','assistant_secretary_general','public_relations_officer','director_socials']::public.chapter_role[])
);
drop policy if exists "Poll managers update polls" on public.chapter_polls;
create policy "Poll managers update polls" on public.chapter_polls
for update to authenticated using (
  app_private.has_role(array['president','administrator','general_secretary','assistant_secretary_general','public_relations_officer','director_socials']::public.chapter_role[])
) with check (
  app_private.has_role(array['president','administrator','general_secretary','assistant_secretary_general','public_relations_officer','director_socials']::public.chapter_role[])
);

drop policy if exists "Active students read options for available polls" on public.chapter_poll_options;
create policy "Active students read options for available polls" on public.chapter_poll_options
for select to authenticated using (
  exists (select 1 from public.chapter_polls p where p.id = poll_id and p.status in ('published','closed'))
  and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.status = 'active' and p.email_verified_at is not null)
);
drop policy if exists "Poll managers read options" on public.chapter_poll_options;
create policy "Poll managers read options" on public.chapter_poll_options
for select to authenticated using (
  app_private.has_role(array['president','administrator','general_secretary','assistant_secretary_general','public_relations_officer','director_socials']::public.chapter_role[])
);
drop policy if exists "Poll managers add options to drafts" on public.chapter_poll_options;
create policy "Poll managers add options to drafts" on public.chapter_poll_options
for insert to authenticated with check (
  exists (select 1 from public.chapter_polls p where p.id = poll_id and p.status = 'draft')
  and app_private.has_role(array['president','administrator','general_secretary','assistant_secretary_general','public_relations_officer','director_socials']::public.chapter_role[])
);
drop policy if exists "Poll managers update draft options" on public.chapter_poll_options;
create policy "Poll managers update draft options" on public.chapter_poll_options
for update to authenticated using (
  exists (select 1 from public.chapter_polls p where p.id = poll_id and p.status = 'draft')
  and app_private.has_role(array['president','administrator','general_secretary','assistant_secretary_general','public_relations_officer','director_socials']::public.chapter_role[])
) with check (
  exists (select 1 from public.chapter_polls p where p.id = poll_id and p.status = 'draft')
  and app_private.has_role(array['president','administrator','general_secretary','assistant_secretary_general','public_relations_officer','director_socials']::public.chapter_role[])
);
drop policy if exists "Poll managers delete draft options" on public.chapter_poll_options;
create policy "Poll managers delete draft options" on public.chapter_poll_options
for delete to authenticated using (
  exists (select 1 from public.chapter_polls p where p.id = poll_id and p.status = 'draft')
  and app_private.has_role(array['president','administrator','general_secretary','assistant_secretary_general','public_relations_officer','director_socials']::public.chapter_role[])
);

drop policy if exists "Voters can read own ballot" on public.chapter_poll_votes;
create policy "Voters can read own ballot" on public.chapter_poll_votes
for select to authenticated using (voter_id = (select auth.uid()));
drop policy if exists "Active students cast one ballot" on public.chapter_poll_votes;
create policy "Active students cast one ballot" on public.chapter_poll_votes
for insert to authenticated with check (
  voter_id = (select auth.uid())
  and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.status = 'active' and p.email_verified_at is not null)
  and exists (select 1 from public.chapter_polls p where p.id = poll_id and p.status = 'published' and now() >= p.starts_at and now() < p.ends_at)
);
revoke all on public.chapter_poll_votes from anon, authenticated;
grant select, insert on public.chapter_poll_votes to authenticated;
revoke all on public.chapter_polls, public.chapter_poll_options from anon;
grant select, insert, update, delete on public.chapter_polls to authenticated;
grant select, insert, update, delete on public.chapter_poll_options to authenticated;

create or replace function public.chapter_poll_results(p_poll_id uuid)
returns table(option_id uuid, option_label text, vote_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.label, count(v.id)::bigint
  from public.chapter_poll_options o
  left join public.chapter_poll_votes v on v.option_id = o.id and v.poll_id = o.poll_id
  where o.poll_id = p_poll_id
    and exists (
      select 1 from public.chapter_polls p
      where p.id = p_poll_id
        and p.status in ('published','closed')
        and (
          (p.status = 'closed' or p.ends_at <= now())
          or exists (select 1 from public.chapter_poll_votes mine where mine.poll_id = p.id and mine.voter_id = (select auth.uid()))
          or app_private.has_role(array['president','administrator','general_secretary','assistant_secretary_general','public_relations_officer','director_socials']::public.chapter_role[])
        )
    )
    and exists (select 1 from public.profiles me where me.id = (select auth.uid()) and me.status = 'active' and me.email_verified_at is not null)
  group by o.id, o.label, o.sort_order
  order by o.sort_order
$$;
revoke all on function public.chapter_poll_results(uuid) from public, anon;
grant execute on function public.chapter_poll_results(uuid) to authenticated;

-- A poll cannot be published until it has at least two answer options.
create or replace function app_private.ensure_poll_has_options()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' then
    if (select count(*) from public.chapter_poll_options where poll_id = new.id) < 2 then
      raise exception 'A poll needs at least two answer options before it can be published.';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists chapter_polls_require_options on public.chapter_polls;
create trigger chapter_polls_require_options
before insert or update of status on public.chapter_polls
for each row execute function app_private.ensure_poll_has_options();
