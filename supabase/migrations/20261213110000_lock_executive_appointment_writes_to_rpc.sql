begin;

-- Appointment writes must pass through the guarded RPC. Administrators may
-- read the roster, but must not bypass the RPC by writing chapter_admins directly.
drop policy if exists "Admins manage executive appointments" on public.chapter_admins;
create policy "Administrators read executive appointment roster"
on public.chapter_admins
for select
to authenticated
using (app_private.has_role(array['administrator'::public.chapter_role]));

-- Run the validated appointment operation with the function owner's privileges
-- so RLS does not require a broad direct-write policy on chapter_admins.
create or replace function public.manage_chapter_appointment(
  p_user_id uuid,
  p_role public.chapter_role,
  p_is_active boolean
)
returns void
language plpgsql
security definer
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

commit;
