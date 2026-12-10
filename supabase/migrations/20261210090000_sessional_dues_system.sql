-- NIMechE-NSF University of Jos: sessional dues and manual payment workflow
-- Prepared for review. Do not apply to production until the migration and policies are approved.

begin;

-- Existing payments were Paystack-only. This migration makes room for manually
-- verified bank transfers and finance-recorded cash while preserving old rows.
alter table public.payments
  drop constraint if exists payments_provider_check;

alter table public.payments
  add column if not exists payment_method text,
  add column if not exists submitted_reference text,
  add column if not exists recorded_by uuid references auth.users(id),
  add column if not exists verified_by uuid references auth.users(id),
  add column if not exists rejection_reason text,
  add column if not exists notes text;

alter table public.payments
  alter column provider set default 'paystack',
  alter column provider_reference set default
    ('DUES-' || upper(replace(gen_random_uuid()::text, '-', '')));

alter table public.payments
  add constraint payments_provider_check
  check (provider in ('paystack', 'manual'));

alter table public.payments
  add constraint payments_method_check
  check (payment_method is null or payment_method in ('bank_transfer', 'cash', 'offline'));

alter table public.payments
  add constraint payments_rejection_reason_check
  check (status <> 'rejected' or nullif(btrim(rejection_reason), '') is not null);

-- Existing Paystack rows may have no payment_method. New manual rows must specify it.
create index if not exists payments_profile_dues_status_idx
  on public.payments(profile_id, dues_id, status);

create unique index if not exists payments_one_success_per_dues_idx
  on public.payments(profile_id, dues_id)
  where status = 'success';

create unique index if not exists payments_one_open_claim_per_dues_idx
  on public.payments(profile_id, dues_id)
  where status in ('initialized', 'pending');

create index if not exists level_dues_session_level_idx
  on public.level_dues(academic_session, level_id);

-- One configuration record per session. Bank details intentionally start empty.
create table if not exists public.payment_settings (
  id uuid primary key default gen_random_uuid(),
  academic_session text not null unique,
  bank_name text,
  account_name text,
  account_number text,
  transfer_instructions text,
  is_active boolean not null default false,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payment_settings_session_format check (academic_session ~ '^[0-9]{4}/[0-9]{4}$'),
  constraint payment_settings_bank_details_complete check (
    (bank_name is null and account_name is null and account_number is null)
    or
    (nullif(btrim(bank_name), '') is not null
      and nullif(btrim(account_name), '') is not null
      and nullif(btrim(account_number), '') is not null)
  )
);

create unique index if not exists payment_settings_one_active_session_idx
  on public.payment_settings(is_active) where is_active = true;

insert into public.payment_settings (academic_session, is_active)
values ('2026/2027', true)
on conflict (academic_session) do nothing;
 
-- Approved 2026/2027 sessional dues: 100 Level = ₦5,000;
-- 200-500 Level = ₦3,500. Amounts are stored in kobo.
insert into public.level_dues (level_id, academic_session, amount_minor, currency, is_active)
select id, '2026/2027',
       case when id = 1 then 500000 else 350000 end,
       'NGN', true
from public.academic_levels
where id between 1 and 5
on conflict (level_id, academic_session) do update
set amount_minor = excluded.amount_minor,
    currency = excluded.currency,
    is_active = true;


-- Evidence metadata points to files in a private Storage bucket.
create table if not exists public.payment_evidence (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete restrict,
  storage_path text not null unique,
  original_filename text,
  mime_type text not null,
  file_size_bytes bigint not null,
  uploaded_by uuid not null references auth.users(id),
  uploaded_at timestamptz not null default now(),
  constraint payment_evidence_path_format_check check (
    storage_path ~ '^[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}/[^/]+$'
  ),
  constraint payment_evidence_file_size_check check (file_size_bytes > 0 and file_size_bytes <= 5242880),
  constraint payment_evidence_mime_check check (mime_type in ('image/jpeg', 'image/png', 'application/pdf'))
);

create index if not exists payment_evidence_payment_id_idx
  on public.payment_evidence(payment_id);

-- Append-only audit trail for payment lifecycle events.
create table if not exists public.payment_audit_logs (
  id bigint generated always as identity primary key,
  payment_id uuid not null references public.payments(id) on delete restrict,
  action text not null,
  previous_status text,
  new_status text,
  actor_id uuid references auth.users(id),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists payment_audit_logs_payment_created_idx
  on public.payment_audit_logs(payment_id, created_at desc);

-- Validate a manual payment once on insertion. After creation, financial identity
-- fields are immutable; only the controlled verification transition is allowed.
create or replace function app_private.validate_manual_dues_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dues public.level_dues%rowtype;
  v_profile public.profiles%rowtype;
  v_active_session text;
  v_actor uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    if new.payment_method is null then
      return new; -- Preserve legacy Paystack rows.
    end if;

    select * into v_dues from public.level_dues where id = new.dues_id;
    if not found or v_dues.is_active is not true then
      raise exception 'Active dues configuration not found';
    end if;

    select * into v_profile from public.profiles where id = new.profile_id;
    if not found or v_profile.status <> 'active' then
      raise exception 'Only active students can make dues payments';
    end if;

    if v_profile.level_id <> v_dues.level_id then
      raise exception 'Dues configuration does not match the student academic level';
    end if;

    select academic_session into v_active_session
    from public.payment_settings where is_active = true;
    if v_active_session is null or v_dues.academic_session <> v_active_session then
      raise exception 'Payment must use the currently active academic session';
    end if;

    if new.amount_minor <> v_dues.amount_minor or new.currency <> v_dues.currency then
      raise exception 'Payment must equal the full configured dues amount';
    end if;

    if new.provider <> 'manual' then
      raise exception 'Manual payment methods must use the manual provider';
    end if;

    if new.payment_method in ('cash', 'offline') then
      if new.status <> 'success'
        or v_actor is null
        or not app_private.has_role(array['finance'::public.chapter_role])
        or new.recorded_by is distinct from v_actor
        or new.verified_by is distinct from v_actor then
        raise exception 'Only finance officers can record offline payments already received';
      end if;
      new.verified_at := coalesce(new.verified_at, now());
      new.paid_at := coalesce(new.paid_at, now());
    elsif new.payment_method = 'bank_transfer' then
      if nullif(btrim(new.submitted_reference), '') is null
        or new.status <> 'pending'
        or new.recorded_by is not null
        or new.verified_by is not null
        or new.verified_at is not null
        or new.paid_at is not null then
        raise exception 'Bank-transfer claims must begin pending and unverified';
      end if;
    else
      raise exception 'Unsupported manual payment method';
    end if;

    return new;
  end if;

  -- Keep all identity and amount fields fixed after the original submission.
  if row(new.profile_id, new.dues_id, new.amount_minor, new.currency,
         new.payment_method, new.provider, new.provider_reference,
         new.provider_transaction_id, new.submitted_reference,
         new.recorded_by, new.created_at)
     is distinct from
     row(old.profile_id, old.dues_id, old.amount_minor, old.currency,
         old.payment_method, old.provider, old.provider_reference,
         old.provider_transaction_id, old.submitted_reference,
         old.recorded_by, old.created_at) then
    raise exception 'Payment identity and amount fields cannot be changed';
  end if;

  if old.payment_method is null then
    raise exception 'Legacy gateway payments cannot be modified through manual verification';
  end if;

  if old.payment_method = 'cash' then
    raise exception 'Recorded cash payments are immutable';
  end if;

  if new.verified_by is distinct from v_actor then
    raise exception 'Verifier must match the authenticated finance user';
  end if;

  if new.verified_at is distinct from old.verified_at
     and new.verified_at is not null then
    raise exception 'Verification timestamp is assigned by the database';
  end if;
  if new.paid_at is distinct from old.paid_at
     and new.paid_at is not null then
    raise exception 'Payment timestamp is assigned by the database';
  end if;

  if old.status <> 'pending'
     or new.status not in ('success', 'rejected', 'cancelled')
     or new.status = old.status then
    raise exception 'Invalid payment status transition';
  end if;

  if v_actor is null
     or not app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
     or new.verified_by is distinct from v_actor then
    raise exception 'Only finance or the president can verify a bank transfer';
  end if;

  if new.status = 'rejected' and nullif(btrim(new.rejection_reason), '') is null then
    raise exception 'A rejection reason is required';
  end if;

  if new.status = 'success' then
    new.paid_at := coalesce(new.paid_at, now());
  else
    new.paid_at := null;
  end if;
  new.verified_at := now();

  return new;
end;
$$;

revoke all on function app_private.validate_manual_dues_payment() from public, anon, authenticated;

drop trigger if exists validate_manual_dues_payment on public.payments;
create trigger validate_manual_dues_payment
before insert or update on public.payments
for each row execute function app_private.validate_manual_dues_payment();

-- Log every manual payment creation and every status transition.
create or replace function app_private.audit_dues_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid;
  v_action text;
begin
  v_actor := coalesce(auth.uid(), new.verified_by, new.recorded_by);
  if tg_op = 'INSERT' then
    v_action := case when new.payment_method = 'cash' then 'cash_recorded' when new.payment_method = 'offline' then 'offline_payment_recorded' else 'payment_submitted' end;
    insert into public.payment_audit_logs(payment_id, action, new_status, actor_id, details)
    values (new.id, v_action, new.status, v_actor,
      jsonb_build_object('method', new.payment_method, 'amount_minor', new.amount_minor, 'currency', new.currency));
  elsif old.status is distinct from new.status then
    insert into public.payment_audit_logs(payment_id, action, previous_status, new_status, actor_id, details)
    values (new.id, 'status_changed', old.status::text, new.status::text, v_actor,
      jsonb_build_object('method', new.payment_method, 'rejection_reason', new.rejection_reason));
  end if;
  return new;
end;
$$;

drop trigger if exists audit_dues_payment on public.payments;
create trigger audit_dues_payment
after insert or update on public.payments
for each row execute function app_private.audit_dues_payment();

-- Restrict direct table access. RLS is the row-level boundary; grants are the
-- table-level boundary and deliberately avoid anon access to financial records.
alter table public.payment_settings enable row level security;
alter table public.payment_evidence enable row level security;
alter table public.payment_audit_logs enable row level security;

drop policy if exists "Students read active payment settings" on public.payment_settings;
create policy "Students read active payment settings"
on public.payment_settings for select to authenticated
using (is_active = true);

drop policy if exists "Finance manages payment settings" on public.payment_settings;
create policy "Finance manages payment settings"
on public.payment_settings for all to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]))
with check (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Students read own payment evidence" on public.payment_evidence;
create policy "Students read own payment evidence"
on public.payment_evidence for select to authenticated
using (
  uploaded_by = (select auth.uid())
  and exists (
    select 1 from public.payments p
    where p.id = payment_id and p.profile_id = (select auth.uid())
  )
);

drop policy if exists "Students upload own payment evidence" on public.payment_evidence;
create policy "Students upload own payment evidence"
on public.payment_evidence for insert to authenticated
with check (
  uploaded_by = (select auth.uid())
  and storage_path like (select auth.uid())::text || '/' || payment_id::text || '/%'
  and exists (
    select 1 from public.payments p
    where p.id = payment_id
      and p.profile_id = (select auth.uid())
      and p.payment_method = 'bank_transfer'
      and p.status = 'pending'
  )
  and not exists (
    select 1 from public.payment_evidence e where e.payment_id = payment_id
  )
);

drop policy if exists "Finance reads all payment evidence" on public.payment_evidence;
create policy "Finance reads all payment evidence"
on public.payment_evidence for select to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Finance reads payment audit" on public.payment_audit_logs;
create policy "Finance reads payment audit"
on public.payment_audit_logs for select to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Students read own payment audit" on public.payment_audit_logs;
create policy "Students read own payment audit"
on public.payment_audit_logs for select to authenticated
using (exists (
  select 1 from public.payments p
  where p.id = payment_id and p.profile_id = (select auth.uid())
));


-- Private bucket for bank-transfer evidence. Public URLs are deliberately disabled.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dues-payment-evidence', 'dues-payment-evidence', false, 5242880,
  array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'application/pdf'];

drop policy if exists "Students upload own dues evidence" on storage.objects;
create policy "Students upload own dues evidence"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'dues-payment-evidence'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and array_length(storage.foldername(name), 1) = 2
  and exists (
    select 1 from public.payments p
    where p.id::text = (storage.foldername(name))[2]
      and p.profile_id = (select auth.uid())
      and p.payment_method = 'bank_transfer'
      and p.status = 'pending'
      and not exists (select 1 from public.payment_evidence e where e.payment_id = p.id)
  )
);

drop policy if exists "Students read own dues evidence" on storage.objects;
create policy "Students read own dues evidence"
on storage.objects for select to authenticated
using (
  bucket_id = 'dues-payment-evidence'
  and (
    app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
    or exists (
      select 1 from public.payment_evidence e
      join public.payments p on p.id = e.payment_id
      where e.storage_path = name
        and p.profile_id = (select auth.uid())
    )
  )
);

-- Evidence objects are retained with their immutable metadata for audit purposes.
drop policy if exists "Finance deletes dues evidence" on storage.objects;

-- No client may edit or delete audit history.
revoke insert, update, delete, truncate, references, trigger on public.payment_audit_logs from anon, authenticated;
grant select on public.payment_audit_logs to authenticated;

-- Replace broad existing payment policies with explicit policies.
drop policy if exists "Students read own payments" on public.payments;
drop policy if exists "Finance and president read all payments" on public.payments;

create policy "Students read own payments"
on public.payments for select to authenticated
using (profile_id = (select auth.uid()));

create policy "Finance reads all payments"
on public.payments for select to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Students submit own bank transfer claims" on public.payments;
create policy "Students submit own bank transfer claims"
on public.payments for insert to authenticated
with check (
  profile_id = (select auth.uid())
  and payment_method = 'bank_transfer'
  and provider = 'manual'
  and status = 'pending'
  and recorded_by is null
  and verified_by is null
);

drop policy if exists "Finance records cash payments" on public.payments;
create policy "Finance records cash payments"
on public.payments for insert to authenticated
with check (
  payment_method in ('cash', 'offline')
  and provider = 'manual'
  and status = 'success'
  and recorded_by = (select auth.uid())
  and verified_by = (select auth.uid())
  and app_private.has_role(array['finance'::public.chapter_role])
);

drop policy if exists "Finance verifies or rejects payments" on public.payments;
create policy "Finance verifies or rejects payments"
on public.payments for update to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]))
with check (
  app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
  and verified_by = (select auth.uid())
);

-- Restrict anonymous access to financial configuration and payment records.
revoke all on public.payment_settings, public.payment_evidence, public.payment_audit_logs from anon;
revoke insert, update, delete on public.payment_settings, public.payment_evidence from anon;
grant select, insert, update, delete on public.payment_settings to authenticated;
grant select, insert on public.payment_evidence to authenticated;
grant select on public.payment_audit_logs to authenticated;
grant usage, select on sequence public.payment_audit_logs_id_seq to authenticated;

commit;

  ),
  constraint payment_evidence_file_size_check check (file_size_bytes > 0 and file_size_bytes <= 5242880),
  constraint payment_evidence_mime_check check (mime_type in ('image/jpeg', 'image/png', 'application/pdf'))
);

create index if not exists payment_evidence_payment_id_idx
  on public.payment_evidence(payment_id);

-- Append-only audit trail for payment lifecycle events.
create table if not exists public.payment_audit_logs (
  id bigint generated always as identity primary key,
  payment_id uuid not null references public.payments(id) on delete restrict,
  action text not null,
  previous_status text,
  new_status text,
  actor_id uuid references auth.users(id),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists payment_audit_logs_payment_created_idx
  on public.payment_audit_logs(payment_id, created_at desc);

-- Validate a manual payment once on insertion. After creation, financial identity
-- fields are immutable; only the controlled verification transition is allowed.
create or replace function app_private.validate_manual_dues_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dues public.level_dues%rowtype;
  v_profile public.profiles%rowtype;
  v_actor uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    if new.payment_method is null then
      return new; -- Preserve legacy Paystack rows.
    end if;

    select * into v_dues from public.level_dues where id = new.dues_id;
    if not found or v_dues.is_active is not true then
      raise exception 'Active dues configuration not found';
    end if;

    select * into v_profile from public.profiles where id = new.profile_id;
    if not found or v_profile.status <> 'active' then
      raise exception 'Only active students can make dues payments';
    end if;

    if v_profile.level_id <> v_dues.level_id then
      raise exception 'Dues configuration does not match the student academic level';
    end if;

    if new.amount_minor <> v_dues.amount_minor or new.currency <> v_dues.currency then
      raise exception 'Payment must equal the full configured dues amount';
    end if;

    if new.provider <> 'manual' then
      raise exception 'Manual payment methods must use the manual provider';
    end if;

    if new.payment_method = 'cash' then
      if new.status <> 'success'
        or v_actor is null
        or not app_private.has_role(array['finance'::public.chapter_role])
        or new.recorded_by is distinct from v_actor
        or new.verified_by is distinct from v_actor then
        raise exception 'Only finance officers can record cash already received';
      end if;
      new.verified_at := coalesce(new.verified_at, now());
      new.paid_at := coalesce(new.paid_at, now());
    elsif new.payment_method = 'bank_transfer' then
      if new.status <> 'pending'
        or new.recorded_by is not null
        or new.verified_by is not null
        or new.verified_at is not null
        or new.paid_at is not null then
        raise exception 'Bank-transfer claims must begin pending and unverified';
      end if;
    else
      raise exception 'Unsupported manual payment method';
    end if;

    return new;
  end if;

  -- Keep all identity and amount fields fixed after the original submission.
  if row(new.profile_id, new.dues_id, new.amount_minor, new.currency,
         new.payment_method, new.provider, new.provider_reference,
         new.provider_transaction_id, new.submitted_reference,
         new.recorded_by, new.created_at)
     is distinct from
     row(old.profile_id, old.dues_id, old.amount_minor, old.currency,
         old.payment_method, old.provider, old.provider_reference,
         old.provider_transaction_id, old.submitted_reference,
         old.recorded_by, old.created_at) then
    raise exception 'Payment identity and amount fields cannot be changed';
  end if;

  if old.payment_method is null then
    raise exception 'Legacy gateway payments cannot be modified through manual verification';
  end if;

  if old.payment_method = 'cash' then
    raise exception 'Recorded cash payments are immutable';
  end if;

  if old.status <> 'pending'
     or new.status not in ('success', 'rejected', 'cancelled')
     or new.status = old.status then
    raise exception 'Invalid payment status transition';
  end if;

  if v_actor is null
     or not app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
     or new.verified_by is distinct from v_actor then
    raise exception 'Only finance or the president can verify a bank transfer';
  end if;

  if new.status = 'rejected' and nullif(btrim(new.rejection_reason), '') is null then
    raise exception 'A rejection reason is required';
  end if;

  if new.status = 'success' then
    new.paid_at := coalesce(new.paid_at, now());
  else
    new.paid_at := null;
  end if;
  new.verified_at := now();

  return new;
end;
$$;

drop trigger if exists validate_manual_dues_payment on public.payments;
create trigger validate_manual_dues_payment
before insert or update on public.payments
for each row execute function app_private.validate_manual_dues_payment();

-- Log every manual payment creation and every status transition.
create or replace function app_private.audit_dues_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid;
  v_action text;
begin
  v_actor := coalesce(auth.uid(), new.verified_by, new.recorded_by);
  if tg_op = 'INSERT' then
    v_action := case when new.payment_method = 'cash' then 'cash_recorded' else 'payment_submitted' end;
    insert into public.payment_audit_logs(payment_id, action, new_status, actor_id, details)
    values (new.id, v_action, new.status, v_actor,
      jsonb_build_object('method', new.payment_method, 'amount_minor', new.amount_minor, 'currency', new.currency));
  elsif old.status is distinct from new.status then
    insert into public.payment_audit_logs(payment_id, action, previous_status, new_status, actor_id, details)
    values (new.id, 'status_changed', old.status::text, new.status::text, v_actor,
      jsonb_build_object('method', new.payment_method, 'rejection_reason', new.rejection_reason));
  end if;
  return new;
end;
$$;

drop trigger if exists audit_dues_payment on public.payments;
create trigger audit_dues_payment
after insert or update on public.payments
for each row execute function app_private.audit_dues_payment();

-- Restrict direct table access. RLS is the row-level boundary; grants are the
-- table-level boundary and deliberately avoid anon access to financial records.
alter table public.payment_settings enable row level security;
alter table public.payment_evidence enable row level security;
alter table public.payment_audit_logs enable row level security;

drop policy if exists "Students read active payment settings" on public.payment_settings;
create policy "Students read active payment settings"
on public.payment_settings for select to authenticated
using (is_active = true);

drop policy if exists "Finance manages payment settings" on public.payment_settings;
create policy "Finance manages payment settings"
on public.payment_settings for all to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]))
with check (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Students read own payment evidence" on public.payment_evidence;
create policy "Students read own payment evidence"
on public.payment_evidence for select to authenticated
using (exists (
  select 1 from public.payments p
  where p.id = payment_id and p.profile_id = (select auth.uid())
));

drop policy if exists "Students upload own payment evidence" on public.payment_evidence;
create policy "Students upload own payment evidence"
on public.payment_evidence for insert to authenticated
with check (
  uploaded_by = (select auth.uid())
  and exists (
    select 1 from public.payments p
    where p.id = payment_id
      and p.profile_id = (select auth.uid())
      and p.payment_method = 'bank_transfer'
      and p.status = 'pending'
  )
);

drop policy if exists "Finance reads all payment evidence" on public.payment_evidence;
create policy "Finance reads all payment evidence"
on public.payment_evidence for select to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Finance reads payment audit" on public.payment_audit_logs;
create policy "Finance reads payment audit"
on public.payment_audit_logs for select to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Students read own payment audit" on public.payment_audit_logs;
create policy "Students read own payment audit"
on public.payment_audit_logs for select to authenticated
using (exists (
  select 1 from public.payments p
  where p.id = payment_id and p.profile_id = (select auth.uid())
));


-- Private bucket for bank-transfer evidence. Public URLs are deliberately disabled.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dues-payment-evidence', 'dues-payment-evidence', false, 5242880,
  array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'application/pdf'];

drop policy if exists "Students upload own dues evidence" on storage.objects;
create policy "Students upload own dues evidence"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'dues-payment-evidence'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Students read own dues evidence" on storage.objects;
create policy "Students read own dues evidence"
on storage.objects for select to authenticated
using (
  bucket_id = 'dues-payment-evidence'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
  )
);

drop policy if exists "Finance deletes dues evidence" on storage.objects;
create policy "Finance deletes dues evidence"
on storage.objects for delete to authenticated
using (
  bucket_id = 'dues-payment-evidence'
  and app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
);

-- No client may edit or delete audit history.
revoke insert, update, delete, truncate, references, trigger on public.payment_audit_logs from anon, authenticated;
grant select on public.payment_audit_logs to authenticated;

-- Replace broad existing payment policies with explicit policies.
drop policy if exists "Students read own payments" on public.payments;
drop policy if exists "Finance and president read all payments" on public.payments;

create policy "Students read own payments"
on public.payments for select to authenticated
using (profile_id = (select auth.uid()));

create policy "Finance reads all payments"
on public.payments for select to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Students submit own bank transfer claims" on public.payments;
create policy "Students submit own bank transfer claims"
on public.payments for insert to authenticated
with check (
  profile_id = (select auth.uid())
  and payment_method = 'bank_transfer'
  and provider = 'manual'
  and status = 'pending'
  and recorded_by is null
  and verified_by is null
);

drop policy if exists "Finance records cash payments" on public.payments;
create policy "Finance records cash payments"
on public.payments for insert to authenticated
with check (
  payment_method = 'cash'
  and provider = 'manual'
  and status = 'success'
  and recorded_by = (select auth.uid())
  and verified_by = (select auth.uid())
  and app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
);

drop policy if exists "Finance verifies or rejects payments" on public.payments;
create policy "Finance verifies or rejects payments"
on public.payments for update to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]))
with check (
  app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
  and verified_by = (select auth.uid())
);

-- Restrict anonymous access to financial configuration and payment records.
revoke all on public.payment_settings, public.payment_evidence, public.payment_audit_logs from anon;
revoke insert, update, delete on public.payment_settings, public.payment_evidence from anon;
grant select on public.payment_settings to authenticated;
grant select, insert on public.payment_evidence to authenticated;
grant select on public.payment_audit_logs to authenticated;
grant usage, select on sequence public.payment_audit_logs_id_seq to authenticated;

commit;

  ),
  constraint payment_evidence_file_size_check check (file_size_bytes > 0 and file_size_bytes <= 5242880),
  constraint payment_evidence_mime_check check (mime_type in ('image/jpeg', 'image/png', 'application/pdf'))
);

create index if not exists payment_evidence_payment_id_idx
  on public.payment_evidence(payment_id);

-- Append-only audit trail for payment lifecycle events.
create table if not exists public.payment_audit_logs (
  id bigint generated always as identity primary key,
  payment_id uuid not null references public.payments(id) on delete restrict,
  action text not null,
  previous_status text,
  new_status text,
  actor_id uuid references auth.users(id),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists payment_audit_logs_payment_created_idx
  on public.payment_audit_logs(payment_id, created_at desc);

-- Validate a manual payment once on insertion. After creation, financial identity
-- fields are immutable; only the controlled verification transition is allowed.
create or replace function app_private.validate_manual_dues_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dues public.level_dues%rowtype;
  v_profile public.profiles%rowtype;
  v_active_session text;
  v_actor uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    if new.payment_method is null then
      return new; -- Preserve legacy Paystack rows.
    end if;

    select * into v_dues from public.level_dues where id = new.dues_id;
    if not found or v_dues.is_active is not true then
      raise exception 'Active dues configuration not found';
    end if;

    select * into v_profile from public.profiles where id = new.profile_id;
    if not found or v_profile.status <> 'active' then
      raise exception 'Only active students can make dues payments';
    end if;

    if v_profile.level_id <> v_dues.level_id then
      raise exception 'Dues configuration does not match the student academic level';
    end if;

    select academic_session into v_active_session
    from public.payment_settings where is_active = true;
    if v_active_session is null or v_dues.academic_session <> v_active_session then
      raise exception 'Payment must use the currently active academic session';
    end if;

    if new.amount_minor <> v_dues.amount_minor or new.currency <> v_dues.currency then
      raise exception 'Payment must equal the full configured dues amount';
    end if;

    if new.provider <> 'manual' then
      raise exception 'Manual payment methods must use the manual provider';
    end if;

    if new.payment_method = 'cash' then
      if new.status <> 'success'
        or v_actor is null
        or not app_private.has_role(array['finance'::public.chapter_role])
        or new.recorded_by is distinct from v_actor
        or new.verified_by is distinct from v_actor then
        raise exception 'Only finance officers can record cash already received';
      end if;
      new.verified_at := coalesce(new.verified_at, now());
      new.paid_at := coalesce(new.paid_at, now());
    elsif new.payment_method = 'bank_transfer' then
      if nullif(btrim(new.submitted_reference), '') is null
        or new.status <> 'pending'
        or new.recorded_by is not null
        or new.verified_by is not null
        or new.verified_at is not null
        or new.paid_at is not null then
        raise exception 'Bank-transfer claims must begin pending and unverified';
      end if;
    else
      raise exception 'Unsupported manual payment method';
    end if;

    return new;
  end if;

  -- Keep all identity and amount fields fixed after the original submission.
  if row(new.profile_id, new.dues_id, new.amount_minor, new.currency,
         new.payment_method, new.provider, new.provider_reference,
         new.provider_transaction_id, new.submitted_reference,
         new.recorded_by, new.created_at)
     is distinct from
     row(old.profile_id, old.dues_id, old.amount_minor, old.currency,
         old.payment_method, old.provider, old.provider_reference,
         old.provider_transaction_id, old.submitted_reference,
         old.recorded_by, old.created_at) then
    raise exception 'Payment identity and amount fields cannot be changed';
  end if;

  if old.payment_method is null then
    raise exception 'Legacy gateway payments cannot be modified through manual verification';
  end if;

  if old.payment_method = 'cash' then
    raise exception 'Recorded cash payments are immutable';
  end if;

  if new.verified_by is distinct from v_actor then
    raise exception 'Verifier must match the authenticated finance user';
  end if;

  if new.verified_at is distinct from old.verified_at
     and new.verified_at is not null then
    raise exception 'Verification timestamp is assigned by the database';
  end if;
  if new.paid_at is distinct from old.paid_at
     and new.paid_at is not null then
    raise exception 'Payment timestamp is assigned by the database';
  end if;

  if old.status <> 'pending'
     or new.status not in ('success', 'rejected', 'cancelled')
     or new.status = old.status then
    raise exception 'Invalid payment status transition';
  end if;

  if v_actor is null
     or not app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
     or new.verified_by is distinct from v_actor then
    raise exception 'Only finance or the president can verify a bank transfer';
  end if;

  if new.status = 'rejected' and nullif(btrim(new.rejection_reason), '') is null then
    raise exception 'A rejection reason is required';
  end if;

  if new.status = 'success' then
    new.paid_at := coalesce(new.paid_at, now());
  else
    new.paid_at := null;
  end if;
  new.verified_at := now();

  return new;
end;
$$;

revoke all on function app_private.validate_manual_dues_payment() from public, anon, authenticated;

drop trigger if exists validate_manual_dues_payment on public.payments;
create trigger validate_manual_dues_payment
before insert or update on public.payments
for each row execute function app_private.validate_manual_dues_payment();

-- Log every manual payment creation and every status transition.
create or replace function app_private.audit_dues_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid;
  v_action text;
begin
  v_actor := coalesce(auth.uid(), new.verified_by, new.recorded_by);
  if tg_op = 'INSERT' then
    v_action := case when new.payment_method = 'cash' then 'cash_recorded' else 'payment_submitted' end;
    insert into public.payment_audit_logs(payment_id, action, new_status, actor_id, details)
    values (new.id, v_action, new.status, v_actor,
      jsonb_build_object('method', new.payment_method, 'amount_minor', new.amount_minor, 'currency', new.currency));
  elsif old.status is distinct from new.status then
    insert into public.payment_audit_logs(payment_id, action, previous_status, new_status, actor_id, details)
    values (new.id, 'status_changed', old.status::text, new.status::text, v_actor,
      jsonb_build_object('method', new.payment_method, 'rejection_reason', new.rejection_reason));
  end if;
  return new;
end;
$$;

drop trigger if exists audit_dues_payment on public.payments;
create trigger audit_dues_payment
after insert or update on public.payments
for each row execute function app_private.audit_dues_payment();

-- Restrict direct table access. RLS is the row-level boundary; grants are the
-- table-level boundary and deliberately avoid anon access to financial records.
alter table public.payment_settings enable row level security;
alter table public.payment_evidence enable row level security;
alter table public.payment_audit_logs enable row level security;

drop policy if exists "Students read active payment settings" on public.payment_settings;
create policy "Students read active payment settings"
on public.payment_settings for select to authenticated
using (is_active = true);

drop policy if exists "Finance manages payment settings" on public.payment_settings;
create policy "Finance manages payment settings"
on public.payment_settings for all to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]))
with check (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Students read own payment evidence" on public.payment_evidence;
create policy "Students read own payment evidence"
on public.payment_evidence for select to authenticated
using (
  uploaded_by = (select auth.uid())
  and exists (
    select 1 from public.payments p
    where p.id = payment_id and p.profile_id = (select auth.uid())
  )
);

drop policy if exists "Students upload own payment evidence" on public.payment_evidence;
create policy "Students upload own payment evidence"
on public.payment_evidence for insert to authenticated
with check (
  uploaded_by = (select auth.uid())
  and storage_path like (select auth.uid())::text || '/' || payment_id::text || '/%'
  and exists (
    select 1 from public.payments p
    where p.id = payment_id
      and p.profile_id = (select auth.uid())
      and p.payment_method = 'bank_transfer'
      and p.status = 'pending'
  )
  and not exists (
    select 1 from public.payment_evidence e where e.payment_id = payment_id
  )
);

drop policy if exists "Finance reads all payment evidence" on public.payment_evidence;
create policy "Finance reads all payment evidence"
on public.payment_evidence for select to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Finance reads payment audit" on public.payment_audit_logs;
create policy "Finance reads payment audit"
on public.payment_audit_logs for select to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Students read own payment audit" on public.payment_audit_logs;
create policy "Students read own payment audit"
on public.payment_audit_logs for select to authenticated
using (exists (
  select 1 from public.payments p
  where p.id = payment_id and p.profile_id = (select auth.uid())
));


-- Private bucket for bank-transfer evidence. Public URLs are deliberately disabled.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dues-payment-evidence', 'dues-payment-evidence', false, 5242880,
  array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'application/pdf'];

drop policy if exists "Students upload own dues evidence" on storage.objects;
create policy "Students upload own dues evidence"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'dues-payment-evidence'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and array_length(storage.foldername(name), 1) = 2
  and exists (
    select 1 from public.payments p
    where p.id::text = (storage.foldername(name))[2]
      and p.profile_id = (select auth.uid())
      and p.payment_method = 'bank_transfer'
      and p.status = 'pending'
      and not exists (select 1 from public.payment_evidence e where e.payment_id = p.id)
  )
);

drop policy if exists "Students read own dues evidence" on storage.objects;
create policy "Students read own dues evidence"
on storage.objects for select to authenticated
using (
  bucket_id = 'dues-payment-evidence'
  and (
    app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
    or exists (
      select 1 from public.payment_evidence e
      join public.payments p on p.id = e.payment_id
      where e.storage_path = name
        and p.profile_id = (select auth.uid())
    )
  )
);

-- Evidence objects are retained with their immutable metadata for audit purposes.
drop policy if exists "Finance deletes dues evidence" on storage.objects;

-- No client may edit or delete audit history.
revoke insert, update, delete, truncate, references, trigger on public.payment_audit_logs from anon, authenticated;
grant select on public.payment_audit_logs to authenticated;

-- Replace broad existing payment policies with explicit policies.
drop policy if exists "Students read own payments" on public.payments;
drop policy if exists "Finance and president read all payments" on public.payments;

create policy "Students read own payments"
on public.payments for select to authenticated
using (profile_id = (select auth.uid()));

create policy "Finance reads all payments"
on public.payments for select to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Students submit own bank transfer claims" on public.payments;
create policy "Students submit own bank transfer claims"
on public.payments for insert to authenticated
with check (
  profile_id = (select auth.uid())
  and payment_method = 'bank_transfer'
  and provider = 'manual'
  and status = 'pending'
  and recorded_by is null
  and verified_by is null
);

drop policy if exists "Finance records cash payments" on public.payments;
create policy "Finance records cash payments"
on public.payments for insert to authenticated
with check (
  payment_method = 'cash'
  and provider = 'manual'
  and status = 'success'
  and recorded_by = (select auth.uid())
  and verified_by = (select auth.uid())
  and app_private.has_role(array['finance'::public.chapter_role])
);

drop policy if exists "Finance verifies or rejects payments" on public.payments;
create policy "Finance verifies or rejects payments"
on public.payments for update to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]))
with check (
  app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
  and verified_by = (select auth.uid())
);

-- Restrict anonymous access to financial configuration and payment records.
revoke all on public.payment_settings, public.payment_evidence, public.payment_audit_logs from anon;
revoke insert, update, delete on public.payment_settings, public.payment_evidence from anon;
grant select, insert, update, delete on public.payment_settings to authenticated;
grant select, insert on public.payment_evidence to authenticated;
grant select on public.payment_audit_logs to authenticated;
grant usage, select on sequence public.payment_audit_logs_id_seq to authenticated;

commit;

  ),
  constraint payment_evidence_file_size_check check (file_size_bytes > 0 and file_size_bytes <= 5242880),
  constraint payment_evidence_mime_check check (mime_type in ('image/jpeg', 'image/png', 'application/pdf'))
);

create index if not exists payment_evidence_payment_id_idx
  on public.payment_evidence(payment_id);

-- Append-only audit trail for payment lifecycle events.
create table if not exists public.payment_audit_logs (
  id bigint generated always as identity primary key,
  payment_id uuid not null references public.payments(id) on delete restrict,
  action text not null,
  previous_status text,
  new_status text,
  actor_id uuid references auth.users(id),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists payment_audit_logs_payment_created_idx
  on public.payment_audit_logs(payment_id, created_at desc);

-- Validate a manual payment once on insertion. After creation, financial identity
-- fields are immutable; only the controlled verification transition is allowed.
create or replace function app_private.validate_manual_dues_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dues public.level_dues%rowtype;
  v_profile public.profiles%rowtype;
  v_actor uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    if new.payment_method is null then
      return new; -- Preserve legacy Paystack rows.
    end if;

    select * into v_dues from public.level_dues where id = new.dues_id;
    if not found or v_dues.is_active is not true then
      raise exception 'Active dues configuration not found';
    end if;

    select * into v_profile from public.profiles where id = new.profile_id;
    if not found or v_profile.status <> 'active' then
      raise exception 'Only active students can make dues payments';
    end if;

    if v_profile.level_id <> v_dues.level_id then
      raise exception 'Dues configuration does not match the student academic level';
    end if;

    if new.amount_minor <> v_dues.amount_minor or new.currency <> v_dues.currency then
      raise exception 'Payment must equal the full configured dues amount';
    end if;

    if new.provider <> 'manual' then
      raise exception 'Manual payment methods must use the manual provider';
    end if;

    if new.payment_method = 'cash' then
      if new.status <> 'success'
        or v_actor is null
        or not app_private.has_role(array['finance'::public.chapter_role])
        or new.recorded_by is distinct from v_actor
        or new.verified_by is distinct from v_actor then
        raise exception 'Only finance officers can record cash already received';
      end if;
      new.verified_at := coalesce(new.verified_at, now());
      new.paid_at := coalesce(new.paid_at, now());
    elsif new.payment_method = 'bank_transfer' then
      if new.status <> 'pending'
        or new.recorded_by is not null
        or new.verified_by is not null
        or new.verified_at is not null
        or new.paid_at is not null then
        raise exception 'Bank-transfer claims must begin pending and unverified';
      end if;
    else
      raise exception 'Unsupported manual payment method';
    end if;

    return new;
  end if;

  -- Keep all identity and amount fields fixed after the original submission.
  if row(new.profile_id, new.dues_id, new.amount_minor, new.currency,
         new.payment_method, new.provider, new.provider_reference,
         new.provider_transaction_id, new.submitted_reference,
         new.recorded_by, new.created_at)
     is distinct from
     row(old.profile_id, old.dues_id, old.amount_minor, old.currency,
         old.payment_method, old.provider, old.provider_reference,
         old.provider_transaction_id, old.submitted_reference,
         old.recorded_by, old.created_at) then
    raise exception 'Payment identity and amount fields cannot be changed';
  end if;

  if old.payment_method is null then
    raise exception 'Legacy gateway payments cannot be modified through manual verification';
  end if;

  if old.payment_method = 'cash' then
    raise exception 'Recorded cash payments are immutable';
  end if;

  if old.status <> 'pending'
     or new.status not in ('success', 'rejected', 'cancelled')
     or new.status = old.status then
    raise exception 'Invalid payment status transition';
  end if;

  if v_actor is null
     or not app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
     or new.verified_by is distinct from v_actor then
    raise exception 'Only finance or the president can verify a bank transfer';
  end if;

  if new.status = 'rejected' and nullif(btrim(new.rejection_reason), '') is null then
    raise exception 'A rejection reason is required';
  end if;

  if new.status = 'success' then
    new.paid_at := coalesce(new.paid_at, now());
  else
    new.paid_at := null;
  end if;
  new.verified_at := now();

  return new;
end;
$$;

drop trigger if exists validate_manual_dues_payment on public.payments;
create trigger validate_manual_dues_payment
before insert or update on public.payments
for each row execute function app_private.validate_manual_dues_payment();

-- Log every manual payment creation and every status transition.
create or replace function app_private.audit_dues_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid;
  v_action text;
begin
  v_actor := coalesce(auth.uid(), new.verified_by, new.recorded_by);
  if tg_op = 'INSERT' then
    v_action := case when new.payment_method = 'cash' then 'cash_recorded' else 'payment_submitted' end;
    insert into public.payment_audit_logs(payment_id, action, new_status, actor_id, details)
    values (new.id, v_action, new.status, v_actor,
      jsonb_build_object('method', new.payment_method, 'amount_minor', new.amount_minor, 'currency', new.currency));
  elsif old.status is distinct from new.status then
    insert into public.payment_audit_logs(payment_id, action, previous_status, new_status, actor_id, details)
    values (new.id, 'status_changed', old.status::text, new.status::text, v_actor,
      jsonb_build_object('method', new.payment_method, 'rejection_reason', new.rejection_reason));
  end if;
  return new;
end;
$$;

drop trigger if exists audit_dues_payment on public.payments;
create trigger audit_dues_payment
after insert or update on public.payments
for each row execute function app_private.audit_dues_payment();

-- Restrict direct table access. RLS is the row-level boundary; grants are the
-- table-level boundary and deliberately avoid anon access to financial records.
alter table public.payment_settings enable row level security;
alter table public.payment_evidence enable row level security;
alter table public.payment_audit_logs enable row level security;

drop policy if exists "Students read active payment settings" on public.payment_settings;
create policy "Students read active payment settings"
on public.payment_settings for select to authenticated
using (is_active = true);

drop policy if exists "Finance manages payment settings" on public.payment_settings;
create policy "Finance manages payment settings"
on public.payment_settings for all to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]))
with check (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Students read own payment evidence" on public.payment_evidence;
create policy "Students read own payment evidence"
on public.payment_evidence for select to authenticated
using (exists (
  select 1 from public.payments p
  where p.id = payment_id and p.profile_id = (select auth.uid())
));

drop policy if exists "Students upload own payment evidence" on public.payment_evidence;
create policy "Students upload own payment evidence"
on public.payment_evidence for insert to authenticated
with check (
  uploaded_by = (select auth.uid())
  and exists (
    select 1 from public.payments p
    where p.id = payment_id
      and p.profile_id = (select auth.uid())
      and p.payment_method = 'bank_transfer'
      and p.status = 'pending'
  )
);

drop policy if exists "Finance reads all payment evidence" on public.payment_evidence;
create policy "Finance reads all payment evidence"
on public.payment_evidence for select to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Finance reads payment audit" on public.payment_audit_logs;
create policy "Finance reads payment audit"
on public.payment_audit_logs for select to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Students read own payment audit" on public.payment_audit_logs;
create policy "Students read own payment audit"
on public.payment_audit_logs for select to authenticated
using (exists (
  select 1 from public.payments p
  where p.id = payment_id and p.profile_id = (select auth.uid())
));


-- Private bucket for bank-transfer evidence. Public URLs are deliberately disabled.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dues-payment-evidence', 'dues-payment-evidence', false, 5242880,
  array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'application/pdf'];

drop policy if exists "Students upload own dues evidence" on storage.objects;
create policy "Students upload own dues evidence"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'dues-payment-evidence'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Students read own dues evidence" on storage.objects;
create policy "Students read own dues evidence"
on storage.objects for select to authenticated
using (
  bucket_id = 'dues-payment-evidence'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
  )
);

drop policy if exists "Finance deletes dues evidence" on storage.objects;
create policy "Finance deletes dues evidence"
on storage.objects for delete to authenticated
using (
  bucket_id = 'dues-payment-evidence'
  and app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
);

-- No client may edit or delete audit history.
revoke insert, update, delete, truncate, references, trigger on public.payment_audit_logs from anon, authenticated;
grant select on public.payment_audit_logs to authenticated;

-- Replace broad existing payment policies with explicit policies.
drop policy if exists "Students read own payments" on public.payments;
drop policy if exists "Finance and president read all payments" on public.payments;

create policy "Students read own payments"
on public.payments for select to authenticated
using (profile_id = (select auth.uid()));

create policy "Finance reads all payments"
on public.payments for select to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]));

drop policy if exists "Students submit own bank transfer claims" on public.payments;
create policy "Students submit own bank transfer claims"
on public.payments for insert to authenticated
with check (
  profile_id = (select auth.uid())
  and payment_method = 'bank_transfer'
  and provider = 'manual'
  and status = 'pending'
  and recorded_by is null
  and verified_by is null
);

drop policy if exists "Finance records cash payments" on public.payments;
create policy "Finance records cash payments"
on public.payments for insert to authenticated
with check (
  payment_method = 'cash'
  and provider = 'manual'
  and status = 'success'
  and recorded_by = (select auth.uid())
  and verified_by = (select auth.uid())
  and app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
);

drop policy if exists "Finance verifies or rejects payments" on public.payments;
create policy "Finance verifies or rejects payments"
on public.payments for update to authenticated
using (app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role]))
with check (
  app_private.has_role(array['president'::public.chapter_role, 'finance'::public.chapter_role])
  and verified_by = (select auth.uid())
);

-- Restrict anonymous access to financial configuration and payment records.
revoke all on public.payment_settings, public.payment_evidence, public.payment_audit_logs from anon;
revoke insert, update, delete on public.payment_settings, public.payment_evidence from anon;
grant select on public.payment_settings to authenticated;
grant select, insert on public.payment_evidence to authenticated;
grant select on public.payment_audit_logs to authenticated;
grant usage, select on sequence public.payment_audit_logs_id_seq to authenticated;

commit;
