-- Create a pending student profile atomically when a student signs up.
-- User metadata is used only as registration input, never for authorization.

alter table public.profiles add column if not exists username text;
update public.profiles set username = 'student_' || substr(replace(id::text, '-', ''), 1, 8) where username is null;
alter table public.profiles alter column username set not null;
create unique index if not exists profiles_username_lower_uidx on public.profiles (lower(username));
alter table public.profiles add constraint profiles_username_format_check check (username ~ '^[a-z0-9_]{3,20}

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
begin
  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  v_username := lower(nullif(trim(coalesce(new.raw_user_meta_data ->> 'username', '')), ''));
  v_matric_number := upper(nullif(trim(coalesce(new.raw_user_meta_data ->> 'matric_number', '')), ''));
  v_phone := nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '');

  if v_full_name is null or char_length(v_full_name) < 3 or char_length(v_full_name) > 120 then
    raise exception 'Please provide a valid full name.';
  end if;
  if v_username is null or v_username !~ '^[a-z0-9_]{3,20} or char_length(v_matric_number) < 4 or char_length(v_matric_number) > 40 then
    raise exception 'Please provide a valid matriculation number.';
  end if;
  begin
    v_level_id := (new.raw_user_meta_data ->> 'level_id')::smallint;
  exception when others then
    raise exception 'Please select a valid academic level.';
  end;
  if not exists (select 1 from public.academic_levels al where al.id = v_level_id and al.is_active = true) then
    raise exception 'The selected academic level is not available.';
  end if;

  insert into public.profiles (id, matric_number, full_name, username, level_id, email, phone, status)
  values (new.id, v_matric_number, v_full_name, v_username, v_level_id, lower(new.email), v_phone, 'pending_verification'::public.member_status);
  return new;
end;
$$;

revoke all on function public.handle_new_student_signup() from public, anon, authenticated;
drop trigger if exists on_auth_student_profile_created on auth.users;
create trigger on_auth_student_profile_created
  after insert on auth.users
  for each row
  when (new.raw_user_meta_data ? 'matric_number')
  execute function public.handle_new_student_signup();
);

create or replace function public.handle_new_student_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_matric_number text;
  v_level_id smallint;
  v_phone text;
begin
  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  v_matric_number := upper(nullif(trim(coalesce(new.raw_user_meta_data ->> 'matric_number', '')), ''));
  v_phone := nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '');

  if v_full_name is null or char_length(v_full_name) < 3 or char_length(v_full_name) > 120 then
    raise exception 'Please provide a valid full name.';
  end if;
  if v_matric_number is null or char_length(v_matric_number) < 4 or char_length(v_matric_number) > 40 then
    raise exception 'Please provide a valid matriculation number.';
  end if;
  begin
    v_level_id := (new.raw_user_meta_data ->> 'level_id')::smallint;
  exception when others then
    raise exception 'Please select a valid academic level.';
  end;
  if not exists (select 1 from public.academic_levels al where al.id = v_level_id and al.is_active = true) then
    raise exception 'The selected academic level is not available.';
  end if;

  insert into public.profiles (id, matric_number, full_name, level_id, email, phone, status)
  values (new.id, v_matric_number, v_full_name, v_level_id, lower(new.email), v_phone, 'pending_verification'::public.member_status);
  return new;
end;
$$;

revoke all on function public.handle_new_student_signup() from public, anon, authenticated;
drop trigger if exists on_auth_student_profile_created on auth.users;
create trigger on_auth_student_profile_created
  after insert on auth.users
  for each row
  when (new.raw_user_meta_data ? 'matric_number')
  execute function public.handle_new_student_signup();
 then
    raise exception 'Choose a username of 3 to 20 characters using lowercase letters, numbers or underscores.';
  end if;
  if v_matric_number is null or char_length(v_matric_number) < 4 or char_length(v_matric_number) > 40 then
    raise exception 'Please provide a valid matriculation number.';
  end if;
  begin
    v_level_id := (new.raw_user_meta_data ->> 'level_id')::smallint;
  exception when others then
    raise exception 'Please select a valid academic level.';
  end;
  if not exists (select 1 from public.academic_levels al where al.id = v_level_id and al.is_active = true) then
    raise exception 'The selected academic level is not available.';
  end if;

  insert into public.profiles (id, matric_number, full_name, level_id, email, phone, status)
  values (new.id, v_matric_number, v_full_name, v_level_id, lower(new.email), v_phone, 'pending_verification'::public.member_status);
  return new;
end;
$$;

revoke all on function public.handle_new_student_signup() from public, anon, authenticated;
drop trigger if exists on_auth_student_profile_created on auth.users;
create trigger on_auth_student_profile_created
  after insert on auth.users
  for each row
  when (new.raw_user_meta_data ? 'matric_number')
  execute function public.handle_new_student_signup();
);

create or replace function public.handle_new_student_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_matric_number text;
  v_level_id smallint;
  v_phone text;
begin
  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  v_matric_number := upper(nullif(trim(coalesce(new.raw_user_meta_data ->> 'matric_number', '')), ''));
  v_phone := nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '');

  if v_full_name is null or char_length(v_full_name) < 3 or char_length(v_full_name) > 120 then
    raise exception 'Please provide a valid full name.';
  end if;
  if v_matric_number is null or char_length(v_matric_number) < 4 or char_length(v_matric_number) > 40 then
    raise exception 'Please provide a valid matriculation number.';
  end if;
  begin
    v_level_id := (new.raw_user_meta_data ->> 'level_id')::smallint;
  exception when others then
    raise exception 'Please select a valid academic level.';
  end;
  if not exists (select 1 from public.academic_levels al where al.id = v_level_id and al.is_active = true) then
    raise exception 'The selected academic level is not available.';
  end if;

  insert into public.profiles (id, matric_number, full_name, level_id, email, phone, status)
  values (new.id, v_matric_number, v_full_name, v_level_id, lower(new.email), v_phone, 'pending_verification'::public.member_status);
  return new;
end;
$$;

revoke all on function public.handle_new_student_signup() from public, anon, authenticated;
drop trigger if exists on_auth_student_profile_created on auth.users;
create trigger on_auth_student_profile_created
  after insert on auth.users
  for each row
  when (new.raw_user_meta_data ? 'matric_number')
  execute function public.handle_new_student_signup();
