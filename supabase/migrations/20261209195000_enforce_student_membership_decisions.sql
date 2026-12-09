-- Enforce student membership decisions at the database boundary.
-- The browser UI is not an authorization boundary: direct Data API updates
-- must obey the same verification, role, and audit requirements.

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
  -- Service-role maintenance tasks may update records without an end-user JWT.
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
  else
    -- Do not allow clients to forge or rewrite the decision audit trail.
    new.reviewed_at := old.reviewed_at;
    new.reviewed_by := old.reviewed_by;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_student_membership_review() from public, anon, authenticated;

drop trigger if exists enforce_student_membership_review on public.profiles;
create trigger enforce_student_membership_review
before update on public.profiles
for each row
execute function public.enforce_student_membership_review();
