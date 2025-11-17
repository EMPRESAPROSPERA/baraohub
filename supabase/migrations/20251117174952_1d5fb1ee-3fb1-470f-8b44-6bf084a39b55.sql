-- Trigger audit log
create or replace function public.log_dof_changes() returns trigger
security definer set search_path = public, pg_temp language plpgsql as $$
declare v_company_id uuid; v_action text;
begin
  v_company_id := case when TG_OP = 'DELETE' then old.hub_company_id else new.hub_company_id end;
  v_action := case TG_OP when 'INSERT' then 'dof_record_created' when 'UPDATE' then 'dof_record_updated' when 'DELETE' then 'dof_record_deleted' end;
  insert into public.audit_logs (user_id, company_id, action, table_name, record_id, old_values, new_values, module)
  values (auth.uid(), v_company_id, v_action, 'mod_erp_stock_dof_lotes', 
    case when TG_OP = 'DELETE' then old.id else new.id end,
    case when TG_OP in ('UPDATE', 'DELETE') then row_to_json(old) else null end,
    case when TG_OP in ('INSERT', 'UPDATE') then row_to_json(new) else null end, 'estoque_dof');
  return case when TG_OP = 'DELETE' then old else new end;
end $$;

drop trigger if exists trg_dof_audit_log on public.mod_erp_stock_dof_lotes;
create trigger trg_dof_audit_log after insert or update or delete on public.mod_erp_stock_dof_lotes
for each row execute function public.log_dof_changes();