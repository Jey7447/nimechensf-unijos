alter type public.member_status add value if not exists 'rejected';
alter table public.profiles
 add column if not exists email_verified_at timestamptz,
 add column if not exists reviewed_at timestamptz,
 add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
 add column if not exists rejection_reason text;
update public.profiles p set email_verified_at=u.email_confirmed_at
from auth.users u where u.id=p.id and u.email_confirmed_at is not null and p.email_verified_at is null;
create or replace function public.sync_student_email_verification()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if old.email_confirmed_at is null and new.email_confirmed_at is not null then
  update public.profiles set email_verified_at=new.email_confirmed_at, updated_at=now() where id=new.id;
 end if;
 return new;
end;
$$;
revoke all on function public.sync_student_email_verification() from public,anon,authenticated;
drop trigger if exists on_auth_student_email_verified on auth.users;
create trigger on_auth_student_email_verified after update of email_confirmed_at on auth.users
for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function public.sync_student_email_verification();