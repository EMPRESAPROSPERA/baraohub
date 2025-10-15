-- Fix RLS for product_categories to allow admin access and inserts
alter table public.product_categories enable row level security;

-- Allow admins to view all categories
drop policy if exists "Admins can view all product categories" on public.product_categories;
create policy "Admins can view all product categories"
on public.product_categories
for select
using (public.is_admin_user());

-- Allow users (and admins) to insert categories for the effective company
-- Important: WITH CHECK is required for INSERTs
drop policy if exists "Users can create product categories for their company" on public.product_categories;
create policy "Users can create product categories for their company"
on public.product_categories
for insert
with check (
  public.is_admin_user() OR
  company_id in (select company_id from public.profiles where user_id = auth.uid())
);

-- Allow users (and admins) to update categories for their company (future-proof)
drop policy if exists "Users can update product categories from their company" on public.product_categories;
create policy "Users can update product categories from their company"
on public.product_categories
for update
using (
  public.is_admin_user() OR
  company_id in (select company_id from public.profiles where user_id = auth.uid())
)
with check (
  public.is_admin_user() OR
  company_id in (select company_id from public.profiles where user_id = auth.uid())
);
