-- Add voluntary gender reporting for chapter membership analytics.
-- Existing profiles remain NULL and are reported as "Not provided"; no inference is made.

alter table public.profiles
  add column if not exists gender text;

alter table public.profiles
  drop constraint if exists profiles_gender_check;

alter table public.profiles
  add constraint profiles_gender_check
  check (gender is null or gender in ('male', 'female', 'prefer_not_to_say'));

create or replace function public.handle_new_student_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_username text;
  v_matric_number text;
  v_level_id smallint;
  v_phone text;
  v_gender text;
begin
  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  v_username := lower(nullif(trim(coalesce(new.raw_user_meta_data ->> 'username', '')), ''));
  v_matric_number := upper(nullif(trim(coalesce(new.raw_user_meta_data ->> 'matric_number', '')), ''));
  v_phone := nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '');
  v_gender := nullif(trim(coalesce(new.raw_user_meta_data ->> 'gender', '')), '');

  if v_full_name is null or char_length(v_full_name) < 3 or char_length(v_full_name) > 120 then
    raise exception 'Please provide a valid full name.';
  end if;

  if v_username is null or v_username !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'Choose a username of 3 to 20 characters using lowercase letters, numbers or underscores.';
  end if;

  if v_matric_number is null or v_matric_number !~ '^UJ/[0-9]{4}/EN/[0-9]{3,4}

  begin
    v_level_id := (new.raw_user_meta_data ->> 'level_id')::smallint;
  exception when others then
    raise exception 'Please select a valid academic level.';
  end;

  if not exists (
    select 1 from public.academic_levels al
    where al.id = v_level_id and al.is_active = true
  ) then
    raise exception 'The selected academic level is not available.';
  end if;

  if v_gender is null or v_gender not in ('male', 'female', 'prefer_not_to_say') then
    raise exception 'Please select a gender option.';
  end if;

  insert into public.profiles
    (id, matric_number, full_name, username, level_id, email, phone, gender, status)
  values
    (new.id, v_matric_number, v_full_name, v_username, v_level_id, lower(new.email), v_phone, v_gender, 'pending_verification'::public.member_status);

  return new;
end;
$$;

revoke all on function public.handle_new_student_signup() from public, anon, authenticated;
 then
    raise exception 'Use UJ/YYYY/EN/NNN or UJ/YYYY/EN/NNNN (for example UJ/2020/EN/046 or UJ/2020/EN/1046).';
  end if;

  begin
    v_level_id := (new.raw_user_meta_data ->> 'level_id')::smallint;
  exception when others then
    raise exception 'Please select a valid academic level.';
  end;

  if not exists (
    select 1 from public.academic_levels al
    where al.id = v_level_id and al.is_active = true
  ) then
    raise exception 'The selected academic level is not available.';
  end if;

  if v_gender is null or v_gender not in ('male', 'female', 'prefer_not_to_say') then
    raise exception 'Please select a gender option.';
  end if;

  insert into public.profiles
    (id, matric_number, full_name, username, level_id, email, phone, gender, status)
  values
    (new.id, v_matric_number, v_full_name, v_username, v_level_id, lower(new.email), v_phone, v_gender, 'pending_verification'::public.member_status);

  return new;
end;
$$;

revoke all on function public.handle_new_student_signup() from public, anon, authenticated;
