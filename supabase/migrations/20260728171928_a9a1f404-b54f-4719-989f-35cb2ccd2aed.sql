-- 1) Rotina de sincronização: título de venda <- parcelas
CREATE OR REPLACE FUNCTION mod_finance.sync_moveis_quote_title(p_quote_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'mod_finance', 'mod_crm'
AS $function$
declare
  v_entry record;
  v_total numeric := 0;
  v_received numeric := 0;
  v_last_date date;
begin
  select coalesce(sum(amount), 0),
         coalesce(sum(received_amount), 0),
         max(received_date)
    into v_total, v_received, v_last_date
  from mod_finance.installments
  where crm_quote_id = p_quote_id
    and status <> 'cancelled';

  select * into v_entry
  from mod_finance.cash_entries
  where source_ref = 'quote_id:' || p_quote_id::text
  order by created_at asc
  limit 1;

  if not found then
    return jsonb_build_object('success', false, 'error', 'Lançamento de venda não encontrado');
  end if;

  update mod_finance.cash_entries
  set amount = case when v_total > 0 then round(v_total, 2) else amount end,
      status = case when v_total > 0 and v_received >= v_total then 'pago' else 'pendente' end,
      payment_date = case when v_total > 0 and v_received >= v_total then coalesce(v_last_date, current_date) else null end,
      updated_at = now()
  where id = v_entry.id;

  return jsonb_build_object(
    'success', true,
    'cash_entry_id', v_entry.id,
    'total', round(v_total, 2),
    'received', round(v_received, 2)
  );
end;
$function$;

REVOKE EXECUTE ON FUNCTION mod_finance.sync_moveis_quote_title(uuid) FROM PUBLIC, anon;

-- 2) Recebimento de parcela deixa de criar receita nova
CREATE OR REPLACE FUNCTION public.register_moveis_installment_payment(p_installment_id uuid, p_amount numeric, p_payment_method_id uuid DEFAULT NULL::uuid, p_bank_account_id uuid DEFAULT NULL::uuid, p_paid_at date DEFAULT CURRENT_DATE, p_notes text DEFAULT NULL::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'mod_finance', 'mod_crm'
AS $function$
declare
  v_inst record;
  v_quote record;
  v_balance numeric;
  v_new_received numeric;
  v_payment_id uuid;
  v_cash_entry_id uuid;
  v_total_balance numeric;
  v_total_received numeric;
  v_total_amount numeric;
  v_quote_transaction_id uuid;
begin
  if p_amount is null or p_amount <= 0 then
    return jsonb_build_object('success', false, 'error', 'Valor de pagamento inválido');
  end if;

  select * into v_inst
  from mod_finance.installments
  where id = p_installment_id
  for update;

  if not found then
    return jsonb_build_object('success', false, 'error', 'Parcela não encontrada');
  end if;

  if v_inst.crm_quote_id is null then
    return jsonb_build_object('success', false, 'error', 'Parcela sem vínculo com orçamento modular');
  end if;

  select * into v_quote
  from mod_crm.mod_crm_quotes
  where id = v_inst.crm_quote_id;

  if not found then
    return jsonb_build_object('success', false, 'error', 'Orçamento da parcela não encontrado');
  end if;

  if v_quote.hub_company_id <> 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid then
    raise exception 'Esta RPC é exclusiva da Barão dos Móveis';
  end if;

  v_balance := greatest(coalesce(v_inst.amount, 0) - coalesce(v_inst.received_amount, 0), 0);
  if p_amount > v_balance then
    return jsonb_build_object(
      'success', false,
      'error', 'Valor maior que o saldo da parcela',
      'balance', v_balance
    );
  end if;

  -- Título de venda existente (NÃO cria receita nova)
  select id into v_cash_entry_id
  from mod_finance.cash_entries
  where source_ref = 'quote_id:' || v_inst.crm_quote_id::text
  order by created_at asc
  limit 1;

  insert into mod_finance.installment_payments (
    installment_id,
    crm_quote_id,
    hub_company_id,
    payment_method_id,
    bank_account_id,
    cash_entry_id,
    amount,
    paid_at,
    notes,
    created_by
  ) values (
    p_installment_id,
    v_inst.crm_quote_id,
    v_inst.hub_company_id,
    coalesce(p_payment_method_id, v_inst.payment_method_id),
    p_bank_account_id,
    v_cash_entry_id,
    p_amount,
    coalesce(p_paid_at, current_date),
    p_notes,
    auth.uid()
  ) returning id into v_payment_id;

  v_new_received := coalesce(v_inst.received_amount, 0) + p_amount;

  update mod_finance.installments
  set received_amount = v_new_received,
      net_received_amount = coalesce(net_received_amount, 0) + p_amount,
      received_date = case when v_new_received >= amount then coalesce(p_paid_at, current_date) else received_date end,
      status = case
        when v_new_received >= amount then 'paid'
        when v_new_received > 0 then 'partial'
        else 'pending'
      end,
      payment_method_id = coalesce(p_payment_method_id, payment_method_id),
      bank_account = case when p_bank_account_id is null then bank_account else p_bank_account_id::text end,
      updated_at = now()
  where id = p_installment_id;

  select
    coalesce(sum(amount), 0),
    coalesce(sum(received_amount), 0),
    coalesce(sum(greatest(amount - received_amount, 0)), 0)
    into v_total_amount, v_total_received, v_total_balance
  from mod_finance.installments
  where crm_quote_id = v_inst.crm_quote_id
    and status <> 'cancelled';

  -- Atualiza o título de venda (fonte única de receita no caixa)
  if v_cash_entry_id is not null then
    update mod_finance.cash_entries
    set status = case when v_total_balance <= 0 then 'pago' else 'pendente' end,
        payment_date = case when v_total_balance <= 0 then coalesce(p_paid_at, current_date) else null end,
        bank_account_id = coalesce(p_bank_account_id, bank_account_id),
        payment_method_id = coalesce(p_payment_method_id, payment_method_id),
        updated_at = now()
    where id = v_cash_entry_id;
  end if;

  select id into v_quote_transaction_id
  from mod_finance.transactions
  where source_ref = 'quote_id:' || v_inst.crm_quote_id::text
  limit 1;

  if v_quote_transaction_id is not null then
    update mod_finance.transactions
    set status = case when v_total_balance <= 0 then 'pago' else 'pendente' end,
        payment_date = case when v_total_balance <= 0 then coalesce(p_paid_at, current_date) else payment_date end,
        updated_at = now()
    where id = v_quote_transaction_id;
  end if;

  return jsonb_build_object(
    'success', true,
    'payment_id', v_payment_id,
    'cash_entry_id', v_cash_entry_id,
    'installment_id', p_installment_id,
    'quote_id', v_inst.crm_quote_id,
    'paid_amount', p_amount,
    'total_amount', v_total_amount,
    'total_received', v_total_received,
    'balance', v_total_balance,
    'status', case when v_total_balance <= 0 then 'paid' when v_total_received > 0 then 'partial' else 'pending' end
  );
end;
$function$;

-- 3) Geração de parcelas sincroniza o título ao final
CREATE OR REPLACE FUNCTION public.create_moveis_installments_from_quote(p_quote_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'mod_crm', 'mod_finance', 'mod_production'
AS $function$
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
        perform mod_finance.sync_moveis_quote_title(p_quote_id);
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

  perform mod_finance.sync_moveis_quote_title(p_quote_id);

  return jsonb_build_object('success', true, 'created', v_recreated, 'total', round(v_total, 2));
end;
$function$;

-- 4) Painel de conciliação (somente leitura)
CREATE OR REPLACE VIEW public.vw_mod_finance_moveis_reconciliation
WITH (security_invoker = true)
AS
SELECT
  q.id                                        AS quote_id,
  q.quote_number,
  q.hub_company_id,
  q.status                                    AS quote_status,
  round(coalesce(q.amount_total, q.amount_net, 0), 2) AS quote_amount,
  ce.id                                       AS cash_entry_id,
  ce.date                                     AS entry_date,
  round(coalesce(ce.amount, 0), 2)            AS entry_amount,
  ce.status                                   AS entry_status,
  coalesce(i.installments_count, 0)           AS installments_count,
  round(coalesce(i.installments_total, 0), 2) AS installments_total,
  round(coalesce(i.received_total, 0), 2)     AS received_total,
  coalesce(p.extra_entries, 0)                AS duplicated_entries,
  round(coalesce(p.extra_amount, 0), 2)       AS duplicated_amount,
  CASE
    WHEN ce.id IS NULL THEN 'sem_lancamento'
    WHEN coalesce(p.extra_entries, 0) > 0 THEN 'receita_duplicada'
    WHEN coalesce(i.installments_count, 0) = 0 THEN 'sem_parcelas'
    WHEN abs(round(coalesce(ce.amount, 0), 2) - round(coalesce(i.installments_total, 0), 2)) > 0.01 THEN 'valor_divergente'
    ELSE 'ok'
  END AS reconciliation_status
FROM mod_crm.mod_crm_quotes q
LEFT JOIN LATERAL (
  SELECT c.*
  FROM mod_finance.cash_entries c
  WHERE c.source_ref = 'quote_id:' || q.id::text
  ORDER BY c.created_at ASC
  LIMIT 1
) ce ON true
LEFT JOIN LATERAL (
  SELECT count(*) AS installments_count,
         sum(amount) AS installments_total,
         sum(received_amount) AS received_total
  FROM mod_finance.installments inst
  WHERE inst.crm_quote_id = q.id
    AND inst.status <> 'cancelled'
) i ON true
LEFT JOIN LATERAL (
  SELECT count(*) AS extra_entries, sum(c2.amount) AS extra_amount
  FROM mod_finance.cash_entries c2
  JOIN mod_finance.installments inst2 ON inst2.crm_quote_id = q.id
  WHERE c2.source_ref LIKE 'MOVEIS_INSTALLMENT_PAYMENT:' || inst2.id::text || ':%'
) p ON true
WHERE q.hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid
  AND (ce.id IS NOT NULL OR coalesce(i.installments_count, 0) > 0);

GRANT SELECT ON public.vw_mod_finance_moveis_reconciliation TO authenticated;
GRANT ALL ON public.vw_mod_finance_moveis_reconciliation TO service_role;