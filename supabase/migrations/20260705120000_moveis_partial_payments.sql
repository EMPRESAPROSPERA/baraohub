-- Barao dos Moveis: controle de sinal, pagamentos parciais e quitacao
-- Idempotente e restrito ao fluxo modular de orcamentos Moveis.

begin;

alter table mod_finance.installments
  add column if not exists crm_quote_id uuid,
  add column if not exists production_order_id uuid,
  add column if not exists source_ref text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'mod_finance.installments'::regclass
      and conname = 'installments_crm_quote_id_fkey'
  ) then
    alter table mod_finance.installments
      add constraint installments_crm_quote_id_fkey
      foreign key (crm_quote_id) references mod_crm.mod_crm_quotes(id)
      on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'mod_finance.installments'::regclass
      and conname = 'installments_production_order_id_fkey'
  ) then
    alter table mod_finance.installments
      add constraint installments_production_order_id_fkey
      foreign key (production_order_id) references mod_production.orders(id)
      on delete set null;
  end if;
end $$;

do $$
declare
  v_constraint text;
begin
  for v_constraint in
    select conname
    from pg_constraint
    where conrelid = 'mod_finance.installments'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table mod_finance.installments drop constraint if exists %I', v_constraint);
  end loop;
end $$;

alter table mod_finance.installments
  add constraint installments_status_check
  check (status in ('pending', 'partial', 'paid', 'overdue', 'cancelled'));

create unique index if not exists ux_installments_crm_quote_number
  on mod_finance.installments (crm_quote_id, installment_number)
  where crm_quote_id is not null;

create index if not exists idx_installments_crm_quote_id
  on mod_finance.installments (crm_quote_id);

create index if not exists idx_installments_hub_company_status_due
  on mod_finance.installments (hub_company_id, status, due_date);

create table if not exists mod_finance.installment_payments (
  id uuid primary key default gen_random_uuid(),
  installment_id uuid not null references mod_finance.installments(id) on delete cascade,
  crm_quote_id uuid references mod_crm.mod_crm_quotes(id) on delete set null,
  hub_company_id uuid not null references core.core_companies(id),
  payment_method_id uuid references mod_finance.payment_methods(id) on delete set null,
  bank_account_id uuid references mod_finance.bank_accounts(id) on delete set null,
  cash_entry_id uuid references mod_finance.cash_entries(id) on delete set null,
  amount numeric not null check (amount > 0),
  paid_at date not null default current_date,
  notes text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

alter table mod_finance.installment_payments enable row level security;

drop policy if exists installment_payments_hub_isolation on mod_finance.installment_payments;
create policy installment_payments_hub_isolation
  on mod_finance.installment_payments
  for all
  using (
    hub_company_id in (
      select company_id
      from core.core_user_companies
      where user_id = auth.uid()
    )
    or exists (
      select 1
      from core.profiles
      where user_id = auth.uid()
        and role in ('superadmin', 'admin')
    )
  )
  with check (
    hub_company_id in (
      select company_id
      from core.core_user_companies
      where user_id = auth.uid()
    )
    or exists (
      select 1
      from core.profiles
      where user_id = auth.uid()
        and role in ('superadmin', 'admin')
    )
  );

create or replace view public.vw_mod_finance_installments
with (security_invoker = true)
as
select
  i.*,
  q.quote_number,
  q.customer_id,
  c.name as customer_name,
  greatest(coalesce(i.amount, 0) - coalesce(i.received_amount, 0), 0) as balance_amount
from mod_finance.installments i
left join mod_crm.mod_crm_quotes q on q.id = i.crm_quote_id
left join mod_crm.customers c on c.id = q.customer_id;

create or replace view public.vw_mod_finance_installment_payments
with (security_invoker = true)
as
select
  p.*,
  i.installment_number,
  i.amount as installment_amount,
  q.quote_number,
  c.name as customer_name,
  pm.name as payment_method_name,
  ba.bank_name,
  ba.account_number
from mod_finance.installment_payments p
join mod_finance.installments i on i.id = p.installment_id
left join mod_crm.mod_crm_quotes q on q.id = p.crm_quote_id
left join mod_crm.customers c on c.id = q.customer_id
left join mod_finance.payment_methods pm on pm.id = p.payment_method_id
left join mod_finance.bank_accounts ba on ba.id = p.bank_account_id;

grant select, insert, update, delete on public.vw_mod_finance_installments to authenticated;
grant select, insert, update, delete on public.vw_mod_finance_installment_payments to authenticated;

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
  v_rule record;
  v_parts int := 1;
  v_interval int := 0;
  v_idx int;
  v_total numeric;
  v_part_amount numeric;
  v_running numeric := 0;
  v_amount numeric;
  v_existing int;
  v_due_date date;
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

  v_total := coalesce(v_quote.amount_net, v_quote.amount_total, 0);
  if v_total <= 0 then
    return jsonb_build_object('success', false, 'error', 'Orçamento sem valor financeiro');
  end if;

  select count(*) into v_existing
  from mod_finance.installments
  where crm_quote_id = p_quote_id;

  if v_existing > 0 then
    return jsonb_build_object('success', true, 'created', 0, 'message', 'Parcelas já existentes');
  end if;

  begin
    select * into v_rule
    from mod_finance.payment_rules
    where id = nullif(v_quote.payment_terms, '')::uuid;
  exception when others then
    v_rule := null;
  end;

  if v_rule.id is not null then
    v_parts := greatest(coalesce(v_rule.installments, 1), 1);
    v_interval := greatest(coalesce(v_rule.days_interval, 0), 0);
  else
    v_parts := 1;
    v_interval := 0;
  end if;

  select id into v_order_id
  from mod_production.orders
  where crm_quote_id = p_quote_id
  limit 1;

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
      v_idx,
      v_due_date,
      v_amount,
      v_quote.payment_method_id,
      0,
      0,
      'pending',
      'Parcela gerada automaticamente a partir do orçamento ' || coalesce(v_quote.quote_number, p_quote_id::text),
      v_quote.hub_company_id,
      'MOVEIS_QUOTE:' || p_quote_id::text || ':' || v_idx::text,
      now(),
      now()
    );
  end loop;

  return jsonb_build_object('success', true, 'created', v_parts, 'total', v_total);
end;
$function$;

create or replace function public.register_moveis_installment_payment(
  p_installment_id uuid,
  p_amount numeric,
  p_payment_method_id uuid default null,
  p_bank_account_id uuid default null,
  p_paid_at date default current_date,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, mod_finance, mod_crm
as $function$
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

  insert into mod_finance.cash_entries (
    date,
    type,
    account,
    amount,
    source_ref,
    description,
    payment_method_id,
    bank_account_id,
    customer_supplier_id,
    payment_date,
    status,
    hub_company_id,
    created_at,
    updated_at
  ) values (
    coalesce(p_paid_at, current_date),
    'receita',
    'Recebimento de cliente',
    p_amount,
    'MOVEIS_INSTALLMENT_PAYMENT:' || p_installment_id::text || ':' || gen_random_uuid()::text,
    'Recebimento parcela ' || v_inst.installment_number || ' do orçamento ' || coalesce(v_quote.quote_number, v_quote.id::text),
    coalesce(p_payment_method_id, v_inst.payment_method_id),
    p_bank_account_id,
    v_quote.customer_id,
    coalesce(p_paid_at, current_date),
    'pago',
    v_inst.hub_company_id,
    now(),
    now()
  ) returning id into v_cash_entry_id;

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

grant execute on function public.create_moveis_installments_from_quote(uuid) to authenticated;
grant execute on function public.register_moveis_installment_payment(uuid, numeric, uuid, uuid, date, text) to authenticated;

commit;
