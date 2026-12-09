create table if not exists public.membership_review_events (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  previous_status public.member_status not null,
  new_status public.member_status not null,
  rejection_reason text,
  reviewed_by uuid not null references auth.users(id) on delete restrict,
  reviewed_at timestamptz not null default now()
);

create index if not exists membership_review_events_profile_reviewed_idx
  on public.membership_review_events(profile_id, reviewed_at desc);

alter table public.membership_review_events enable row level security;

revoke all on public.membership_review_events from anon, authenticated;
grant select on public.membership_review_events to authenticated;

drop policy if exists "Chapter administrators can read membership review history"
  on public.membership_review_events;

create policy "Chapter administrators can read membership review history"
on public.membership_review_events
for select
to authenticated
using (
  (select app_private.has_role(array[
    'president'::public.chapter_role,
    'administrator'::public.chapter_role,
    'editor'::public.chapter_role,
    'finance'::public.chapter_role,
    'moderator'::public.chapter_role
  ]))
);

create or replace function public.enforce_student_membership_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_can_review boolean;
begin
  if v_actor is null then
    return new;
  end if;

  v_can_review := app_private.has_role(
    array['president'::public.chapter_role, 'administrator'::public.chapter_role]
  );

  if new.status is distinct from old.status then
    if not v_can_review then
      raise exception 'Only the chapter president or an administrator can change student membership status.'
        using errcode = '42501';
    end if;

    if new.status = 'active'::public.member_status
       and new.email_verified_at is null then
      raise exception 'Student email verification is required before approval.'
        using errcode = '23514';
    end if;

    if new.status = 'rejected'::public.member_status
       and nullif(trim(coalesce(new.rejection_reason, '')), '') is null then
      raise exception 'A rejection reason is required.'
        using errcode = '23514';
    end if;

    new.reviewed_at := now();
    new.reviewed_by := v_actor;

    if new.status <> 'rejected'::public.member_status then
      new.rejection_reason := null;
    end if;

    insert into public.membership_review_events (
      profile_id, previous_status, new_status, rejection_reason, reviewed_by, reviewed_at
    ) values (
      new.id, old.status, new.status,
      case when new.status = 'rejected'::public.member_status then new.rejection_reason else null end,
      v_actor, new.reviewed_at
    );
  else
    new.reviewed_at := old.reviewed_at;
    new.reviewed_by := old.reviewed_by;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_student_membership_review() from public, anon, authenticated;