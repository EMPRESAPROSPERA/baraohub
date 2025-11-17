-- FASE 4: RLS policies fortalecidas
drop policy if exists "dof_lotes_select_by_company" on public.mod_erp_stock_dof_lotes;
drop policy if exists "dof_lotes_insert_by_company" on public.mod_erp_stock_dof_lotes;
drop policy if exists "dof_lotes_update_by_company" on public.mod_erp_stock_dof_lotes;
drop policy if exists "dof_lotes_delete_by_company" on public.mod_erp_stock_dof_lotes;

create policy "dof_lotes_select_by_company" on public.mod_erp_stock_dof_lotes for select
using (hub_company_id in (select company_id from public.profiles where user_id = auth.uid()));

create policy "dof_lotes_insert_by_company" on public.mod_erp_stock_dof_lotes for insert
with check (hub_company_id in (select company_id from public.profiles where user_id = auth.uid()));

create policy "dof_lotes_update_by_company" on public.mod_erp_stock_dof_lotes for update
using (hub_company_id in (select company_id from public.profiles where user_id = auth.uid()))
with check (hub_company_id in (select company_id from public.profiles where user_id = auth.uid()));

create policy "dof_lotes_delete_by_company" on public.mod_erp_stock_dof_lotes for delete
using (hub_company_id in (select company_id from public.profiles where user_id = auth.uid() and role in ('superadmin', 'admin_grupo', 'gerente_geral')));