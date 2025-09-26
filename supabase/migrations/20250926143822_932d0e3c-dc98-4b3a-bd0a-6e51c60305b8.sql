-- Fix RLS recursion on profiles SELECT policy
-- 1) Helper function to fetch current user's company id without triggering RLS recursion
create or replace function public.get_current_user_company_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select company_id
  from public.profiles
  where user_id = auth.uid()
  limit 1;
$$;

-- 2) Recreate SELECT policy to avoid self-reference to profiles
drop policy if exists "Users can view profiles from their company" on public.profiles;

create policy "Users can view profiles from their company"
on public.profiles
for select
using (
  auth.uid() = user_id
  or public.get_current_user_role() = 'superadmin'
  or public.get_current_user_role() = 'admin_grupo'
  or (company_id is not null and company_id = public.get_current_user_company_id())
);
