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