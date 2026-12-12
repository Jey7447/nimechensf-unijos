begin;

-- Align membership decisions with the approved leadership roles.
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
    array[
      'president'::public.chapter_role,
      'administrator'::public.chapter_role,
      'vice_president'::public.chapter_role,
      'general_secretary'::public.chapter_role,
      'assistant_secretary_general'::public.chapter_role
    ]
  );

  if new.status is distinct from old.status then
    if not v_can_review then
      raise exception 'You are not authorised to change student membership status.'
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

-- Only an Administrator can appoint, change, or deactivate executive positions.
create or replace function public.manage_chapter_appointment(
  p_user_id uuid,
  p_role public.chapter_role,
  p_is_active boolean
)
returns void
language plpgsql
set search_path = ''
as $function$
declare
  v_actor uuid := (select auth.uid());
begin
  if v_actor is null
     or not app_private.has_role(array['administrator'::public.chapter_role]) then
    raise exception 'Only the chapter Administrator can manage executive appointments'
      using errcode = '42501';
  end if;

  if p_user_id is null or p_user_id = v_actor then
    raise exception 'The Administrator account cannot be appointed or removed through this panel';
  end if;

  if p_is_active then
    if p_role is null or p_role not in (
      'president'::public.chapter_role,
      'vice_president'::public.chapter_role,
      'general_secretary'::public.chapter_role,
      'assistant_secretary_general'::public.chapter_role,
      'public_relations_officer'::public.chapter_role,
      'financial_secretary'::public.chapter_role,
      'treasurer'::public.chapter_role,
      'welfare_secretary'::public.chapter_role,
      'director_socials'::public.chapter_role,
      'director_sports'::public.chapter_role
    ) then
      raise exception 'Select a valid elected executive position';
    end if;

    if not exists (
      select 1 from public.profiles p
      where p.id = p_user_id
        and p.status = 'active'
        and p.email_verified_at is not null
    ) then
      raise exception 'Only an email-verified, approved student can be appointed';
    end if;

    insert into public.chapter_admins (user_id, role, appointed_by, appointed_at, is_active)
    values (p_user_id, p_role, v_actor, now(), true)
    on conflict (user_id) do update
      set role = excluded.role,
          appointed_by = excluded.appointed_by,
          appointed_at = excluded.appointed_at,
          is_active = true;
  else
    update public.chapter_admins
       set is_active = false
     where user_id = p_user_id;
    if not found then
      raise exception 'No appointment record exists for this student';
    end if;
  end if;
end;
$function$;

revoke all on function public.manage_chapter_appointment(uuid, public.chapter_role, boolean) from public, anon;
grant execute on function public.manage_chapter_appointment(uuid, public.chapter_role, boolean) to authenticated;

-- Remove legacy direct appointment policies; appointment writes go through the
-- guarded function and only an Administrator can read/manage the roster.
drop policy if exists "Super admin inserts chapter appointments" on public.chapter_admins;
drop policy if exists "Super admin updates chapter appointments" on public.chapter_admins;
drop policy if exists "Super admin reads chapter appointment roster" on public.chapter_admins;
drop policy if exists "Admins manage executive appointments" on public.chapter_admins;
create policy "Admins manage executive appointments"
on public.chapter_admins
for all
to authenticated
using (app_private.has_role(array['administrator'::public.chapter_role]))
with check (app_private.has_role(array['administrator'::public.chapter_role]));

-- Preserve normal profile editing while removing broad/anonymous profile updates.
revoke update on public.profiles from anon, authenticated;
revoke update (created_at,email,email_verified_at,full_name,gender,id,level_id,matric_number,phone,rejection_reason,reviewed_at,reviewed_by,status,updated_at,username)
  on public.profiles from anon, authenticated;
grant update (full_name,username,phone,gender,level_id,status,rejection_reason)
  on public.profiles to authenticated;

drop policy if exists "Secretariat and chapter leadership review membership" on public.profiles;
create policy "Secretariat and chapter leadership review membership"
on public.profiles
for update
to authenticated
using (app_private.has_role(array[
  'president'::public.chapter_role,
  'administrator'::public.chapter_role,
  'vice_president'::public.chapter_role,
  'general_secretary'::public.chapter_role,
  'assistant_secretary_general'::public.chapter_role
]))
with check (app_private.has_role(array[
  'president'::public.chapter_role,
  'administrator'::public.chapter_role,
  'vice_president'::public.chapter_role,
  'general_secretary'::public.chapter_role,
  'assistant_secretary_general'::public.chapter_role
]));

commit;
