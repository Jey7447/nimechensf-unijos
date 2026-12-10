-- Restrict elected executive appointments to the chapter's designated super-admin.
-- Student membership approval remains a separate requirement.

drop policy if exists "President appoints administrators" on public.chapter_admins;
drop policy if exists "President manages administrator appointments" on public.chapter_admins;

create policy "Super admin reads chapter appointment roster"
on public.chapter_admins
for select
to authenticated
using ((select auth.uid()) = 'f3cc7f4c-2768-43b8-ac21-42672cf6ab09'::uuid);

-- The admin workspace reads the current user's appointment and the super-admin
-- panel reads the roster. RLS above and the existing self/President policy
-- constrain which rows authenticated users can see.
create policy "Super admin inserts chapter appointments"
on public.chapter_admins
for insert
to authenticated
with check ((select auth.uid()) = 'f3cc7f4c-2768-43b8-ac21-42672cf6ab09'::uuid);

create policy "Super admin updates chapter appointments"
on public.chapter_admins
for update
to authenticated
using ((select auth.uid()) = 'f3cc7f4c-2768-43b8-ac21-42672cf6ab09'::uuid)
with check ((select auth.uid()) = 'f3cc7f4c-2768-43b8-ac21-42672cf6ab09'::uuid);

grant select, insert, update on public.chapter_admins to authenticated;

create or replace function public.manage_chapter_appointment(
  p_user_id uuid,
  p_role public.chapter_role,
  p_is_active boolean
)
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $function$
declare
  v_actor uuid := (select auth.uid());
begin
  if v_actor is distinct from 'f3cc7f4c-2768-43b8-ac21-42672cf6ab09'::uuid then
    raise exception 'Only the designated chapter super-admin can manage executive appointments'
      using errcode = '42501';
  end if;

  if p_user_id is null or p_user_id = v_actor then
    raise exception 'The super-admin account cannot be appointed or removed through this panel';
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

revoke all on function public.manage_chapter_appointment(uuid, public.chapter_role, boolean)
  from public, anon;
grant execute on function public.manage_chapter_appointment(uuid, public.chapter_role, boolean)
  to authenticated;
