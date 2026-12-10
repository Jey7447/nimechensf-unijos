-- NIMechE-NSF executive role permissions.
-- Run after 20261210130000_add_executive_chapter_roles.sql.

-- Shared role predicates remain based on active chapter_admins records.
-- Preserve existing finance guards in the payment validation trigger while
-- allowing the two elected finance offices to satisfy the legacy finance role.
create or replace function app_private.has_role(required_roles public.chapter_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.chapter_admins ca
    where ca.user_id = (select auth.uid())
      and ca.is_active
      and (
        ca.role = any(required_roles)
        or (
          ca.role in ('financial_secretary'::public.chapter_role, 'treasurer'::public.chapter_role)
          and 'finance'::public.chapter_role = any(required_roles)
        )
      )
  );
$function$;
revoke all on function app_private.has_role(public.chapter_role[]) from public, anon;
grant execute on function app_private.has_role(public.chapter_role[]) to authenticated;

-- Student profiles remain owned by auth.uid(); executive status never bypasses
-- the student's own membership approval state.

-- Student directory: leadership, secretariat and finance can view records needed
-- for their duties. Vice President has read-only oversight.
drop policy if exists "Administrators can read all profiles" on public.profiles;
create policy "Chapter leadership and finance read all profiles"
on public.profiles for select to authenticated
using (app_private.has_role(array[
  'president'::public.chapter_role,
  'administrator'::public.chapter_role,
  'vice_president'::public.chapter_role,
  'general_secretary'::public.chapter_role,
  'assistant_secretary_general'::public.chapter_role,
  'financial_secretary'::public.chapter_role,
  'treasurer'::public.chapter_role,
  'finance'::public.chapter_role,
  'moderator'::public.chapter_role
]));

drop policy if exists "Editors can read all profiles" on public.profiles;
create policy "Content officers read student directory"
on public.profiles for select to authenticated
using (app_private.has_role(array[
  'editor'::public.chapter_role,
  'public_relations_officer'::public.chapter_role,
  'director_socials'::public.chapter_role
]));

drop policy if exists "President and administrators can update profiles" on public.profiles;
create policy "Authorized officers review student membership"
on public.profiles for update to authenticated
using (app_private.has_role(array[
  'president'::public.chapter_role,
  'administrator'::public.chapter_role,
  'general_secretary'::public.chapter_role,
  'assistant_secretary_general'::public.chapter_role
]))
with check (app_private.has_role(array[
  'president'::public.chapter_role,
  'administrator'::public.chapter_role,
  'general_secretary'::public.chapter_role,
  'assistant_secretary_general'::public.chapter_role
]));


-- Secretariat may change only membership decision fields on student profiles.
-- This prevents their broader SELECT access from becoming a profile-edit privilege.
create or replace function app_private.guard_secretariat_profile_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if app_private.has_role(array[
    'general_secretary'::public.chapter_role,
    'assistant_secretary_general'::public.chapter_role
  ]) and not app_private.has_role(array[
    'president'::public.chapter_role,
    'administrator'::public.chapter_role
  ]) then
    if (to_jsonb(new) - array['status','reviewed_at','reviewed_by','rejection_reason','updated_at'])
       is distinct from
       (to_jsonb(old) - array['status','reviewed_at','reviewed_by','rejection_reason','updated_at']) then
      raise exception 'Secretariat officers may only update student membership review fields';
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function app_private.guard_secretariat_profile_review() from public, anon, authenticated;
drop trigger if exists guard_secretariat_profile_review on public.profiles;
create trigger guard_secretariat_profile_review
before update on public.profiles
for each row execute function app_private.guard_secretariat_profile_review();

-- Announcements and articles: secretary team and communications officers.
drop policy if exists "Editors manage announcements" on public.announcements;
create policy "Authorized officers manage announcements"
on public.announcements for all to authenticated
using (app_private.has_role(array[
  'president'::public.chapter_role,'administrator'::public.chapter_role,
  'editor'::public.chapter_role,'general_secretary'::public.chapter_role,
  'assistant_secretary_general'::public.chapter_role,
  'public_relations_officer'::public.chapter_role,
  'director_socials'::public.chapter_role,
  'welfare_secretary'::public.chapter_role
]))
with check (app_private.has_role(array[
  'president'::public.chapter_role,'administrator'::public.chapter_role,
  'editor'::public.chapter_role,'general_secretary'::public.chapter_role,
  'assistant_secretary_general'::public.chapter_role,
  'public_relations_officer'::public.chapter_role,
  'director_socials'::public.chapter_role,
  'welfare_secretary'::public.chapter_role
]));

drop policy if exists "Editors manage articles" on public.articles;
create policy "Authorized officers manage articles"
on public.articles for all to authenticated
using (app_private.has_role(array[
  'president'::public.chapter_role,'administrator'::public.chapter_role,
  'editor'::public.chapter_role,'general_secretary'::public.chapter_role,
  'assistant_secretary_general'::public.chapter_role,
  'public_relations_officer'::public.chapter_role,
  'director_socials'::public.chapter_role
]))
with check (app_private.has_role(array[
  'president'::public.chapter_role,'administrator'::public.chapter_role,
  'editor'::public.chapter_role,'general_secretary'::public.chapter_role,
  'assistant_secretary_general'::public.chapter_role,
  'public_relations_officer'::public.chapter_role,
  'director_socials'::public.chapter_role
]));

-- Events: secretariat, socials and sports offices.
drop policy if exists "Editors manage events" on public.events;
create policy "Authorized officers manage events"
on public.events for all to authenticated
using (app_private.has_role(array[
  'president'::public.chapter_role,'administrator'::public.chapter_role,
  'editor'::public.chapter_role,'general_secretary'::public.chapter_role,
  'assistant_secretary_general'::public.chapter_role,
  'director_socials'::public.chapter_role,'director_sports'::public.chapter_role
]))
with check (app_private.has_role(array[
  'president'::public.chapter_role,'administrator'::public.chapter_role,
  'editor'::public.chapter_role,'general_secretary'::public.chapter_role,
  'assistant_secretary_general'::public.chapter_role,
  'director_socials'::public.chapter_role,'director_sports'::public.chapter_role
]));

-- Gallery/media library: communications and socials.
drop policy if exists "Editors manage gallery albums" on public.gallery_albums;
create policy "Authorized officers manage gallery albums"
on public.gallery_albums for all to authenticated
using (app_private.has_role(array[
  'president'::public.chapter_role,'administrator'::public.chapter_role,
  'editor'::public.chapter_role,'public_relations_officer'::public.chapter_role,
  'director_socials'::public.chapter_role
]))
with check (app_private.has_role(array[
  'president'::public.chapter_role,'administrator'::public.chapter_role,
  'editor'::public.chapter_role,'public_relations_officer'::public.chapter_role,
  'director_socials'::public.chapter_role
]));

drop policy if exists "Editors manage gallery photos" on public.gallery_photos;
create policy "Authorized officers manage gallery photos"
on public.gallery_photos for all to authenticated
using (app_private.has_role(array[
  'president'::public.chapter_role,'administrator'::public.chapter_role,
  'editor'::public.chapter_role,'public_relations_officer'::public.chapter_role,
  'director_socials'::public.chapter_role
]))
with check (app_private.has_role(array[
  'president'::public.chapter_role,'administrator'::public.chapter_role,
  'editor'::public.chapter_role,'public_relations_officer'::public.chapter_role,
  'director_socials'::public.chapter_role
]));

-- Student stories and community submissions: secretariat and PRO can moderate.
drop policy if exists "Moderators manage story review" on public.stories;
create policy "Authorized officers moderate stories"
on public.stories for all to authenticated
using (app_private.has_role(array[
  'president'::public.chapter_role,'administrator'::public.chapter_role,
  'moderator'::public.chapter_role,'editor'::public.chapter_role,
  'general_secretary'::public.chapter_role,
  'assistant_secretary_general'::public.chapter_role,
  'public_relations_officer'::public.chapter_role
]))
with check (app_private.has_role(array[
  'president'::public.chapter_role,'administrator'::public.chapter_role,
  'moderator'::public.chapter_role,'editor'::public.chapter_role,
  'general_secretary'::public.chapter_role,
  'assistant_secretary_general'::public.chapter_role,
  'public_relations_officer'::public.chapter_role
]));

-- Finance access: financial secretary and treasurer join the existing finance
-- role. The President retains dues configuration and bank-transfer verification.
drop policy if exists "Finance, president and administrators manage dues" on public.level_dues;
create policy "Finance officers and leadership manage dues"
on public.level_dues for all to authenticated
using (app_private.has_role(array[
  'administrator'::public.chapter_role,'president'::public.chapter_role,
  'finance'::public.chapter_role,'financial_secretary'::public.chapter_role,
  'treasurer'::public.chapter_role
]))
with check (app_private.has_role(array[
  'administrator'::public.chapter_role,'president'::public.chapter_role,
  'finance'::public.chapter_role,'financial_secretary'::public.chapter_role,
  'treasurer'::public.chapter_role
]));

drop policy if exists "Finance manages payment settings" on public.payment_settings;
create policy "Finance officers and leadership manage payment settings"
on public.payment_settings for all to authenticated
using (app_private.has_role(array[
  'administrator'::public.chapter_role,'president'::public.chapter_role,
  'finance'::public.chapter_role,'financial_secretary'::public.chapter_role,
  'treasurer'::public.chapter_role
]))
with check (app_private.has_role(array[
  'administrator'::public.chapter_role,'president'::public.chapter_role,
  'finance'::public.chapter_role,'financial_secretary'::public.chapter_role,
  'treasurer'::public.chapter_role
]));

drop policy if exists "Finance reads all payments" on public.payments;
create policy "Finance officers and leadership read all payments"
on public.payments for select to authenticated
using (app_private.has_role(array[
  'administrator'::public.chapter_role,'president'::public.chapter_role,
  'finance'::public.chapter_role,'financial_secretary'::public.chapter_role,
  'treasurer'::public.chapter_role
]));

drop policy if exists "Finance reads all payment evidence" on public.payment_evidence;
create policy "Finance officers and leadership read all payment evidence"
on public.payment_evidence for select to authenticated
using (app_private.has_role(array[
  'administrator'::public.chapter_role,'president'::public.chapter_role,
  'finance'::public.chapter_role,'financial_secretary'::public.chapter_role,
  'treasurer'::public.chapter_role
]));

drop policy if exists "Finance reads payment audit" on public.payment_audit_logs;
create policy "Finance officers and leadership read payment audit"
on public.payment_audit_logs for select to authenticated
using (app_private.has_role(array[
  'administrator'::public.chapter_role,'president'::public.chapter_role,
  'finance'::public.chapter_role,'financial_secretary'::public.chapter_role,
  'treasurer'::public.chapter_role
]));

drop policy if exists "Finance records cash payments" on public.payments;
create policy "Finance officers record cash payments"
on public.payments for insert to authenticated
with check (
  payment_method in ('cash','offline')
  and provider = 'manual'
  and status = 'success'
  and recorded_by = (select auth.uid())
  and verified_by = (select auth.uid())
  and app_private.has_role(array[
    'administrator'::public.chapter_role,'finance'::public.chapter_role,
    'financial_secretary'::public.chapter_role,'treasurer'::public.chapter_role
  ])
);

drop policy if exists "Finance verifies or rejects payments" on public.payments;
create policy "Finance officers and leadership verify transfers"
on public.payments for update to authenticated
using (app_private.has_role(array[
  'administrator'::public.chapter_role,'president'::public.chapter_role,
  'finance'::public.chapter_role,'financial_secretary'::public.chapter_role,
  'treasurer'::public.chapter_role
]))
with check (
  app_private.has_role(array[
    'administrator'::public.chapter_role,'president'::public.chapter_role,
    'finance'::public.chapter_role,'financial_secretary'::public.chapter_role,
    'treasurer'::public.chapter_role
  ])
  and verified_by = (select auth.uid())
);

-- Keep the cash desk closed to the President; only finance officers and admin.
drop policy if exists "Finance officers upload chapter media" on storage.objects;
drop policy if exists "Chapter admins can upload chapter media" on storage.objects;
create policy "Assigned officers upload chapter media"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'chapter-media'
  and app_private.has_role(array[
    'president'::public.chapter_role,'administrator'::public.chapter_role,
    'editor'::public.chapter_role,'public_relations_officer'::public.chapter_role,
    'director_socials'::public.chapter_role
  ])
);

drop policy if exists "Admins publish gallery photos" on storage.objects;
create policy "Assigned officers publish chapter assets"
on storage.objects for insert to authenticated
with check (
  bucket_id = any(array['gallery','article-covers','event-media'])
  and app_private.has_role(array[
    'president'::public.chapter_role,'administrator'::public.chapter_role,
    'editor'::public.chapter_role,'general_secretary'::public.chapter_role,
    'assistant_secretary_general'::public.chapter_role,
    'public_relations_officer'::public.chapter_role,
    'director_socials'::public.chapter_role,'director_sports'::public.chapter_role
  ])
);

drop policy if exists "Admins manage published media" on storage.objects;
create policy "Assigned officers manage published media"
on storage.objects for delete to authenticated
using (
  bucket_id = any(array['gallery','article-covers','event-media'])
  and app_private.has_role(array[
    'president'::public.chapter_role,'administrator'::public.chapter_role,
    'editor'::public.chapter_role,'general_secretary'::public.chapter_role,
    'assistant_secretary_general'::public.chapter_role,
    'public_relations_officer'::public.chapter_role,
    'director_socials'::public.chapter_role,'director_sports'::public.chapter_role
  ])
);

-- Payment evidence storage is readable by finance team and President; no change
-- to student ownership or upload restrictions is made here.
drop policy if exists "Students read own dues evidence" on storage.objects;
create policy "Students and finance officers read dues evidence"
on storage.objects for select to authenticated
using (
  bucket_id = 'dues-payment-evidence'
  and (
    app_private.has_role(array[
      'administrator'::public.chapter_role,'president'::public.chapter_role,
      'finance'::public.chapter_role,'financial_secretary'::public.chapter_role,
      'treasurer'::public.chapter_role
    ])
    or exists (
      select 1 from public.payment_evidence e
      join public.payments p on p.id=e.payment_id
      where e.storage_path=objects.name and p.profile_id=(select auth.uid())
    )
  )
);

-- Keep the existing membership-review validation in sync with the expanded
-- RLS policy. Without this replacement, the older trigger would still reject
-- status changes made by the General Secretary and Assistant Secretary General.
create or replace function public.enforce_student_membership_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := (select auth.uid());
  v_can_review boolean;
begin
  if v_actor is null then
    return new;
  end if;

  v_can_review := app_private.has_role(array[
    'president'::public.chapter_role,
    'administrator'::public.chapter_role,
    'general_secretary'::public.chapter_role,
    'assistant_secretary_general'::public.chapter_role
  ]);

  if new.status is distinct from old.status then
    if not v_can_review then
      raise exception 'Only authorised chapter membership officers can change student membership status.'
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
$function$;
