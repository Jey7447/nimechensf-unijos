-- Create a pending student profile atomically when a student signs up.
-- User metadata is used only as registration input, never for authorization.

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
