-- Story 8.75 smoke test. Run after the migration against a disposable database.
-- Catalog-only assertions keep the test transactional and independent of tenant fixtures.
begin;

do $$
declare v_table text;
declare v_definition text;
begin
  foreach v_table in array array[
    'order_fulfillment_plans','order_fulfillment_requirements','order_fulfillment_allocations',
    'order_fulfillment_events','order_stock_reservations'
  ] loop
    if has_table_privilege('authenticated',format('mod_supply.%I',v_table),'INSERT')
       or has_table_privilege('authenticated',format('mod_supply.%I',v_table),'UPDATE')
       or has_table_privilege('authenticated',format('mod_supply.%I',v_table),'DELETE') then
      raise exception 'authenticated ainda possui DML direto em mod_supply.%',v_table;
    end if;
    if not has_table_privilege('authenticated',format('mod_supply.%I',v_table),'SELECT') then
      raise exception 'authenticated nao possui SELECT em mod_supply.%',v_table;
    end if;
    if not exists (
      select 1 from pg_policies
      where schemaname='mod_supply' and tablename=v_table
        and policyname='fulfillment_company_select' and cmd='SELECT'
    ) then
      raise exception 'Policy SELECT-only ausente em mod_supply.%',v_table;
    end if;
  end loop;

  select pg_get_functiondef('mod_supply.fulfillment_company_is_moveis(uuid)'::regprocedure)
    into v_definition;
  if v_definition not ilike '%core.core_companies%'
     or v_definition not ilike '%MOVEIS%'
     or v_definition ilike '%f7e8d9c0-1234-5678-9abc-def012345678%' then
    raise exception 'Guard de nicho MOVEIS nao e dinamico';
  end if;

  select pg_get_functiondef('public.record_moveis_fulfillment_event(uuid,text,text,jsonb)'::regprocedure)
    into v_definition;
  if v_definition ilike '%set status = v_new_status%'
     or v_definition not ilike '%Evento manual nao pode alterar estado protegido%' then
    raise exception 'Evento manual ainda pode forjar estado protegido';
  end if;

  select pg_get_functiondef('public.record_moveis_fulfillment_receipt(uuid,numeric,jsonb)'::regprocedure)
    into v_definition;
  if v_definition not ilike '%MOVEIS_FULFILLMENT_ALLOCATION:%'
     or v_definition not ilike '%mod_finance.cash_entries%' then
    raise exception 'Recebimento nao efetiva AP idempotente';
  end if;

  if not has_function_privilege(
    'authenticated','public.update_moveis_fulfillment_plan_promised_date(uuid,date)','EXECUTE'
  ) then
    raise exception 'RPC de data prometida nao esta exposta a authenticated';
  end if;
  select pg_get_functiondef('public.update_moveis_fulfillment_plan_promised_date(uuid,date)'::regprocedure)
    into v_definition;
  if v_definition not ilike '%fulfillment_company_is_moveis%'
     or v_definition not ilike '%fulfillment_user_has_company%'
     or v_definition not ilike '%customer_promised_date_updated%'
     or v_definition not ilike '%changed%false%' then
    raise exception 'RPC de data prometida nao possui guard, auditoria ou idempotencia';
  end if;

  if has_function_privilege(
    'authenticated','mod_supply.ensure_fulfillment_ap_forecast(uuid)','EXECUTE'
  ) then
    raise exception 'Helper financeiro interno foi exposto diretamente';
  end if;
  select pg_get_functiondef('mod_supply.ensure_fulfillment_ap_forecast(uuid)'::regprocedure)
    into v_definition;
  if v_definition not ilike '%mod_finance.cash_entries%'
     or v_definition not ilike '%MOVEIS_FULFILLMENT_ALLOCATION:%'
     or v_definition not ilike '%on conflict%hub_company_id%source_ref%'
     or v_definition not ilike '%ap_status%forecast%' then
    raise exception 'Previsao de AP nao e materializada/idempotente';
  end if;
  select pg_get_functiondef('public.upsert_moveis_fulfillment_allocation(jsonb)'::regprocedure)
    into v_definition;
  if v_definition not ilike '%ensure_fulfillment_ap_forecast%'
     or v_definition not ilike '%v_status_was_provided%'
     or v_definition not ilike '%v_existing_status%'
     or v_definition not ilike '%Status de recebimento e protegido%' then
    raise exception 'Upsert de alocacao nao preserva status omitido ou nao protege status explicito';
  end if;
  select pg_get_functiondef('mod_supply.create_purchase_ap_forecast()'::regprocedure)
    into v_definition;
  if v_definition not ilike '%ensure_fulfillment_ap_forecast%' then
    raise exception 'Aprovacao posterior do pedido nao gera previsao de AP';
  end if;

  select pg_get_viewdef('public.vw_mod_supply_order_fulfillment'::regclass,true)
    into v_definition;
  if v_definition not ilike '%inspection_status%approved%'
     or v_definition not ilike '%catalog_available_quantity%' then
    raise exception 'View nao aplica inspecao/disponibilidade na prontidao';
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid='mod_logistics.deliveries'::regclass
      and tgname='trg_enforce_moveis_logistics_release' and not tgisinternal
  ) then
    raise exception 'Trigger de bloqueio logistico ausente';
  end if;

  if not exists (
    select 1 from pg_indexes
    where schemaname='mod_supply' and tablename='order_stock_reservations'
      and indexdef ilike '%unique%requirement_id%'
  ) then
    raise exception 'Reserva nao possui chave idempotente por necessidade';
  end if;
end;
$$;

rollback;
