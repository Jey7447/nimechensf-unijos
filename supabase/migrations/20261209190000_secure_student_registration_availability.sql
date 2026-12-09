-- Safely check registration identifiers without exposing student profile rows.
-- The SECURITY DEFINER lookup lives in the non-exposed app_private schema.
-- A narrow SECURITY INVOKER wrapper is the only function exposed through the Data API.

create or replace function app_private.check_student_registration_availability(
  p_username text,
  p_matric_number text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_username text := lower(trim(coalesce(p_username, '')));
  v_matric_number text := upper(trim(coalesce(p_matric_number, '')));
begin
  if v_username !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'Invalid username format.';
  end if;

  if v_matric_number !~ '^UJ/[0-9]{4}/EN/[0-9]{3,4}$' then
    raise exception 'Invalid matriculation number format.';
  end if;

  return jsonb_build_object(
    'username_available',
    not exists (
      select 1
      from public.profiles p
      where lower(p.username) = v_username
    ),
    'matric_number_available',
    not exists (
      select 1
      from public.profiles p
      where upper(p.matric_number) = v_matric_number
    )
  );
end;
$function$;

revoke all on function app_private.check_student_registration_availability(text, text) from public;
grant usage on schema app_private to anon, authenticated;
grant execute on function app_private.check_student_registration_availability(text, text) to anon, authenticated;

create or replace function public.check_student_registration_availability(
  p_username text,
  p_matric_number text
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
  select app_private.check_student_registration_availability(p_username, p_matric_number);
$function$;

revoke all on function public.check_student_registration_availability(text, text) from public;
grant execute on function public.check_student_registration_availability(text, text) to anon, authenticated;
