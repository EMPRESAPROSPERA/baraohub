-- Story 8.75 - Torre de controle de encomendas da Barao dos Moveis.
-- Modelo por item, transacional, multi-fornecedor e isolado por empresa.

begin;

create schema if not exists mod_supply;
grant usage on schema mod_supply to authenticated, service_role;

create or replace function mod_supply.fulfillment_touch_updated_at()
returns trigger language plpgsql set search_path = pg_catalog as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function mod_supply.fulfillment_user_has_company(p_company_id uuid)
returns boolean
language sql stable security definer
set search_path = pg_catalog, core
as $$
  select
    exists (
      select 1 from core.core_user_companies uc
      where uc.user_id = auth.uid() and uc.company_id = p_company_id
    )
    or exists (
      select 1 from core.profiles p
      where p.user_id = auth.uid() and p.role::text = 'superadmin'
    );
$$;

create or replace function mod_supply.fulfillment_company_is_moveis(p_company_id uuid)
returns boolean
language sql stable security definer
set search_path = pg_catalog, core
as $$
  select exists (
    select 1
    from core.core_companies company
    where company.id = p_company_id
      and upper(company.code::text) = 'MOVEIS'
  );
$$;

create or replace function mod_supply.fulfillment_user_is_admin()
returns boolean
language sql stable security definer
set search_path = pg_catalog, core
as $$
  select exists (
    select 1
    from core.profiles profile
    where profile.user_id = auth.uid()
      and profile.role::text in ('admin', 'superadmin')
  );
$$;

create table if not exists mod_supply.order_fulfillment_plans (
  id uuid primary key default gen_random_uuid(),
  hub_company_id uuid not null references core.core_companies(id),
  production_order_id uuid not null references mod_production.orders(id) on delete cascade,
  promised_date date,
  status text not null default 'draft'
    check (status in ('draft','active','ready','partially_released','released','cancelled')),
  activated_at timestamptz,
  activation_payment_id uuid references mod_finance.installment_payments(id) on delete set null,
  partial_delivery_authorized_at timestamptz,
  partial_delivery_authorized_by uuid,
  partial_delivery_reason text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint order_fulfillment_plans_order_company_uk unique (production_order_id, hub_company_id),
  constraint order_fulfillment_plans_partial_reason_ck check (
    partial_delivery_authorized_at is null or nullif(btrim(partial_delivery_reason), '') is not null
  )
);

create table if not exists mod_supply.order_fulfillment_requirements (
  id uuid primary key default gen_random_uuid(),
  hub_company_id uuid not null references core.core_companies(id),
  plan_id uuid not null references mod_supply.order_fulfillment_plans(id) on delete cascade,
  production_order_id uuid not null references mod_production.orders(id) on delete cascade,
  order_item_id uuid not null references mod_production.order_items(id) on delete cascade,
  catalog_item_id uuid references mod_stock.catalog_items(id) on delete set null,
  requirement_type text not null
    check (requirement_type in ('stock','internal_production','supplier_order')),
  description text not null,
  quantity_required numeric not null default 1 check (quantity_required > 0),
  quantity_ready numeric not null default 0 check (quantity_ready >= 0),
  unit text not null default 'un',
  responsible_user_id uuid,
  required_date date,
  promised_date date,
  status text not null default 'pending'
    check (status in ('pending','waiting_stock','quoted','ordered','in_production','partially_received','received','inspection_pending','ready','blocked','cancelled')),
  inspection_required boolean not null default false,
  inspection_status text not null default 'not_required'
    check (inspection_status in ('not_required','pending','approved','rejected')),
  inspected_at timestamptz,
  inspected_by uuid,
  inspection_notes text,
  attachments jsonb not null default '[]'::jsonb check (jsonb_typeof(attachments) = 'array'),
  last_follow_up_at timestamptz,
  next_follow_up_at timestamptz,
  notes text,
  blocked_reason text,
  external_source text,
  external_key text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint order_fulfillment_requirements_qty_ck check (quantity_ready <= quantity_required),
  constraint order_fulfillment_requirements_inspection_ck check (
    requirement_type <> 'supplier_order' or inspection_required
  )
);

create table if not exists mod_supply.order_fulfillment_allocations (
  id uuid primary key default gen_random_uuid(),
  hub_company_id uuid not null references core.core_companies(id),
  requirement_id uuid not null references mod_supply.order_fulfillment_requirements(id) on delete cascade,
  supplier_id uuid references mod_supply.suppliers(id) on delete restrict,
  purchase_order_id uuid references mod_supply.purchase_orders(id) on delete set null,
  purchase_order_item_id uuid references mod_supply.purchase_order_items(id) on delete set null,
  quantity_allocated numeric not null check (quantity_allocated > 0),
  quantity_received numeric not null default 0 check (quantity_received >= 0),
  unit_cost numeric check (unit_cost is null or unit_cost >= 0),
  expected_date date,
  status text not null default 'pending'
    check (status in ('pending','quoted','approved','ordered','partially_received','received','cancelled')),
  financial_entry_id uuid references mod_finance.cash_entries(id) on delete set null,
  ap_status text not null default 'not_created'
    check (ap_status in ('not_created','forecast','effective','cancelled')),
  financial_document jsonb,
  financial_effective_at timestamptz,
  notes text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint order_fulfillment_allocations_qty_ck check (quantity_received <= quantity_allocated)
);

create table if not exists mod_supply.order_fulfillment_events (
  id uuid primary key default gen_random_uuid(),
  hub_company_id uuid not null references core.core_companies(id),
  plan_id uuid not null references mod_supply.order_fulfillment_plans(id) on delete cascade,
  requirement_id uuid references mod_supply.order_fulfillment_requirements(id) on delete cascade,
  allocation_id uuid references mod_supply.order_fulfillment_allocations(id) on delete cascade,
  event_type text not null,
  previous_status text,
  new_status text,
  notes text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists mod_supply.order_stock_reservations (
  id uuid primary key default gen_random_uuid(),
  hub_company_id uuid not null references core.core_companies(id),
  plan_id uuid not null references mod_supply.order_fulfillment_plans(id) on delete cascade,
  requirement_id uuid not null references mod_supply.order_fulfillment_requirements(id) on delete cascade,
  catalog_item_id uuid not null references mod_stock.catalog_items(id) on delete restrict,
  quantity numeric not null check (quantity > 0),
  status text not null default 'active' check (status in ('active','consumed','released','cancelled')),
  activation_payment_id uuid references mod_finance.installment_payments(id) on delete set null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint order_stock_reservations_requirement_uk unique (requirement_id)
);

create unique index if not exists ux_order_fulfillment_requirements_external
  on mod_supply.order_fulfillment_requirements (hub_company_id, external_source, external_key)
  where external_source is not null and external_key is not null and deleted_at is null;
create unique index if not exists ux_order_fulfillment_allocations_po_item
  on mod_supply.order_fulfillment_allocations (requirement_id, purchase_order_item_id)
  where purchase_order_item_id is not null and deleted_at is null;
create index if not exists idx_fulfillment_plans_company_status
  on mod_supply.order_fulfillment_plans (hub_company_id, status, promised_date) where deleted_at is null;
create index if not exists idx_fulfillment_requirements_daily
  on mod_supply.order_fulfillment_requirements (hub_company_id, status, next_follow_up_at, promised_date) where deleted_at is null;
create index if not exists idx_fulfillment_requirements_order_item
  on mod_supply.order_fulfillment_requirements (order_item_id) where deleted_at is null;
create index if not exists idx_fulfillment_allocations_supplier_eta
  on mod_supply.order_fulfillment_allocations (hub_company_id, supplier_id, expected_date, status) where deleted_at is null;
create index if not exists idx_fulfillment_events_requirement_created
  on mod_supply.order_fulfillment_events (requirement_id, created_at desc);
create index if not exists idx_stock_reservations_catalog_active
  on mod_supply.order_stock_reservations (hub_company_id, catalog_item_id) where status = 'active';

drop trigger if exists trg_fulfillment_plans_touch on mod_supply.order_fulfillment_plans;
create trigger trg_fulfillment_plans_touch before update on mod_supply.order_fulfillment_plans
for each row execute function mod_supply.fulfillment_touch_updated_at();
drop trigger if exists trg_fulfillment_requirements_touch on mod_supply.order_fulfillment_requirements;
create trigger trg_fulfillment_requirements_touch before update on mod_supply.order_fulfillment_requirements
for each row execute function mod_supply.fulfillment_touch_updated_at();
drop trigger if exists trg_fulfillment_allocations_touch on mod_supply.order_fulfillment_allocations;
create trigger trg_fulfillment_allocations_touch before update on mod_supply.order_fulfillment_allocations
for each row execute function mod_supply.fulfillment_touch_updated_at();
drop trigger if exists trg_stock_reservations_touch on mod_supply.order_stock_reservations;
create trigger trg_stock_reservations_touch before update on mod_supply.order_stock_reservations
for each row execute function mod_supply.fulfillment_touch_updated_at();

alter table mod_supply.order_fulfillment_plans enable row level security;
alter table mod_supply.order_fulfillment_requirements enable row level security;
alter table mod_supply.order_fulfillment_allocations enable row level security;
alter table mod_supply.order_fulfillment_events enable row level security;
alter table mod_supply.order_stock_reservations enable row level security;

do $$
declare v_table text;
begin
  foreach v_table in array array[
    'order_fulfillment_plans','order_fulfillment_requirements','order_fulfillment_allocations',
    'order_fulfillment_events','order_stock_reservations'
  ] loop
    execute format('drop policy if exists fulfillment_company_isolation on mod_supply.%I', v_table);
    execute format('drop policy if exists fulfillment_company_select on mod_supply.%I', v_table);
    execute format(
      'create policy fulfillment_company_select on mod_supply.%I for select to authenticated using (mod_supply.fulfillment_company_is_moveis(hub_company_id) and mod_supply.fulfillment_user_has_company(hub_company_id))',
      v_table
    );
  end loop;
end $$;

revoke insert, update, delete on mod_supply.order_fulfillment_plans from authenticated;
revoke insert, update, delete on mod_supply.order_fulfillment_requirements from authenticated;
revoke insert, update, delete on mod_supply.order_fulfillment_allocations from authenticated;
revoke insert, update, delete on mod_supply.order_fulfillment_events from authenticated;
revoke insert, update, delete on mod_supply.order_stock_reservations from authenticated;
grant select on mod_supply.order_fulfillment_plans to authenticated;
grant select on mod_supply.order_fulfillment_requirements to authenticated;
grant select on mod_supply.order_fulfillment_allocations to authenticated;
grant select on mod_supply.order_fulfillment_events, mod_supply.order_stock_reservations to authenticated;

create or replace function mod_supply.validate_fulfillment_plan()
returns trigger language plpgsql security definer
set search_path = pg_catalog, mod_supply, mod_production
as $$
begin
  if not mod_supply.fulfillment_company_is_moveis(new.hub_company_id) then
    raise exception 'Fluxo de encomendas exclusivo de empresas do nicho MOVEIS';
  end if;
  if not exists (
    select 1 from mod_production.orders production_order
    where production_order.id = new.production_order_id
      and production_order.hub_company_id = new.hub_company_id
  ) then
    raise exception 'Pedido de producao nao pertence a empresa do plano';
  end if;
  if tg_op = 'UPDATE' and (
    new.hub_company_id is distinct from old.hub_company_id
    or new.production_order_id is distinct from old.production_order_id
  ) then
    raise exception 'Empresa e pedido do plano sao imutaveis';
  end if;
  if tg_op = 'UPDATE'
     and (new.partial_delivery_authorized_at, new.partial_delivery_authorized_by, new.partial_delivery_reason)
         is distinct from
         (old.partial_delivery_authorized_at, old.partial_delivery_authorized_by, old.partial_delivery_reason)
     and not mod_supply.fulfillment_user_is_admin() then
    raise exception 'Somente admin ou superadmin pode autorizar entrega parcial';
  end if;
  return new;
end;
$$;

create or replace function mod_supply.validate_fulfillment_requirement()
returns trigger language plpgsql security definer
set search_path = pg_catalog, mod_supply, mod_production
as $$
declare v_received numeric := 0;
begin
  if not mod_supply.fulfillment_company_is_moveis(new.hub_company_id) then
    raise exception 'Fluxo de encomendas exclusivo de empresas do nicho MOVEIS';
  end if;
  if not exists (
    select 1
    from mod_supply.order_fulfillment_plans plan
    join mod_production.order_items item on item.id = new.order_item_id
    where plan.id = new.plan_id
      and plan.hub_company_id = new.hub_company_id
      and plan.production_order_id = new.production_order_id
      and item.production_order_id = new.production_order_id
      and item.hub_company_id = new.hub_company_id
  ) then
    raise exception 'Plano, pedido e item da necessidade sao inconsistentes';
  end if;
  if tg_op = 'UPDATE' and (
    new.hub_company_id is distinct from old.hub_company_id
    or new.plan_id is distinct from old.plan_id
    or new.production_order_id is distinct from old.production_order_id
    or new.order_item_id is distinct from old.order_item_id
    or new.requirement_type is distinct from old.requirement_type
    or new.catalog_item_id is distinct from old.catalog_item_id
  ) then
    raise exception 'Vinculos da necessidade sao imutaveis';
  end if;
  if tg_op='UPDATE' and new.quantity_required is distinct from old.quantity_required and (
    exists (select 1 from mod_supply.order_fulfillment_allocations allocation where allocation.requirement_id=old.id and allocation.deleted_at is null)
    or exists (select 1 from mod_supply.order_stock_reservations reservation where reservation.requirement_id=old.id)
  ) then
    raise exception 'Quantidade nao pode mudar depois de alocacao ou reserva';
  end if;
  if new.requirement_type='stock' and (
    new.catalog_item_id is null or not exists (
      select 1 from mod_stock.catalog_items catalog
      where catalog.id=new.catalog_item_id and catalog.hub_company_id=new.hub_company_id
    )
  ) then
    raise exception 'Necessidade de estoque exige item de catalogo da mesma empresa';
  end if;
  if new.requirement_type = 'supplier_order' then
    if not new.inspection_required then
      raise exception 'Encomenda de fornecedor exige inspecao';
    end if;
    select coalesce(sum(allocation.quantity_received), 0)
      into v_received
    from mod_supply.order_fulfillment_allocations allocation
    where allocation.requirement_id = new.id
      and allocation.deleted_at is null
      and allocation.status <> 'cancelled';
    if new.inspection_status = 'approved' and v_received < new.quantity_required then
      raise exception 'Inspecao nao pode ser aprovada antes do recebimento total';
    end if;
    if new.status = 'ready' and not (
      v_received >= new.quantity_required
      and new.quantity_ready >= new.quantity_required
      and new.inspection_status = 'approved'
    ) then
      raise exception 'Encomenda so fica pronta apos recebimento total e inspecao aprovada';
    end if;
  elsif new.status = 'ready' and new.quantity_ready < new.quantity_required then
    raise exception 'Necessidade so fica pronta com quantidade total disponivel';
  end if;
  return new;
end;
$$;

create or replace function mod_supply.validate_fulfillment_allocation()
returns trigger language plpgsql security definer
set search_path = pg_catalog, mod_supply
as $$
declare v_required numeric;
begin
  if not mod_supply.fulfillment_company_is_moveis(new.hub_company_id) then
    raise exception 'Fluxo de encomendas exclusivo de empresas do nicho MOVEIS';
  end if;
  select requirement.quantity_required into v_required
  from mod_supply.order_fulfillment_requirements requirement
  where requirement.id = new.requirement_id
    and requirement.hub_company_id = new.hub_company_id
    and requirement.requirement_type = 'supplier_order'
    and requirement.deleted_at is null;
  if not found then
    raise exception 'Alocacao exige encomenda de fornecedor da mesma empresa';
  end if;
  if tg_op = 'UPDATE' and (
    new.hub_company_id is distinct from old.hub_company_id
    or new.requirement_id is distinct from old.requirement_id
    or new.quantity_received < old.quantity_received
  ) then
    raise exception 'Vinculos e quantidade recebida acumulada sao imutaveis';
  end if;
  if tg_op='UPDATE' and old.ap_status='effective' and (
    new.supplier_id is distinct from old.supplier_id
    or new.purchase_order_id is distinct from old.purchase_order_id
    or new.purchase_order_item_id is distinct from old.purchase_order_item_id
    or new.quantity_allocated is distinct from old.quantity_allocated
    or new.unit_cost is distinct from old.unit_cost
  ) then
    raise exception 'Alocacao financeira efetivada nao pode ter custo ou vinculos alterados';
  end if;
  if new.status = 'received' and new.quantity_received < new.quantity_allocated then
    raise exception 'Alocacao recebida exige quantidade integral';
  end if;
  if new.status = 'partially_received' and not (
    new.quantity_received > 0 and new.quantity_received < new.quantity_allocated
  ) then
    raise exception 'Status de recebimento parcial inconsistente';
  end if;
  if new.status='cancelled' and new.quantity_received>0 then
    raise exception 'Alocacao com recebimento nao pode ser cancelada';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_validate_fulfillment_plan on mod_supply.order_fulfillment_plans;
create trigger trg_validate_fulfillment_plan before insert or update on mod_supply.order_fulfillment_plans
for each row execute function mod_supply.validate_fulfillment_plan();
drop trigger if exists trg_validate_fulfillment_requirement on mod_supply.order_fulfillment_requirements;
create trigger trg_validate_fulfillment_requirement before insert or update on mod_supply.order_fulfillment_requirements
for each row execute function mod_supply.validate_fulfillment_requirement();
drop trigger if exists trg_validate_fulfillment_allocation on mod_supply.order_fulfillment_allocations;
create trigger trg_validate_fulfillment_allocation before insert or update on mod_supply.order_fulfillment_allocations
for each row execute function mod_supply.validate_fulfillment_allocation();

create or replace function mod_supply.refresh_fulfillment_state(p_requirement_id uuid)
returns void language plpgsql security definer
set search_path = pg_catalog, mod_supply
as $$
declare v_req mod_supply.order_fulfillment_requirements%rowtype;
declare v_received numeric;
declare v_ready boolean;
begin
  select * into v_req from mod_supply.order_fulfillment_requirements where id = p_requirement_id for update;
  if not found then return; end if;

  if v_req.requirement_type = 'supplier_order' then
    select least(v_req.quantity_required, coalesce(sum(a.quantity_received), 0))
      into v_received
    from mod_supply.order_fulfillment_allocations a
    where a.requirement_id = p_requirement_id and a.deleted_at is null and a.status <> 'cancelled';
    v_ready := v_received >= v_req.quantity_required and v_req.inspection_status = 'approved';
    update mod_supply.order_fulfillment_requirements set
      quantity_ready = v_received,
      status = case
        when v_ready then 'ready'
        when v_received >= quantity_required then 'inspection_pending'
        when v_received > 0 then 'partially_received'
        else status
      end
    where id = p_requirement_id;
  end if;

  update mod_supply.order_fulfillment_plans p set status = case
    when not exists (
      select 1 from mod_supply.order_fulfillment_requirements r
      where r.plan_id = p.id and r.deleted_at is null and r.status <> 'cancelled'
        and not (
          r.status = 'ready'
          and r.quantity_ready >= r.quantity_required
          and (r.requirement_type <> 'supplier_order' or r.inspection_status = 'approved')
        )
    ) and exists (
      select 1 from mod_supply.order_fulfillment_requirements r
      where r.plan_id = p.id and r.deleted_at is null and r.status <> 'cancelled'
    ) then 'ready'
    when p.status = 'draft' then 'draft'
    else 'active'
  end
  where p.id = v_req.plan_id and p.status not in ('released','cancelled','partially_released');
end;
$$;

create or replace function public.upsert_moveis_fulfillment_requirement(p_payload jsonb)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, mod_supply, mod_production, mod_stock
as $$
declare v_item mod_production.order_items%rowtype;
declare v_plan mod_supply.order_fulfillment_plans%rowtype;
declare v_req mod_supply.order_fulfillment_requirements%rowtype;
declare v_existing mod_supply.order_fulfillment_requirements%rowtype;
declare v_id uuid := nullif(p_payload->>'id','')::uuid;
declare v_type text := coalesce(nullif(p_payload->>'requirement_type',''), 'supplier_order');
declare v_requested_status text;
declare v_stock numeric;
declare v_reservation_id uuid;
begin
  select * into v_item from mod_production.order_items
  where id = nullif(p_payload->>'order_item_id','')::uuid;
  if not found then raise exception 'Item do pedido nao encontrado'; end if;
  if not mod_supply.fulfillment_company_is_moveis(v_item.hub_company_id) then raise exception 'Fluxo exclusivo do nicho MOVEIS'; end if;
  if not mod_supply.fulfillment_user_has_company(v_item.hub_company_id) then raise exception 'Acesso negado'; end if;
  if v_type not in ('stock','internal_production','supplier_order') then raise exception 'Tipo de necessidade invalido'; end if;

  select * into v_plan
  from mod_supply.order_fulfillment_plans plan
  where plan.hub_company_id = v_item.hub_company_id
    and plan.production_order_id = v_item.production_order_id
    and plan.deleted_at is null
    and plan.activated_at is not null
    and plan.status <> 'draft'
  for update;
  if not found then raise exception 'Plano ainda nao foi ativado pelo pagamento do sinal'; end if;
  if v_id is null and v_plan.status not in ('active','ready') then
    raise exception 'Novas necessidades so podem ser incluidas em plano ativo';
  end if;

  if v_id is null then
    insert into mod_supply.order_fulfillment_requirements (
      hub_company_id, plan_id, production_order_id, order_item_id, catalog_item_id,
      requirement_type, description, quantity_required, unit, responsible_user_id,
      required_date, promised_date, status, inspection_required, inspection_status, next_follow_up_at, notes
    ) values (
      v_item.hub_company_id, v_plan.id, v_item.production_order_id, v_item.id,
      nullif(p_payload->>'catalog_item_id','')::uuid, v_type,
      coalesce(nullif(p_payload->>'description',''), v_item.product_name),
      coalesce(nullif(p_payload->>'quantity_required','')::numeric, v_item.quantity, 1),
      coalesce(nullif(p_payload->>'unit',''), 'un'), nullif(p_payload->>'responsible_user_id','')::uuid,
      nullif(p_payload->>'required_date','')::date, nullif(p_payload->>'promised_date','')::date,
      case when v_type='stock' then 'waiting_stock' when v_type='internal_production' then 'in_production' else 'pending' end,
      v_type = 'supplier_order',
      case when v_type = 'supplier_order' then 'pending' else 'not_required' end,
      nullif(p_payload->>'next_follow_up_at','')::timestamptz,
      p_payload->>'notes'
    ) returning * into v_req;
  else
    select * into v_existing
    from mod_supply.order_fulfillment_requirements
    where id = v_id and hub_company_id = v_item.hub_company_id and deleted_at is null
    for update;
    if not found then raise exception 'Necessidade nao encontrada nesta empresa'; end if;
    if v_type <> v_existing.requirement_type then raise exception 'Tipo da necessidade e imutavel'; end if;
    v_requested_status := coalesce(nullif(p_payload->>'status',''), v_existing.status);
    if v_requested_status not in ('pending','waiting_stock','quoted','ordered','in_production','blocked','cancelled') then
      raise exception 'Status protegido; use a RPC operacional correspondente';
    end if;
    if v_requested_status = 'cancelled' and v_existing.requirement_type = 'stock' then
      perform 1 from mod_stock.catalog_items catalog
      where catalog.id = v_existing.catalog_item_id for update;
      update mod_stock.catalog_items catalog set
        stock_quantity = coalesce(catalog.stock_quantity,0) + reservation.quantity,
        updated_at = now()
      from mod_supply.order_stock_reservations reservation
      where reservation.requirement_id = v_existing.id
        and reservation.catalog_item_id = catalog.id
        and reservation.status = 'active';
      update mod_supply.order_stock_reservations
      set status = 'released', updated_at = now()
      where requirement_id = v_existing.id and status = 'active';
    end if;
    update mod_supply.order_fulfillment_requirements set
      requirement_type = v_type,
      description = coalesce(nullif(p_payload->>'description',''), description),
      quantity_required = coalesce(nullif(p_payload->>'quantity_required','')::numeric, quantity_required),
      unit = coalesce(nullif(p_payload->>'unit',''), unit),
      responsible_user_id = coalesce(nullif(p_payload->>'responsible_user_id','')::uuid, responsible_user_id),
      required_date = coalesce(nullif(p_payload->>'required_date','')::date, required_date),
      promised_date = coalesce(nullif(p_payload->>'promised_date','')::date, promised_date),
      next_follow_up_at = coalesce(nullif(p_payload->>'next_follow_up_at','')::timestamptz, next_follow_up_at),
      status = v_requested_status,
      inspection_required = v_type = 'supplier_order',
      inspection_status = case when v_type = 'supplier_order' and inspection_status = 'not_required' then 'pending' when v_type <> 'supplier_order' then 'not_required' else inspection_status end,
      notes = coalesce(p_payload->>'notes', notes)
    where id = v_id and hub_company_id = v_item.hub_company_id returning * into v_req;
  end if;

  if v_req.requirement_type='stock' and v_req.catalog_item_id is not null and v_req.status<>'cancelled'
     and not exists (select 1 from mod_supply.order_stock_reservations where requirement_id=v_req.id) then
    select catalog.stock_quantity into v_stock
    from mod_stock.catalog_items catalog
    where catalog.id=v_req.catalog_item_id and catalog.hub_company_id=v_req.hub_company_id
    for update;
    if found and coalesce(v_stock,0)>=v_req.quantity_required then
      insert into mod_supply.order_stock_reservations (
        hub_company_id,plan_id,requirement_id,catalog_item_id,quantity,activation_payment_id
      ) values (
        v_req.hub_company_id,v_req.plan_id,v_req.id,v_req.catalog_item_id,v_req.quantity_required,v_plan.activation_payment_id
      ) on conflict (requirement_id) do nothing returning id into v_reservation_id;
      if v_reservation_id is not null then
        update mod_stock.catalog_items set stock_quantity=stock_quantity-v_req.quantity_required,updated_at=now()
        where id=v_req.catalog_item_id and hub_company_id=v_req.hub_company_id and stock_quantity>=v_req.quantity_required;
        if not found then raise exception 'Estoque ficou indisponivel durante a reserva'; end if;
        update mod_supply.order_fulfillment_requirements set quantity_ready=quantity_required,status='ready'
        where id=v_req.id returning * into v_req;
      end if;
    end if;
  end if;

  insert into mod_supply.order_fulfillment_events (hub_company_id, plan_id, requirement_id, event_type, new_status, metadata)
  values (v_req.hub_company_id, v_req.plan_id, v_req.id, case when v_id is null then 'requirement_created' else 'requirement_updated' end, v_req.status, p_payload);
  return jsonb_build_object('success', true, 'id', v_req.id, 'plan_id', v_req.plan_id);
end;
$$;

create or replace function public.complete_moveis_internal_requirement(p_requirement_id uuid)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, mod_supply
as $$
declare v_req mod_supply.order_fulfillment_requirements%rowtype;
declare v_previous_status text;
begin
  select * into v_req from mod_supply.order_fulfillment_requirements
  where id=p_requirement_id and deleted_at is null for update;
  if not found or not mod_supply.fulfillment_company_is_moveis(v_req.hub_company_id)
     or not mod_supply.fulfillment_user_has_company(v_req.hub_company_id) then
    raise exception 'Necessidade inexistente ou acesso negado';
  end if;
  if v_req.requirement_type<>'internal_production' then
    raise exception 'RPC exclusiva de producao interna';
  end if;
  v_previous_status:=v_req.status;
  update mod_supply.order_fulfillment_requirements set
    quantity_ready=quantity_required,status='ready',blocked_reason=null
  where id=v_req.id returning * into v_req;
  insert into mod_supply.order_fulfillment_events (
    hub_company_id,plan_id,requirement_id,event_type,previous_status,new_status,metadata
  ) values (
    v_req.hub_company_id,v_req.plan_id,v_req.id,'internal_production_completed',v_previous_status,'ready',
    jsonb_build_object('quantity_ready',v_req.quantity_ready)
  );
  perform mod_supply.refresh_fulfillment_state(v_req.id);
  return jsonb_build_object('success',true,'requirement_id',v_req.id,'status','ready');
end;
$$;

create or replace function mod_supply.ensure_fulfillment_ap_forecast(p_allocation_id uuid)
returns uuid language plpgsql security definer
set search_path = pg_catalog, mod_supply, mod_finance
as $$
declare v_alloc mod_supply.order_fulfillment_allocations%rowtype;
declare v_description text;
declare v_entry_id uuid;
begin
  select allocation.* into v_alloc
  from mod_supply.order_fulfillment_allocations allocation
  where allocation.id=p_allocation_id and allocation.deleted_at is null
  for update of allocation;
  if not found then return null; end if;
  select requirement.description into v_description
  from mod_supply.order_fulfillment_requirements requirement
  where requirement.id=v_alloc.requirement_id;
  if not mod_supply.fulfillment_company_is_moveis(v_alloc.hub_company_id)
     or v_alloc.status='cancelled'
     or v_alloc.ap_status='cancelled'
     or v_alloc.purchase_order_id is null
     or coalesce(v_alloc.unit_cost,0)<=0
     or not exists (
       select 1 from mod_supply.purchase_orders purchase_order
       where purchase_order.id=v_alloc.purchase_order_id
         and purchase_order.hub_company_id=v_alloc.hub_company_id
         and purchase_order.status in ('approved','confirmed')
     ) then return null;
  end if;

  insert into mod_finance.cash_entries as cash_entry (
    hub_company_id,date,type,account,amount,source_ref,description,
    customer_supplier_id,payment_date,status,created_at,updated_at
  ) values (
    v_alloc.hub_company_id,coalesce(v_alloc.expected_date,current_date),'despesa','Fornecedores',
    v_alloc.unit_cost*v_alloc.quantity_allocated,
    'MOVEIS_FULFILLMENT_ALLOCATION:'||v_alloc.id::text,
    'Previsao de compra - '||v_description,v_alloc.supplier_id,v_alloc.expected_date,
    'pendente',now(),now()
  ) on conflict (hub_company_id,source_ref) do update set
    amount=case when v_alloc.ap_status='effective' then cash_entry.amount else excluded.amount end,
    date=case when v_alloc.ap_status='effective' then cash_entry.date else excluded.date end,
    description=case when v_alloc.ap_status='effective' then cash_entry.description else excluded.description end,
    customer_supplier_id=case when v_alloc.ap_status='effective' then cash_entry.customer_supplier_id else excluded.customer_supplier_id end,
    payment_date=case when v_alloc.ap_status='effective' then cash_entry.payment_date else excluded.payment_date end,
    updated_at=now()
  returning id into v_entry_id;

  update mod_supply.order_fulfillment_allocations set
    financial_entry_id=v_entry_id,
    ap_status=case when ap_status='effective' then 'effective' else 'forecast' end,
    status=case when status in ('pending','quoted') then 'approved' else status end
  where id=v_alloc.id;
  if v_alloc.ap_status='not_created' then
    insert into mod_supply.order_fulfillment_events (
      hub_company_id,plan_id,requirement_id,allocation_id,event_type,new_status,metadata
    ) select
      v_alloc.hub_company_id,requirement.plan_id,requirement.id,v_alloc.id,
      'purchase_ap_forecast_created','forecast',jsonb_build_object('financial_entry_id',v_entry_id)
    from mod_supply.order_fulfillment_requirements requirement
    where requirement.id=v_alloc.requirement_id;
  end if;
  return v_entry_id;
end;
$$;

create or replace function public.upsert_moveis_fulfillment_allocation(p_payload jsonb)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, mod_supply
as $$
declare v_req mod_supply.order_fulfillment_requirements%rowtype;
declare v_row mod_supply.order_fulfillment_allocations%rowtype;
declare v_id uuid := nullif(p_payload->>'id','')::uuid;
declare v_requested_status text;
declare v_existing_status text;
declare v_status_was_provided boolean := p_payload ? 'status';
begin
  select * into v_req from mod_supply.order_fulfillment_requirements
  where id = nullif(p_payload->>'requirement_id','')::uuid and deleted_at is null;
  if not found or not mod_supply.fulfillment_company_is_moveis(v_req.hub_company_id)
     or not mod_supply.fulfillment_user_has_company(v_req.hub_company_id) then raise exception 'Necessidade inexistente ou acesso negado'; end if;
  if v_req.requirement_type <> 'supplier_order' then raise exception 'Alocacao de fornecedor exige necessidade supplier_order'; end if;
  if v_id is not null then
    select allocation.status into v_existing_status
    from mod_supply.order_fulfillment_allocations allocation
    where allocation.id = v_id and allocation.requirement_id = v_req.id and allocation.deleted_at is null;
    if not found then raise exception 'Alocacao nao encontrada'; end if;
    if v_status_was_provided then
      v_requested_status:=nullif(p_payload->>'status','');
      if v_requested_status is null then raise exception 'Status explicito nao pode ser vazio'; end if;
    else
      -- Protected states may be preserved while editing ETA/cost, but can only
      -- be reached through their dedicated receipt/financial RPCs.
      v_requested_status:=v_existing_status;
    end if;
  else
    v_requested_status:=coalesce(nullif(p_payload->>'status',''),'pending');
  end if;
  if (v_id is null or v_status_was_provided)
     and v_requested_status not in ('pending','quoted','approved','ordered','cancelled') then
    raise exception 'Status de recebimento e protegido; use a RPC de recebimento';
  end if;

  if v_id is null then
    insert into mod_supply.order_fulfillment_allocations (
      hub_company_id, requirement_id, supplier_id, purchase_order_id, purchase_order_item_id,
      quantity_allocated, unit_cost, expected_date, status, notes
    ) values (
      v_req.hub_company_id, v_req.id, nullif(p_payload->>'supplier_id','')::uuid,
      nullif(p_payload->>'purchase_order_id','')::uuid, nullif(p_payload->>'purchase_order_item_id','')::uuid,
      coalesce(nullif(p_payload->>'quantity_allocated','')::numeric, v_req.quantity_required),
      nullif(p_payload->>'unit_cost','')::numeric, nullif(p_payload->>'expected_date','')::date,
      v_requested_status, p_payload->>'notes'
    ) returning * into v_row;
  else
    update mod_supply.order_fulfillment_allocations set
      supplier_id = coalesce(nullif(p_payload->>'supplier_id','')::uuid, supplier_id),
      purchase_order_id = coalesce(nullif(p_payload->>'purchase_order_id','')::uuid, purchase_order_id),
      purchase_order_item_id = coalesce(nullif(p_payload->>'purchase_order_item_id','')::uuid, purchase_order_item_id),
      quantity_allocated = coalesce(nullif(p_payload->>'quantity_allocated','')::numeric, quantity_allocated),
      unit_cost = coalesce(nullif(p_payload->>'unit_cost','')::numeric, unit_cost),
      expected_date = coalesce(nullif(p_payload->>'expected_date','')::date, expected_date),
      status = v_requested_status, notes = coalesce(p_payload->>'notes', notes)
    where id = v_id and requirement_id = v_req.id returning * into v_row;
    if not found then raise exception 'Alocacao nao encontrada'; end if;
  end if;
  if v_row.supplier_id is not null and not exists (
    select 1 from mod_supply.suppliers s
    where s.id=v_row.supplier_id and s.hub_company_id=v_req.hub_company_id
  ) then raise exception 'Fornecedor nao pertence a empresa da necessidade'; end if;
  if v_row.purchase_order_id is not null and not exists (
    select 1 from mod_supply.purchase_orders po
    where po.id=v_row.purchase_order_id and po.hub_company_id=v_req.hub_company_id
  ) then raise exception 'Pedido de compra nao pertence a empresa da necessidade'; end if;
  if v_row.purchase_order_item_id is not null and not exists (
    select 1 from mod_supply.purchase_order_items poi
    join mod_supply.purchase_orders po on po.id=poi.purchase_order_id
    where poi.id=v_row.purchase_order_item_id and po.hub_company_id=v_req.hub_company_id
      and (v_row.purchase_order_id is null or po.id=v_row.purchase_order_id)
  ) then raise exception 'Item de compra nao pertence ao pedido/empresa da necessidade'; end if;
  if (
    select coalesce(sum(a.quantity_allocated),0) from mod_supply.order_fulfillment_allocations a
    where a.requirement_id=v_req.id and a.deleted_at is null and a.status<>'cancelled'
  ) > v_req.quantity_required then raise exception 'Soma das alocacoes excede a quantidade da necessidade'; end if;
  perform mod_supply.ensure_fulfillment_ap_forecast(v_row.id);
  select * into v_row from mod_supply.order_fulfillment_allocations where id=v_row.id;
  insert into mod_supply.order_fulfillment_events (hub_company_id, plan_id, requirement_id, allocation_id, event_type, new_status, metadata)
  values (v_req.hub_company_id, v_req.plan_id, v_req.id, v_row.id, 'allocation_upserted', v_row.status, p_payload);
  return jsonb_build_object('success', true, 'id', v_row.id);
end;
$$;

create or replace function public.record_moveis_fulfillment_event(
  p_requirement_id uuid, p_event_type text, p_notes text default null, p_metadata jsonb default '{}'::jsonb
) returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, mod_supply
as $$
declare v_req mod_supply.order_fulfillment_requirements%rowtype;
declare v_event_id uuid;
begin
  select * into v_req from mod_supply.order_fulfillment_requirements where id = p_requirement_id and deleted_at is null for update;
  if not found or not mod_supply.fulfillment_company_is_moveis(v_req.hub_company_id)
     or not mod_supply.fulfillment_user_has_company(v_req.hub_company_id) then raise exception 'Necessidade inexistente ou acesso negado'; end if;
  if p_event_type not in ('follow_up','note','supplier_contact','eta_update') then
    raise exception 'Tipo de evento manual nao permitido';
  end if;
  if coalesce(p_metadata,'{}'::jsonb) ?| array['new_status','status','inspection_status','quantity_ready'] then
    raise exception 'Evento manual nao pode alterar estado protegido';
  end if;
  update mod_supply.order_fulfillment_requirements set
    last_follow_up_at = now(),
    next_follow_up_at = coalesce(nullif(p_metadata->>'next_follow_up_at','')::timestamptz, next_follow_up_at),
    notes = coalesce(p_notes, notes)
  where id = p_requirement_id;
  insert into mod_supply.order_fulfillment_events (hub_company_id, plan_id, requirement_id, event_type, previous_status, new_status, notes, metadata)
  values (v_req.hub_company_id, v_req.plan_id, v_req.id, p_event_type, v_req.status, v_req.status, p_notes, coalesce(p_metadata,'{}'))
  returning id into v_event_id;
  perform mod_supply.refresh_fulfillment_state(p_requirement_id);
  return jsonb_build_object('success', true, 'event_id', v_event_id);
end;
$$;

create or replace function public.record_moveis_fulfillment_receipt(
  p_allocation_id uuid, p_quantity numeric, p_document jsonb default null
) returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, mod_supply, mod_finance
as $$
declare v_alloc mod_supply.order_fulfillment_allocations%rowtype;
declare v_req mod_supply.order_fulfillment_requirements%rowtype;
declare v_new_qty numeric;
declare v_entry_id uuid;
declare v_document_ref text := nullif(btrim(p_document->>'reference'),'');
begin
  if p_quantity is null or p_quantity <= 0 then raise exception 'Quantidade recebida invalida'; end if;
  select * into v_alloc from mod_supply.order_fulfillment_allocations where id = p_allocation_id and deleted_at is null for update;
  if not found or not mod_supply.fulfillment_company_is_moveis(v_alloc.hub_company_id)
     or not mod_supply.fulfillment_user_has_company(v_alloc.hub_company_id) then raise exception 'Alocacao inexistente ou acesso negado'; end if;
  if p_document is not null and p_document <> '{}'::jsonb and v_document_ref is null then
    raise exception 'Documento financeiro exige referencia';
  end if;
  if v_document_ref is not null and coalesce(v_alloc.unit_cost,0)<=0 then
    raise exception 'Custo unitario e obrigatorio para efetivar a conta a pagar';
  end if;
  select * into v_req from mod_supply.order_fulfillment_requirements where id = v_alloc.requirement_id;
  v_new_qty := v_alloc.quantity_received + p_quantity;
  if v_new_qty > v_alloc.quantity_allocated then raise exception 'Recebimento excede quantidade alocada'; end if;
  update mod_supply.order_fulfillment_allocations set
    quantity_received = v_new_qty,
    status = case when v_new_qty >= quantity_allocated then 'received' else 'partially_received' end,
    financial_document = coalesce(p_document, financial_document)
  where id = p_allocation_id returning * into v_alloc;
  if v_document_ref is not null then
    insert into mod_finance.cash_entries (
      hub_company_id,date,type,account,amount,source_ref,description,
      customer_supplier_id,payment_date,status,document_number,created_at,updated_at
    ) values (
      v_alloc.hub_company_id,coalesce(v_alloc.expected_date,current_date),'despesa','Fornecedores',
      coalesce(v_alloc.unit_cost,0)*v_alloc.quantity_allocated,
      'MOVEIS_FULFILLMENT_ALLOCATION:'||v_alloc.id::text,
      'Compra efetiva - '||v_req.description,v_alloc.supplier_id,v_alloc.expected_date,
      'pendente',v_document_ref,now(),now()
    ) on conflict (hub_company_id,source_ref) do update set
      amount=excluded.amount,date=excluded.date,description=excluded.description,
      customer_supplier_id=excluded.customer_supplier_id,payment_date=excluded.payment_date,
      document_number=excluded.document_number,updated_at=now()
    returning id into v_entry_id;
    update mod_supply.order_fulfillment_allocations set
      financial_entry_id=v_entry_id,ap_status='effective',financial_effective_at=now()
    where id=v_alloc.id returning * into v_alloc;
  end if;
  insert into mod_supply.order_fulfillment_events (hub_company_id, plan_id, requirement_id, allocation_id, event_type, previous_status, new_status, metadata)
  values (v_alloc.hub_company_id, v_req.plan_id, v_req.id, v_alloc.id, 'receipt_recorded', null, v_alloc.status,
    jsonb_build_object('quantity',p_quantity,'total_received',v_new_qty,'document',p_document));
  perform mod_supply.refresh_fulfillment_state(v_req.id);
  return jsonb_build_object('success',true,'allocation_id',v_alloc.id,'quantity_received',v_new_qty,'status',v_alloc.status);
end;
$$;

create or replace function public.inspect_moveis_fulfillment_requirement(
  p_requirement_id uuid, p_approved boolean, p_notes text default null, p_attachments jsonb default '[]'::jsonb
) returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, mod_supply
as $$
declare v_req mod_supply.order_fulfillment_requirements%rowtype;
begin
  select * into v_req from mod_supply.order_fulfillment_requirements where id = p_requirement_id and deleted_at is null for update;
  if not found or not mod_supply.fulfillment_company_is_moveis(v_req.hub_company_id)
     or not mod_supply.fulfillment_user_has_company(v_req.hub_company_id) then raise exception 'Necessidade inexistente ou acesso negado'; end if;
  if v_req.requirement_type <> 'supplier_order' then raise exception 'Inspecao se aplica a encomenda de fornecedor'; end if;
  if jsonb_typeof(coalesce(p_attachments,'[]'::jsonb)) <> 'array' then raise exception 'Anexos devem ser um array JSON'; end if;
  if v_req.quantity_ready < v_req.quantity_required and not exists (
    select 1 from mod_supply.order_fulfillment_allocations a where a.requirement_id=v_req.id and a.deleted_at is null
    group by a.requirement_id having sum(a.quantity_received) >= v_req.quantity_required
  ) then raise exception 'Recebimento completo e obrigatorio antes da inspecao'; end if;
  update mod_supply.order_fulfillment_requirements set
    inspection_status = case when p_approved then 'approved' else 'rejected' end,
    inspected_at = now(), inspected_by = auth.uid(), inspection_notes = p_notes,
    attachments = coalesce(p_attachments,'[]'::jsonb),
    status = case when p_approved then status else 'blocked' end,
    blocked_reason = case when p_approved then null else coalesce(p_notes,'Inspecao reprovada') end
  where id = p_requirement_id;
  insert into mod_supply.order_fulfillment_events (hub_company_id, plan_id, requirement_id, event_type, previous_status, new_status, notes, metadata)
  values (v_req.hub_company_id,v_req.plan_id,v_req.id,'inspection_recorded',v_req.inspection_status,
    case when p_approved then 'approved' else 'rejected' end,p_notes,jsonb_build_object('approved',p_approved,'attachments',coalesce(p_attachments,'[]')));
  perform mod_supply.refresh_fulfillment_state(v_req.id);
  return jsonb_build_object('success',true,'approved',p_approved);
end;
$$;

create or replace function public.authorize_moveis_partial_delivery(p_order_id uuid, p_reason text)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, mod_supply, core
as $$
declare v_plan mod_supply.order_fulfillment_plans%rowtype;
begin
  if nullif(btrim(p_reason),'') is null then raise exception 'Motivo e obrigatorio'; end if;
  if not mod_supply.fulfillment_user_is_admin() then raise exception 'Somente admin ou superadmin pode autorizar entrega parcial'; end if;
  select * into v_plan from mod_supply.order_fulfillment_plans where production_order_id=p_order_id and deleted_at is null for update;
  if not found or not mod_supply.fulfillment_company_is_moveis(v_plan.hub_company_id)
     or not mod_supply.fulfillment_user_has_company(v_plan.hub_company_id) then raise exception 'Plano inexistente ou acesso negado'; end if;
  if not exists (
    select 1 from mod_supply.order_fulfillment_requirements requirement
    where requirement.plan_id=v_plan.id and requirement.deleted_at is null
      and requirement.status='ready' and requirement.quantity_ready>=requirement.quantity_required
      and (requirement.requirement_type<>'supplier_order' or requirement.inspection_status='approved')
  ) then raise exception 'Entrega parcial exige ao menos um item efetivamente pronto'; end if;
  update mod_supply.order_fulfillment_plans set
    partial_delivery_authorized_at=now(), partial_delivery_authorized_by=auth.uid(),
    partial_delivery_reason=p_reason, status='partially_released'
  where id=v_plan.id;
  insert into mod_supply.order_fulfillment_events (hub_company_id,plan_id,event_type,previous_status,new_status,notes)
  values (v_plan.hub_company_id,v_plan.id,'partial_delivery_authorized',v_plan.status,'partially_released',p_reason);
  return jsonb_build_object('success',true,'plan_id',v_plan.id);
end;
$$;

create or replace function public.update_moveis_fulfillment_plan_promised_date(
  p_plan_id uuid, p_promised_date date
) returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, mod_supply
as $$
declare v_plan mod_supply.order_fulfillment_plans%rowtype;
declare v_previous_date date;
begin
  if p_promised_date is null then raise exception 'Data prometida ao cliente e obrigatoria'; end if;
  select * into v_plan
  from mod_supply.order_fulfillment_plans plan
  where plan.id=p_plan_id and plan.deleted_at is null
  for update;
  if not found or not mod_supply.fulfillment_company_is_moveis(v_plan.hub_company_id)
     or not mod_supply.fulfillment_user_has_company(v_plan.hub_company_id) then
    raise exception 'Plano inexistente ou acesso negado';
  end if;
  if v_plan.activated_at is null or v_plan.status='draft' then
    raise exception 'Plano ainda nao foi ativado pelo pagamento do sinal';
  end if;
  v_previous_date:=v_plan.promised_date;
  if v_previous_date is not distinct from p_promised_date then
    return jsonb_build_object(
      'success',true,'plan_id',v_plan.id,'promised_date',p_promised_date,'changed',false
    );
  end if;
  update mod_supply.order_fulfillment_plans
  set promised_date=p_promised_date
  where id=v_plan.id returning * into v_plan;
  insert into mod_supply.order_fulfillment_events (
    hub_company_id,plan_id,event_type,previous_status,new_status,metadata
  ) values (
    v_plan.hub_company_id,v_plan.id,'customer_promised_date_updated',v_plan.status,v_plan.status,
    jsonb_build_object('previous_date',v_previous_date,'promised_date',p_promised_date)
  );
  return jsonb_build_object(
    'success',true,'plan_id',v_plan.id,'promised_date',p_promised_date,'changed',true
  );
end;
$$;

create or replace function public.activate_moveis_order_fulfillment(p_order_id uuid, p_payment_id uuid default null)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, mod_supply, mod_production, mod_stock, mod_finance
as $$
declare v_order mod_production.orders%rowtype;
declare v_plan mod_supply.order_fulfillment_plans%rowtype;
declare v_item record;
declare v_req mod_supply.order_fulfillment_requirements%rowtype;
declare v_catalog_id uuid;
declare v_catalog_inventory_type text;
declare v_catalog_stock numeric;
declare v_catalog_uom text;
declare v_type text;
declare v_created int := 0;
declare v_reservation_id uuid;
begin
  select * into v_order from mod_production.orders where id=p_order_id for update;
  if not found then raise exception 'Pedido nao encontrado'; end if;
  if not mod_supply.fulfillment_company_is_moveis(v_order.hub_company_id) then raise exception 'Fluxo de encomendas exclusivo do nicho MOVEIS'; end if;
  if not mod_supply.fulfillment_user_has_company(v_order.hub_company_id) then raise exception 'Acesso negado'; end if;
  if p_payment_id is null then raise exception 'Ativacao exige o primeiro pagamento/sinal confirmado'; end if;
  if not exists (
    select 1
    from mod_finance.installment_payments ip
    join mod_finance.installments i on i.id=ip.installment_id
    where ip.id=p_payment_id and ip.hub_company_id=v_order.hub_company_id
      and (i.production_order_id=v_order.id or (i.crm_quote_id is not null and i.crm_quote_id=v_order.crm_quote_id))
  ) then raise exception 'Pagamento nao pertence ao pedido informado'; end if;
  insert into mod_supply.order_fulfillment_plans (
    hub_company_id,production_order_id,promised_date,status,activated_at,activation_payment_id
  ) values (
    v_order.hub_company_id,v_order.id,null,'active',now(),p_payment_id
  ) on conflict (production_order_id,hub_company_id) do update set
    status=case when mod_supply.order_fulfillment_plans.status='draft' then 'active' else mod_supply.order_fulfillment_plans.status end,
    activated_at=coalesce(mod_supply.order_fulfillment_plans.activated_at,now()),
    activation_payment_id=coalesce(mod_supply.order_fulfillment_plans.activation_payment_id,excluded.activation_payment_id)
  returning * into v_plan;

  for v_item in select * from mod_production.order_items where production_order_id=v_order.id loop
    v_catalog_id:=null; v_catalog_inventory_type:=null; v_catalog_stock:=0; v_catalog_uom:=null;
    select ci.id,ci.inventory_type,ci.stock_quantity,ci.uom
      into v_catalog_id,v_catalog_inventory_type,v_catalog_stock,v_catalog_uom
    from mod_stock.catalog_items ci
    where ci.hub_company_id=v_order.hub_company_id and (
      (v_item.product_sku is not null and ci.sku=v_item.product_sku) or lower(ci.name)=lower(v_item.product_name)
    ) order by (ci.sku=v_item.product_sku) desc nulls last limit 1 for update;
    v_type := case
      when coalesce(v_item.pending_purchase,false) or lower(coalesce(v_catalog_inventory_type,'')) in ('sob_encomenda','supplier_order') then 'supplier_order'
      when v_catalog_id is not null and coalesce(v_catalog_stock,0) >= coalesce(v_item.quantity,1) then 'stock'
      when v_catalog_id is not null then 'supplier_order'
      else 'internal_production' end;
    insert into mod_supply.order_fulfillment_requirements (
      hub_company_id,plan_id,production_order_id,order_item_id,catalog_item_id,requirement_type,
      description,quantity_required,unit,responsible_user_id,promised_date,status,inspection_required,inspection_status,
      external_source,external_key
    ) values (
      v_order.hub_company_id,v_plan.id,v_order.id,v_item.id,v_catalog_id,v_type,v_item.product_name,
      coalesce(v_item.quantity,1),coalesce(v_catalog_uom,'un'),v_item.assigned_to,v_order.expected_finish_date,
      case when v_type='stock' then 'waiting_stock' when v_type='internal_production' then 'in_production' else 'pending' end,
      v_type='supplier_order',case when v_type='supplier_order' then 'pending' else 'not_required' end,
      'payment_activation',v_item.id::text
    ) on conflict (hub_company_id,external_source,external_key)
      where external_source is not null and external_key is not null and deleted_at is null
      do nothing returning * into v_req;
    if found then v_created:=v_created+1; else
      select * into v_req from mod_supply.order_fulfillment_requirements
      where hub_company_id=v_order.hub_company_id and external_source='payment_activation'
        and external_key=v_item.id::text and deleted_at is null limit 1;
    end if;
    -- On retries, preserve the classification stored on the first activation.
    v_type:=v_req.requirement_type;
    if v_type='stock' and v_catalog_id is not null then
      v_reservation_id := null;
      if coalesce(v_catalog_stock,0) >= v_req.quantity_required then
        insert into mod_supply.order_stock_reservations (hub_company_id,plan_id,requirement_id,catalog_item_id,quantity,activation_payment_id)
        values (v_order.hub_company_id,v_plan.id,v_req.id,v_catalog_id,v_req.quantity_required,p_payment_id)
        on conflict (requirement_id) do nothing
        returning id into v_reservation_id;
        if v_reservation_id is not null then
          update mod_stock.catalog_items set
            stock_quantity = stock_quantity - v_req.quantity_required,
            updated_at = now()
          where id = v_catalog_id and hub_company_id = v_order.hub_company_id
            and stock_quantity >= v_req.quantity_required;
          if not found then raise exception 'Estoque ficou indisponivel durante a reserva'; end if;
        end if;
      end if;
      if exists (
        select 1 from mod_supply.order_stock_reservations reservation
        where reservation.requirement_id=v_req.id and reservation.status in ('active','consumed')
      ) then
        update mod_supply.order_fulfillment_requirements set quantity_ready=quantity_required,status='ready' where id=v_req.id;
      end if;
    end if;
  end loop;
  insert into mod_supply.order_fulfillment_events (hub_company_id,plan_id,event_type,new_status,metadata)
  values (v_order.hub_company_id,v_plan.id,'plan_activated',v_plan.status,jsonb_build_object('payment_id',p_payment_id,'requirements_created',v_created));
  if exists(select 1 from mod_supply.order_fulfillment_requirements where plan_id=v_plan.id limit 1) then
    perform mod_supply.refresh_fulfillment_state((select id from mod_supply.order_fulfillment_requirements where plan_id=v_plan.id limit 1));
  end if;
  return jsonb_build_object('success',true,'plan_id',v_plan.id,'requirements_created',v_created);
end;
$$;

create or replace function mod_supply.activate_fulfillment_after_first_payment()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public, mod_supply, mod_finance, mod_production
as $$
declare v_order_id uuid;
begin
  if exists (
    select 1 from mod_supply.order_fulfillment_plans p
    where p.activation_payment_id is not null and p.production_order_id = coalesce(
      (select i.production_order_id from mod_finance.installments i where i.id=new.installment_id),
      (select o.id from mod_production.orders o where o.crm_quote_id=new.crm_quote_id limit 1)
    )
  ) then return new; end if;
  select coalesce(i.production_order_id,(select o.id from mod_production.orders o where o.crm_quote_id=new.crm_quote_id limit 1))
    into v_order_id from mod_finance.installments i where i.id=new.installment_id;
  if v_order_id is not null and exists (
    select 1 from mod_production.orders o
    where o.id=v_order_id
      and mod_supply.fulfillment_company_is_moveis(o.hub_company_id)
  ) then
    perform public.activate_moveis_order_fulfillment(v_order_id,new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_activate_fulfillment_after_first_payment on mod_finance.installment_payments;
create trigger trg_activate_fulfillment_after_first_payment
after insert on mod_finance.installment_payments for each row
execute function mod_supply.activate_fulfillment_after_first_payment();

create or replace function mod_supply.create_purchase_ap_forecast()
returns trigger language plpgsql security definer
set search_path = pg_catalog, mod_supply, mod_finance
as $$
declare v_alloc record;
begin
  if new.status not in ('approved','confirmed') or new.status is not distinct from old.status then return new; end if;
  if not mod_supply.fulfillment_company_is_moveis(new.hub_company_id) then return new; end if;
  for v_alloc in
    select a.id from mod_supply.order_fulfillment_allocations a
    where a.purchase_order_id=new.id and a.deleted_at is null and a.status<>'cancelled'
      and coalesce(a.unit_cost,0)>0
  loop
    perform mod_supply.ensure_fulfillment_ap_forecast(v_alloc.id);
  end loop;
  return new;
end;
$$;

drop trigger if exists trg_create_purchase_ap_forecast on mod_supply.purchase_orders;
create trigger trg_create_purchase_ap_forecast after update of status on mod_supply.purchase_orders
for each row execute function mod_supply.create_purchase_ap_forecast();

create or replace function public.import_moveis_open_orders(p_rows jsonb)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, mod_supply, mod_production
as $$
declare v_row jsonb;
declare v_order mod_production.orders%rowtype;
declare v_item mod_production.order_items%rowtype;
declare v_plan mod_supply.order_fulfillment_plans%rowtype;
declare v_status text;
declare v_imported int:=0; v_skipped int:=0; v_errors jsonb:='[]'::jsonb;
declare v_existing_requirement_id uuid;
begin
  if jsonb_typeof(p_rows)<>'array' then raise exception 'Payload deve ser um array JSON normalizado'; end if;
  if not mod_supply.fulfillment_user_is_admin() then raise exception 'Importacao exige admin ou superadmin'; end if;
  for v_row in select value from jsonb_array_elements(p_rows) loop
    begin
      v_status:=lower(coalesce(v_row->>'status','open'));
      if v_status in ('closed','done','completed','delivered','cancelled','encerrado','feito','entregue','cancelado') then
        v_skipped:=v_skipped+1; continue;
      end if;
      if nullif(btrim(v_row->>'external_id'),'') is null then raise exception 'external_id e obrigatorio para importacao idempotente'; end if;
      select * into v_order from mod_production.orders where id=nullif(v_row->>'production_order_id','')::uuid;
      select * into v_item from mod_production.order_items where id=nullif(v_row->>'order_item_id','')::uuid and production_order_id=v_order.id;
      if not found then raise exception 'Pedido/item normalizado nao encontrado'; end if;
      if not mod_supply.fulfillment_company_is_moveis(v_order.hub_company_id) then raise exception 'Importacao exclusiva do nicho MOVEIS'; end if;
      if not mod_supply.fulfillment_user_has_company(v_order.hub_company_id) then raise exception 'Acesso negado'; end if;
      insert into mod_supply.order_fulfillment_plans (hub_company_id,production_order_id,promised_date,status,activated_at)
      values (v_order.hub_company_id,v_order.id,nullif(v_row->>'promised_date','')::date,'active',now())
      on conflict (production_order_id,hub_company_id) do update set
        promised_date=coalesce(mod_supply.order_fulfillment_plans.promised_date,excluded.promised_date)
      returning * into v_plan;
      select requirement.id into v_existing_requirement_id
      from mod_supply.order_fulfillment_requirements requirement
      where requirement.order_item_id=v_item.id and requirement.deleted_at is null
      order by requirement.created_at limit 1 for update;
      if v_existing_requirement_id is not null then
        update mod_supply.order_fulfillment_requirements set
          notes=coalesce(v_row->>'notes',notes),
          promised_date=coalesce(nullif(v_row->>'promised_date','')::date,promised_date),
          updated_at=now()
        where id=v_existing_requirement_id;
        insert into mod_supply.order_fulfillment_events (
          hub_company_id,plan_id,requirement_id,event_type,new_status,metadata
        ) select requirement.hub_company_id,requirement.plan_id,requirement.id,'monday_import_merged',requirement.status,
          jsonb_build_object('external_id',v_row->>'external_id')
        from mod_supply.order_fulfillment_requirements requirement where requirement.id=v_existing_requirement_id;
        v_imported:=v_imported+1;
        continue;
      end if;
      insert into mod_supply.order_fulfillment_requirements (
        hub_company_id,plan_id,production_order_id,order_item_id,requirement_type,description,quantity_required,
        promised_date,status,inspection_required,inspection_status,notes,external_source,external_key
      ) values (
        v_order.hub_company_id,v_plan.id,v_order.id,v_item.id,'supplier_order',
        coalesce(nullif(v_row->>'description',''),v_item.product_name),coalesce(nullif(v_row->>'quantity','')::numeric,v_item.quantity,1),
        nullif(v_row->>'promised_date','')::date,'pending',true,'pending',v_row->>'notes','monday',v_row->>'external_id'
      ) on conflict (hub_company_id,external_source,external_key) where external_source is not null and external_key is not null and deleted_at is null
      do update set notes=excluded.notes,promised_date=excluded.promised_date,updated_at=now();
      v_imported:=v_imported+1;
    exception when others then
      v_errors:=v_errors||jsonb_build_array(jsonb_build_object('external_id',v_row->>'external_id','error',sqlerrm));
    end;
  end loop;
  return jsonb_build_object('success',jsonb_array_length(v_errors)=0,'imported',v_imported,'skipped_closed',v_skipped,'errors',v_errors);
end;
$$;

create or replace function public.backfill_moveis_fulfillment_from_payments()
returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, mod_supply, mod_production, mod_finance
as $$
declare v_row record;
declare v_activated integer := 0;
declare v_errors jsonb := '[]'::jsonb;
begin
  if not mod_supply.fulfillment_user_is_admin() then raise exception 'Backfill exige admin ou superadmin'; end if;
  for v_row in
    select distinct on (production_order.id)
      production_order.id as order_id,
      payment.id as payment_id
    from mod_production.orders production_order
    join mod_finance.installments installment
      on installment.production_order_id=production_order.id
      or (installment.crm_quote_id is not null and installment.crm_quote_id=production_order.crm_quote_id)
    join mod_finance.installment_payments payment on payment.installment_id=installment.id
    where mod_supply.fulfillment_company_is_moveis(production_order.hub_company_id)
      and mod_supply.fulfillment_user_has_company(production_order.hub_company_id)
      and not exists (
        select 1 from mod_supply.order_fulfillment_plans plan
        where plan.production_order_id=production_order.id and plan.deleted_at is null and plan.activated_at is not null
      )
    order by production_order.id,payment.created_at,payment.id
  loop
    begin
      perform public.activate_moveis_order_fulfillment(v_row.order_id,v_row.payment_id);
      v_activated:=v_activated+1;
    exception when others then
      v_errors:=v_errors||jsonb_build_array(jsonb_build_object('order_id',v_row.order_id,'error',sqlerrm));
    end;
  end loop;
  return jsonb_build_object('success',jsonb_array_length(v_errors)=0,'activated',v_activated,'errors',v_errors);
end;
$$;

create or replace function mod_supply.enforce_moveis_logistics_release()
returns trigger language plpgsql security definer
set search_path = pg_catalog, mod_supply, mod_production, mod_logistics
as $$
declare v_order mod_production.orders%rowtype;
declare v_plan mod_supply.order_fulfillment_plans%rowtype;
declare v_gate_requested boolean := false;
declare v_previous_status text;
begin
  if not mod_supply.fulfillment_company_is_moveis(new.hub_company_id) then return new; end if;

  if tg_op = 'INSERT' then
    v_previous_status := null;
    v_gate_requested := new.scheduled_date is not null
      or new.status in ('scheduled','separacao','carregado','in_transit','delivered');
  else
    v_previous_status := old.status;
    v_gate_requested := (new.scheduled_date is not null and new.scheduled_date is distinct from old.scheduled_date)
      or (new.status is distinct from old.status and new.status in ('scheduled','separacao','carregado','in_transit','delivered'));
  end if;
  if not v_gate_requested then return new; end if;

  select * into v_order
  from mod_production.orders production_order
  where production_order.order_id = new.order_id
    and production_order.hub_company_id = new.hub_company_id
  order by production_order.created_at desc limit 1;
  if not found then
    raise exception 'Entrega MOVEIS sem pedido de producao vinculado; liberacao logistica bloqueada';
  end if;

  select * into v_plan
  from mod_supply.order_fulfillment_plans plan
  where plan.production_order_id=v_order.id and plan.hub_company_id=new.hub_company_id and plan.deleted_at is null
  for update;
  if not found then raise exception 'Pedido sem plano de atendimento ativado; logistica bloqueada'; end if;

  if v_plan.status in ('ready','released') then
    if exists (
      select 1 from mod_supply.order_fulfillment_requirements requirement
      where requirement.plan_id=v_plan.id and requirement.deleted_at is null and requirement.status<>'cancelled'
        and not (
          requirement.status='ready'
          and requirement.quantity_ready>=requirement.quantity_required
          and (requirement.requirement_type<>'supplier_order' or requirement.inspection_status='approved')
        )
    ) then raise exception 'Plano divergente: ha itens sem recebimento/inspecao/prontidao'; end if;
    if v_plan.status='ready' then
      update mod_supply.order_fulfillment_plans set status='released' where id=v_plan.id;
      v_plan.status:='released';
    end if;
  elsif v_plan.status='partially_released'
        and v_plan.partial_delivery_authorized_at is not null
        and v_plan.partial_delivery_authorized_by is not null
        and nullif(btrim(v_plan.partial_delivery_reason),'') is not null then
    null;
  else
    raise exception 'Pedido nao esta pronto e nao possui autorizacao administrativa de entrega parcial';
  end if;

  if new.status='delivered' then
    update mod_supply.order_stock_reservations reservation set status='consumed',updated_at=now()
    where reservation.plan_id=v_plan.id and reservation.status='active';
  end if;
  insert into mod_supply.order_fulfillment_events (
    hub_company_id,plan_id,event_type,previous_status,new_status,metadata
  ) values (
    v_plan.hub_company_id,v_plan.id,'logistics_transition_authorized',v_previous_status,new.status,
    jsonb_build_object('delivery_id',new.id,'partial_authorized',v_plan.status='partially_released','scheduled_date',new.scheduled_date)
  );
  return new;
end;
$$;

drop trigger if exists trg_enforce_moveis_logistics_release on mod_logistics.deliveries;
create trigger trg_enforce_moveis_logistics_release
before insert or update of status,scheduled_date on mod_logistics.deliveries
for each row execute function mod_supply.enforce_moveis_logistics_release();

create or replace view public.vw_mod_supply_order_fulfillment
with (security_invoker = true) as
with allocation_rollup as (
  select a.requirement_id,
    array_remove(array_agg(distinct s.name),null) as supplier_names,
    count(*) filter (where a.deleted_at is null) as allocation_count,
    coalesce(sum(a.quantity_allocated) filter (where a.deleted_at is null and a.status<>'cancelled'),0) as quantity_allocated,
    coalesce(sum(a.quantity_received) filter (where a.deleted_at is null and a.status<>'cancelled'),0) as quantity_received,
    min(a.expected_date) filter (where a.deleted_at is null and a.status<>'cancelled') as earliest_expected_date,
    max(a.expected_date) filter (where a.deleted_at is null and a.status<>'cancelled') as latest_expected_date,
    bool_or(a.supplier_id is not null) filter (where a.deleted_at is null and a.status<>'cancelled') as has_supplier
  from mod_supply.order_fulfillment_allocations a
  left join mod_supply.suppliers s on s.id=a.supplier_id
  group by a.requirement_id
), order_rollup as (
  select r.plan_id,
    count(*) filter (where r.deleted_at is null and r.status<>'cancelled') as requirement_count,
    count(*) filter (where r.deleted_at is null and r.status='ready'
      and r.quantity_ready>=r.quantity_required
      and (r.requirement_type<>'supplier_order' or r.inspection_status='approved')) as ready_count
  from mod_supply.order_fulfillment_requirements r group by r.plan_id
)
select
  r.id as requirement_id, r.id, r.hub_company_id, r.plan_id,
  r.production_order_id as order_id, coalesce(po.quote_number, po.id::text) as order_number,
  po.customer_name, p.promised_date as customer_promised_date,
  r.order_item_id, oi.product_name as item_description, oi.product_sku, oi.quantity as item_quantity,
  r.requirement_type, r.description, r.quantity_required, r.quantity_ready, r.unit,
  r.responsible_user_id, r.required_date, r.promised_date, r.status,
  r.inspection_required, r.inspection_status, r.inspected_at,
  r.last_follow_up_at, r.next_follow_up_at, r.notes, r.blocked_reason, r.attachments,
  coalesce(ar.supplier_names,array[]::text[]) as supplier_names,
  coalesce(ar.allocation_count,0) as allocation_count,
  coalesce(ar.quantity_allocated,0) as quantity_allocated,
  coalesce(ar.quantity_received,0) as quantity_received,
  coalesce(sr.quantity,0) as reserved_quantity,
  sr.status as reservation_status,
  ci.stock_quantity as catalog_available_quantity,
  ar.earliest_expected_date, ar.latest_expected_date,
  (r.status not in ('ready','cancelled') and coalesce(r.promised_date,p.promised_date)<current_date) as is_overdue,
  (r.requirement_type='supplier_order' and not coalesce(ar.has_supplier,false)) as is_without_supplier,
  (r.requirement_type='supplier_order' and ar.latest_expected_date is null) as is_without_eta,
  (r.status not in ('ready','cancelled') and (r.last_follow_up_at is null or r.last_follow_up_at::date<current_date)) as is_without_daily_follow_up,
  (r.status='ready' and r.quantity_ready>=r.quantity_required
    and (r.requirement_type<>'supplier_order' or r.inspection_status='approved')) as is_ready,
  coalesce(oroll.ready_count,0) as order_ready_count,
  coalesce(oroll.requirement_count,0) as order_requirement_count,
  case when coalesce(oroll.requirement_count,0)=0 then 0 else round(100.0*oroll.ready_count/oroll.requirement_count,1) end as order_progress_percent,
  (coalesce(oroll.requirement_count,0)>0 and oroll.ready_count=oroll.requirement_count) as order_is_ready,
  p.status as plan_status, p.partial_delivery_authorized_at, p.partial_delivery_authorized_by, p.partial_delivery_reason,
  r.created_at, r.updated_at
from mod_supply.order_fulfillment_requirements r
join mod_supply.order_fulfillment_plans p on p.id=r.plan_id and p.deleted_at is null
join mod_production.order_items oi on oi.id=r.order_item_id
left join public.vw_mod_production_orders_moveis po on po.id=r.production_order_id
left join allocation_rollup ar on ar.requirement_id=r.id
left join order_rollup oroll on oroll.plan_id=r.plan_id
left join mod_supply.order_stock_reservations sr on sr.requirement_id=r.id
left join mod_stock.catalog_items ci on ci.id=r.catalog_item_id
where r.deleted_at is null;

create or replace view public.vw_mod_supply_order_fulfillment_allocations
with (security_invoker = true) as
select a.*,s.name as supplier_name,po.order_number as purchase_order_number,r.plan_id,r.production_order_id
from mod_supply.order_fulfillment_allocations a
join mod_supply.order_fulfillment_requirements r on r.id=a.requirement_id
left join mod_supply.suppliers s on s.id=a.supplier_id
left join mod_supply.purchase_orders po on po.id=a.purchase_order_id
where a.deleted_at is null and r.deleted_at is null;

create or replace view public.vw_mod_supply_order_fulfillment_events
with (security_invoker = true) as
select e.*,p.production_order_id,r.description as requirement_description
from mod_supply.order_fulfillment_events e
join mod_supply.order_fulfillment_plans p on p.id=e.plan_id
left join mod_supply.order_fulfillment_requirements r on r.id=e.requirement_id;

grant select on public.vw_mod_supply_order_fulfillment to authenticated;
grant select on public.vw_mod_supply_order_fulfillment_allocations to authenticated;
grant select on public.vw_mod_supply_order_fulfillment_events to authenticated;
revoke all on function mod_supply.fulfillment_touch_updated_at() from public;
revoke all on function mod_supply.fulfillment_user_has_company(uuid) from public;
revoke all on function mod_supply.fulfillment_company_is_moveis(uuid) from public;
revoke all on function mod_supply.fulfillment_user_is_admin() from public;
revoke all on function mod_supply.validate_fulfillment_plan() from public;
revoke all on function mod_supply.validate_fulfillment_requirement() from public;
revoke all on function mod_supply.validate_fulfillment_allocation() from public;
revoke all on function mod_supply.refresh_fulfillment_state(uuid) from public;
revoke all on function mod_supply.ensure_fulfillment_ap_forecast(uuid) from public;
revoke all on function mod_supply.activate_fulfillment_after_first_payment() from public;
revoke all on function mod_supply.create_purchase_ap_forecast() from public;
revoke all on function mod_supply.enforce_moveis_logistics_release() from public;
revoke all on function public.upsert_moveis_fulfillment_requirement(jsonb) from public;
revoke all on function public.complete_moveis_internal_requirement(uuid) from public;
revoke all on function public.upsert_moveis_fulfillment_allocation(jsonb) from public;
revoke all on function public.record_moveis_fulfillment_event(uuid,text,text,jsonb) from public;
revoke all on function public.record_moveis_fulfillment_receipt(uuid,numeric,jsonb) from public;
revoke all on function public.inspect_moveis_fulfillment_requirement(uuid,boolean,text,jsonb) from public;
revoke all on function public.authorize_moveis_partial_delivery(uuid,text) from public;
revoke all on function public.update_moveis_fulfillment_plan_promised_date(uuid,date) from public;
revoke all on function public.activate_moveis_order_fulfillment(uuid,uuid) from public;
revoke all on function public.import_moveis_open_orders(jsonb) from public;
revoke all on function public.backfill_moveis_fulfillment_from_payments() from public;
grant execute on function mod_supply.fulfillment_user_has_company(uuid) to authenticated;
grant execute on function mod_supply.fulfillment_company_is_moveis(uuid) to authenticated;
grant execute on function public.upsert_moveis_fulfillment_requirement(jsonb) to authenticated;
grant execute on function public.complete_moveis_internal_requirement(uuid) to authenticated;
grant execute on function public.upsert_moveis_fulfillment_allocation(jsonb) to authenticated;
grant execute on function public.record_moveis_fulfillment_event(uuid,text,text,jsonb) to authenticated;
grant execute on function public.record_moveis_fulfillment_receipt(uuid,numeric,jsonb) to authenticated;
grant execute on function public.inspect_moveis_fulfillment_requirement(uuid,boolean,text,jsonb) to authenticated;
grant execute on function public.authorize_moveis_partial_delivery(uuid,text) to authenticated;
grant execute on function public.update_moveis_fulfillment_plan_promised_date(uuid,date) to authenticated;
grant execute on function public.activate_moveis_order_fulfillment(uuid,uuid) to authenticated;
grant execute on function public.import_moveis_open_orders(jsonb) to authenticated;
grant execute on function public.backfill_moveis_fulfillment_from_payments() to authenticated;

comment on table mod_supply.order_fulfillment_requirements is 'Necessidades operacionais por item vendido: estoque, producao interna ou fornecedor.';
comment on table mod_supply.order_fulfillment_allocations is 'Divisao de uma necessidade de encomenda entre um ou mais fornecedores.';
comment on table mod_supply.order_stock_reservations is 'Reserva idempotente que baixa a disponibilidade em mod_stock.catalog_items; consumo nao baixa novamente e liberacao devolve o saldo.';

notify pgrst, 'reload schema';
commit;
