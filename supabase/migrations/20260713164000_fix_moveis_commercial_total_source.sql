-- Barão dos Móveis: o valor financeiro deve respeitar o valor final do comercial.
-- Em Móveis, amount_total representa o valor final negociado; amount_discount é
-- referência da negociação e não deve ser subtraído novamente no financeiro.

create or replace function public.create_moveis_finance_from_quote(p_quote_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'mod_crm', 'mod_finance'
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

  if auth.uid() is null or not (
    public.get_current_user_role() = 'superadmin'
    or exists (
      select 1
      from core.core_user_companies user_company
      where user_company.user_id = auth.uid()
        and user_company.company_id = v_quote.hub_company_id
    )
  ) then
    raise exception 'Acesso negado ao orçamento desta empresa';
  end if;

  v_total := round(greatest(coalesce(v_quote.amount_total, v_quote.amount_net, 0), 0), 2);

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

-- Finalização transacional do pedido de Móveis. Financeiro, OS e parcelas
-- são confirmados juntos; qualquer falha reverte todas as etapas.
create or replace function public.finalize_moveis_quote(
  p_quote_id uuid,
  p_order_number text default null
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'mod_crm', 'mod_finance', 'mod_production'
as $function$
declare
  v_quote record;
  v_finance_result jsonb;
  v_installment_result jsonb;
  v_order_id uuid;
begin
  select * into v_quote
  from mod_crm.mod_crm_quotes
  where id = p_quote_id;

  if not found then
    raise exception 'Orçamento não encontrado';
  end if;

  if v_quote.hub_company_id <> 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid then
    raise exception 'Esta RPC é exclusiva da Barão dos Móveis';
  end if;

  if auth.uid() is null or not (
    public.get_current_user_role() = 'superadmin'
    or exists (
      select 1
      from core.core_user_companies user_company
      where user_company.user_id = auth.uid()
        and user_company.company_id = v_quote.hub_company_id
    )
  ) then
    raise exception 'Acesso negado ao orçamento desta empresa';
  end if;

  v_finance_result := public.create_moveis_finance_from_quote(p_quote_id);
  if not coalesce((v_finance_result->>'success')::boolean, false) then
    raise exception 'Falha ao sincronizar financeiro: %',
      coalesce(v_finance_result->>'error', 'erro desconhecido');
  end if;

  update mod_crm.mod_crm_quotes
  set status = 'won',
      order_number = coalesce(p_order_number, order_number),
      converted_at = coalesce(converted_at, now()),
      updated_at = now()
  where id = p_quote_id;

  select id into v_order_id
  from mod_production.orders
  where crm_quote_id = p_quote_id
  limit 1;

  if v_order_id is null then
    v_order_id := public.generate_production_order_v2_from_quote(p_quote_id);
  end if;

  v_installment_result := public.create_moveis_installments_from_quote(p_quote_id);
  if not coalesce((v_installment_result->>'success')::boolean, false) then
    raise exception 'Falha ao sincronizar parcelas: %',
      coalesce(v_installment_result->>'error', 'erro desconhecido');
  end if;

  return jsonb_build_object(
    'success', true,
    'order_id', v_order_id,
    'order_number', coalesce(p_order_number, v_quote.order_number),
    'finance', v_finance_result,
    'installments', v_installment_result
  );
end;
$function$;

grant execute on function public.finalize_moveis_quote(uuid, text) to authenticated;

create or replace function public.create_moveis_installments_from_quote(p_quote_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'mod_crm', 'mod_finance', 'mod_production'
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

  if auth.uid() is null or not (
    public.get_current_user_role() = 'superadmin'
    or exists (
      select 1
      from core.core_user_companies user_company
      where user_company.user_id = auth.uid()
        and user_company.company_id = v_quote.hub_company_id
    )
  ) then
    raise exception 'Acesso negado ao orçamento desta empresa';
  end if;

  v_total := round(greatest(coalesce(v_quote.amount_total, v_quote.amount_net, 0), 0), 2);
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

  return jsonb_build_object('success', true, 'created', v_recreated, 'total', round(v_total, 2));
end;
$function$;
