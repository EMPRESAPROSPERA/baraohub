-- Keep Barao dos Moveis financial records anchored to the current commercial quote value.
-- Partial payments must change received/balance only, never the sale principal.

create or replace function public.create_moveis_finance_from_quote(p_quote_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, mod_crm, mod_finance
as $function$
declare
  v_quote record;
  v_transaction_id uuid;
  v_total numeric;
begin
  select * into v_quote
  from mod_crm.mod_crm_quotes
  where id = p_quote_id;

  if not found then
    return jsonb_build_object('success', false, 'error', 'Orçamento não encontrado');
  end if;

  if v_quote.hub_company_id <> 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid then
    raise exception 'Esta RPC é exclusiva da Barão dos Móveis';
  end if;

  v_total := round(greatest(coalesce(v_quote.amount_net, v_quote.amount_total - coalesce(v_quote.amount_discount, 0), v_quote.amount_total, 0), 0), 2);

  if v_total <= 0 then
    return jsonb_build_object('success', false, 'error', 'Orçamento sem valor financeiro');
  end if;

  select id into v_transaction_id
  from mod_finance.transactions
  where source_ref = 'quote_id:' || p_quote_id::text
  limit 1;

  if v_transaction_id is not null then
    update mod_finance.transactions
    set amount = v_total,
        customer_supplier_id = v_quote.customer_id,
        description = 'Venda - Orçamento #' || coalesce(v_quote.quote_number, p_quote_id::text),
        updated_at = now()
    where id = v_transaction_id;

    return jsonb_build_object(
      'success', true,
      'transaction_id', v_transaction_id,
      'amount', v_total,
      'message', 'Lançamento financeiro sincronizado com o orçamento'
    );
  end if;

  insert into mod_finance.transactions (
    hub_company_id,
    hub_unit_id,
    date,
    type,
    amount,
    source_ref,
    description,
    customer_supplier_id,
    status,
    created_at,
    updated_at
  ) values (
    v_quote.hub_company_id,
    null,
    current_date,
    'receita',
    v_total,
    'quote_id:' || p_quote_id::text,
    'Venda - Orçamento #' || coalesce(v_quote.quote_number, p_quote_id::text),
    v_quote.customer_id,
    'pendente',
    now(),
    now()
  ) returning id into v_transaction_id;

  return jsonb_build_object('success', true, 'transaction_id', v_transaction_id, 'amount', v_total);
exception when others then
  return jsonb_build_object('success', false, 'error', sqlerrm);
end;
$function$;

create or replace function public.create_moveis_installments_from_quote(p_quote_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, mod_crm, mod_finance, mod_production
as $function$
declare
  v_quote record;
  v_order_id uuid;
  v_company_id uuid := 'f7e8d9c0-1234-5678-9abc-def012345678';
  v_rule_id uuid;
  v_rule_installments int;
  v_rule_interval int;
  v_parts int := 1;
  v_interval int := 0;
  v_idx int;
  v_total numeric;
  v_part_amount numeric;
  v_running numeric := 0;
  v_amount numeric;
  v_existing int;
  v_received_total numeric := 0;
  v_remaining numeric;
  v_due_date date;
  v_recreated int := 0;
begin
  select * into v_quote
  from mod_crm.mod_crm_quotes
  where id = p_quote_id;

  if not found then
    return jsonb_build_object('success', false, 'error', 'Orçamento não encontrado');
  end if;

  if v_quote.hub_company_id <> v_company_id then
    raise exception 'Esta RPC é exclusiva da Barão dos Móveis';
  end if;

  v_total := round(greatest(coalesce(v_quote.amount_net, v_quote.amount_total - coalesce(v_quote.amount_discount, 0), v_quote.amount_total, 0), 0), 2);
  if v_total <= 0 then
    return jsonb_build_object('success', false, 'error', 'Orçamento sem valor financeiro');
  end if;

  begin
    select id, installments, days_interval
      into v_rule_id, v_rule_installments, v_rule_interval
    from mod_finance.payment_rules
    where id = nullif(v_quote.payment_terms, '')::uuid;
  exception when others then
    v_rule_id := null;
    v_rule_installments := null;
    v_rule_interval := null;
  end;

  if v_rule_id is not null then
    v_parts := greatest(coalesce(v_rule_installments, 1), 1);
    v_interval := greatest(coalesce(v_rule_interval, 0), 0);
  else
    v_parts := 1;
    v_interval := 0;
  end if;

  select id into v_order_id
  from mod_production.orders
  where crm_quote_id = p_quote_id
  limit 1;

  select count(*), coalesce(sum(received_amount), 0)
    into v_existing, v_received_total
  from mod_finance.installments
  where crm_quote_id = p_quote_id
    and status <> 'cancelled';

  if v_existing > 0 then
    if v_received_total <= 0 then
      delete from mod_finance.installments
      where crm_quote_id = p_quote_id;
    else
      v_remaining := round(v_total - v_received_total, 2);
      if v_remaining < 0 then
        return jsonb_build_object(
          'success', false,
          'error', 'Valor já recebido é maior que o total atual do orçamento',
          'total', v_total,
          'received', v_received_total
        );
      end if;

      update mod_finance.installments
      set amount = received_amount,
          net_received_amount = received_amount,
          status = 'paid',
          updated_at = now()
      where crm_quote_id = p_quote_id
        and coalesce(received_amount, 0) > 0;

      delete from mod_finance.installments
      where crm_quote_id = p_quote_id
        and coalesce(received_amount, 0) <= 0;

      if v_remaining = 0 then
        return jsonb_build_object('success', true, 'created', 0, 'total', v_total, 'message', 'Parcelas sincronizadas e quitadas');
      end if;

      v_parts := 1;
      v_total := v_remaining;
    end if;
  end if;

  v_part_amount := round(v_total / v_parts, 2);

  for v_idx in 1..v_parts loop
    if v_idx = v_parts then
      v_amount := round(v_total - v_running, 2);
    else
      v_amount := v_part_amount;
      v_running := v_running + v_amount;
    end if;

    v_due_date := current_date + ((v_idx - 1) * v_interval || ' days')::interval;

    insert into mod_finance.installments (
      crm_quote_id,
      production_order_id,
      installment_number,
      due_date,
      amount,
      payment_method_id,
      received_amount,
      net_received_amount,
      status,
      notes,
      hub_company_id,
      source_ref,
      created_at,
      updated_at
    ) values (
      p_quote_id,
      v_order_id,
      coalesce((select max(installment_number) from mod_finance.installments where crm_quote_id = p_quote_id), 0) + 1,
      v_due_date,
      v_amount,
      v_quote.payment_method_id,
      0,
      0,
      'pending',
      'Parcela gerada automaticamente a partir do orçamento ' || coalesce(v_quote.quote_number, p_quote_id::text),
      v_quote.hub_company_id,
      'MOVEIS_QUOTE:' || p_quote_id::text || ':' || gen_random_uuid()::text,
      now(),
      now()
    );
    v_recreated := v_recreated + 1;
  end loop;

  return jsonb_build_object('success', true, 'created', v_recreated, 'total', round(coalesce(v_quote.amount_net, v_quote.amount_total - coalesce(v_quote.amount_discount, 0), v_quote.amount_total, 0), 2));
end;
$function$;

create or replace function public.sync_moveis_finance_on_quote_value_change()
returns trigger
language plpgsql
security definer
set search_path = public, mod_crm, mod_finance
as $function$
begin
  if new.hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid then
    if exists (select 1 from mod_finance.transactions where source_ref = 'quote_id:' || new.id::text)
       or exists (select 1 from mod_finance.installments where crm_quote_id = new.id) then
      perform public.create_moveis_finance_from_quote(new.id);
      perform public.create_moveis_installments_from_quote(new.id);
    end if;
  end if;

  return new;
end;
$function$;

drop trigger if exists trg_sync_moveis_finance_on_quote_value_change on mod_crm.mod_crm_quotes;
create trigger trg_sync_moveis_finance_on_quote_value_change
after update of amount_total, amount_discount, amount_net, payment_terms, payment_method_id, customer_id
on mod_crm.mod_crm_quotes
for each row
execute function public.sync_moveis_finance_on_quote_value_change();

grant execute on function public.create_moveis_finance_from_quote(uuid) to authenticated;
grant execute on function public.create_moveis_installments_from_quote(uuid) to authenticated;

do $$
declare
  r record;
begin
  for r in
    select q.id
    from mod_crm.mod_crm_quotes q
    where q.hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
      and (
        exists (select 1 from mod_finance.transactions t where t.source_ref = 'quote_id:' || q.id::text)
        or exists (select 1 from mod_finance.installments i where i.crm_quote_id = q.id)
      )
  loop
    perform public.create_moveis_finance_from_quote(r.id);
    perform public.create_moveis_installments_from_quote(r.id);
  end loop;
end;
$$;
