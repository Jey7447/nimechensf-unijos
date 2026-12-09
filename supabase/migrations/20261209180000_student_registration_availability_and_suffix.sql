-- Support the two-digit matriculation suffix used by some students.
alter table public.profiles
  drop constraint if exists profiles_matric_number_format_check;

alter table public.profiles
  add constraint profiles_matric_number_format_check
  check (matric_number ~ '^UJ/[0-9]{4}/EN/[0-9]{2,4}$') not valid;

-- A narrow availability check lets the registration form give useful feedback
-- without granting anonymous users general read access to student profiles.
create or replace function public.check_student_registration_availability(
  p_username text,
  p_matric_number text
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'username_available',
    not exists (
      select 1 from public.profiles p
      where lower(p.username) = lower(trim(coalesce(p_username, '')))
    ),
    'matric_number_available',
    not exists (
      select 1 from public.profiles p
      where upper(p.matric_number) = upper(trim(coalesce(p_matric_number, '')))
    )
  );
$$;

revoke all on function public.check_student_registration_availability(text, text) from public;
grant execute on function public.check_student_registration_availability(text, text) to anon, authenticated;

create or replace function public.handle_new_student_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_full_name text;
  v_username text;
  v_matric_number text;
  v_level_id smallint;
  v_phone text;
begin
  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  v_username := lower(nullif(trim(coalesce(new.raw_user_meta_data ->> 'username', '')), ''));
  v_matric_number := upper(nullif(trim(coalesce(new.raw_user_meta_data ->> 'matric_number', '')), ''));
  v_phone := nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '');

  if v_full_name is null or char_length(v_full_name) < 3 or char_length(v_full_name) > 120 then
    raise exception 'Please provide a valid full name.';
  end if;
  if v_username is null or v_username !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'Choose a username of 3 to 20 characters using lowercase letters, numbers or underscores.';
  end if;
  if v_matric_number is null or v_matric_number !~ '^UJ/[0-9]{4}/EN/[0-9]{2,4}$' then
    raise exception 'Use UJ/YYYY/EN/NN through UJ/YYYY/EN/NNNN (for example UJ/2020/EN/46).';
  end if;

  begin
    v_level_id := (new.raw_user_meta_data ->> 'level_id')::smallint;
  exception when others then
    raise exception 'Please select a valid academic level.';
  end;
  if not exists (select 1 from public.academic_levels al where al.id = v_level_id and al.is_active = true) then
    raise exception 'The selected academic level is not available.';
  end if;

  insert into public.profiles
    (id, matric_number, full_name, username, level_id, email, phone, status)
  values
    (new.id, v_matric_number, v_full_name, v_username, v_level_id, lower(new.email), v_phone, 'pending_verification'::public.member_status);

  return new;
end;
$function$;

revoke all on function public.handle_new_student_signup() from public, anon, authenticated;
