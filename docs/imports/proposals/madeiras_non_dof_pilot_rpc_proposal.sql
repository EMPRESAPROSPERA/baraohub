-- SUPERSEDED BY MIGRATION:
--   supabase/migrations/20260614_import_non_dof_pilot_item_controlled_rpc.sql
--
-- PROPOSTA REVERSIVEL/REVISAVEL - NAO APLICAR DIRETAMENTE
-- Gate: Barao das Madeiras NON_DOF pilot transaction path
--
-- Objetivo:
--   Definir a RPC transacional futura para importar exatamente 1 item NON_DOF.
--
-- Status:
--   - Referencia de arquitetura preservada para auditoria.
--   - Superada pela migration versionada acima.
--   - Proposta para revisao Architect/QA.
--   - Nao e migration.
--   - Nao aplicar sem PR separado, dry-run vivo, GO do Guto e validacao de rollback.
--
-- RPC proposta:
--   mod_stock.import_non_dof_pilot_item_controlled(p_payload jsonb)
--
-- Atomicidade:
--   Funcoes Postgres rodam dentro da transacao da chamada. Qualquer RAISE EXCEPTION
--   ou erro de insert reverte todas as escritas feitas pela funcao.

create or replace function mod_stock.import_non_dof_pilot_item_controlled(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = mod_stock, core, public
as $$
declare
  v_expected_company_id uuid := 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid;
  v_expected_import_batch text := 'BM-MADEIRAS-INITIAL-2026-06-PREVIEW-V1';
  v_expected_lot_code text := 'LOTE-INICIAL-TESTE-MADEIRAS-2026-06';
  v_company_id uuid;
  v_category_id uuid;
  v_catalog_item_id uuid;
  v_stock_movement_id uuid;
  v_existing_count integer;
  v_unit_code text;
  v_source_row text;
  v_sku text;
  v_reason text;
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Payload obrigatorio e deve ser objeto JSON.';
  end if;

  v_company_id := (p_payload ->> 'hub_company_id')::uuid;
  v_source_row := nullif(trim(p_payload ->> 'source_row'), '');
  v_sku := nullif(trim(p_payload ->> 'sku'), '');
  v_unit_code := lower(trim(p_payload #>> '{catalog_item,uom_code}'));
  v_reason := coalesce(p_payload #>> '{stock_movement,reason}', '');

  if v_company_id <> v_expected_company_id then
    raise exception 'hub_company_id invalido: %', p_payload ->> 'hub_company_id';
  end if;

  if p_payload ->> 'import_batch_id' <> v_expected_import_batch then
    raise exception 'import_batch_id invalido: %', p_payload ->> 'import_batch_id';
  end if;

  if p_payload ->> 'lot_code' <> v_expected_lot_code then
    raise exception 'lot_code invalido: %', p_payload ->> 'lot_code';
  end if;

  if v_source_row is null or v_sku is null then
    raise exception 'source_row e sku sao obrigatorios.';
  end if;

  if coalesce((p_payload #>> '{catalog_item,dof_required}')::boolean, true) <> false then
    raise exception 'DOF bloqueado: catalog_item.dof_required deve ser false.';
  end if;

  if p_payload #>> '{stock_movement,dof_carga_id}' is not null then
    raise exception 'DOF bloqueado: stock_movement.dof_carga_id deve ser null.';
  end if;

  if coalesce((p_payload #>> '{stock_movement,quantity}')::numeric, 0) <> 10 then
    raise exception 'Quantidade invalida: esperado 10.';
  end if;

  if p_payload #>> '{stock_movement,movement_type}' <> 'entrada' then
    raise exception 'movement_type invalido: esperado entrada.';
  end if;

  if p_payload #>> '{stock_movement,order_reference}' <> v_expected_import_batch then
    raise exception 'order_reference deve ser igual ao import_batch_id.';
  end if;

  if position('source_row=' || v_source_row in v_reason) = 0 then
    raise exception 'reason deve conter source_row.';
  end if;

  if position('lot_code=' || v_expected_lot_code in v_reason) = 0 then
    raise exception 'reason deve conter lot_code.';
  end if;

  if v_unit_code not in ('pc', 'un') then
    raise exception 'Unidade invalida: esperado pc ou un.';
  end if;

  select count(*)
    into v_existing_count
    from mod_stock.catalog_items
   where hub_company_id = v_expected_company_id
     and sku = v_sku;

  if v_existing_count <> 0 then
    raise exception 'SKU ja existe no tenant: %', v_sku;
  end if;

  select id
    into v_category_id
    from mod_stock.categories
   where hub_company_id = v_expected_company_id
     and lower(name) = 'bruto'
     and coalesce(is_active, true) = true;

  if v_category_id is null then
    raise exception 'Categoria BRUTO ativa nao encontrada no tenant.';
  end if;

  select count(*)
    into v_existing_count
    from mod_stock.categories
   where hub_company_id = v_expected_company_id
     and lower(name) = 'bruto'
     and coalesce(is_active, true) = true;

  if v_existing_count <> 1 then
    raise exception 'Categoria BRUTO deve ser unica e ativa no tenant. Encontradas: %', v_existing_count;
  end if;

  if not exists (select 1 from core.units where lower(code) = v_unit_code) then
    raise exception 'Unidade nao encontrada em core.units: %', v_unit_code;
  end if;

  if (p_payload #>> '{catalog_item,hub_company_id}')::uuid <> v_expected_company_id then
    raise exception 'catalog_item.hub_company_id invalido.';
  end if;

  if (p_payload #>> '{stock_movement,hub_company_id}')::uuid <> v_expected_company_id then
    raise exception 'stock_movement.hub_company_id invalido.';
  end if;

  if coalesce((p_payload #>> '{catalog_item,stock_quantity}')::numeric, 0) <> 0 then
    raise exception 'catalog_item.stock_quantity deve iniciar em 0; saldo vem de stock_movements.';
  end if;

  -- Guardas de escopo: esta RPC nao referencia nem escreve em DOF, Moveis,
  -- orcamento, pedidos ou product_dimension_balances. Qualquer dependencia
  -- externa deve ser mapeada antes do rollback real.

  insert into mod_stock.catalog_items (
    hub_company_id,
    sku,
    name,
    description,
    is_active,
    sale_price,
    cost_price,
    is_wood,
    dof_required,
    uom_code,
    commercial_unit,
    stock_quantity
  )
  values (
    v_expected_company_id,
    v_sku,
    p_payload #>> '{catalog_item,name}',
    p_payload #>> '{catalog_item,description}',
    coalesce((p_payload #>> '{catalog_item,is_active}')::boolean, true),
    (p_payload #>> '{catalog_item,sale_price}')::numeric,
    (p_payload #>> '{catalog_item,cost_price}')::numeric,
    coalesce((p_payload #>> '{catalog_item,is_wood}')::boolean, false),
    false,
    v_unit_code,
    lower(p_payload #>> '{catalog_item,commercial_unit}'),
    0
  )
  returning id into v_catalog_item_id;

  if exists (
    select 1
      from mod_stock.catalog_item_categories
     where catalog_item_id = v_catalog_item_id
  ) then
    raise exception 'Vinculo de categoria inesperado antes do insert.';
  end if;

  insert into mod_stock.catalog_item_categories (catalog_item_id, category_id)
  values (v_catalog_item_id, v_category_id);

  if exists (
    select 1
      from mod_stock.catalog_item_units
     where catalog_item_id = v_catalog_item_id
  ) then
    raise exception 'Vinculo de unidade inesperado antes do insert.';
  end if;

  insert into mod_stock.catalog_item_units (catalog_item_id, uom_code)
  values (v_catalog_item_id, v_unit_code);

  insert into mod_stock.stock_movements (
    product_id,
    hub_company_id,
    movement_type,
    quantity,
    unit_price,
    total_amount,
    dof_carga_id,
    order_reference,
    reason
  )
  values (
    v_catalog_item_id,
    v_expected_company_id,
    'entrada',
    10,
    (p_payload #>> '{stock_movement,unit_price}')::numeric,
    (p_payload #>> '{stock_movement,total_amount}')::numeric,
    null,
    v_expected_import_batch,
    v_reason
  )
  returning id into v_stock_movement_id;

  return jsonb_build_object(
    'mode', 'execute',
    'rpc_name', 'mod_stock.import_non_dof_pilot_item_controlled',
    'import_batch_id', v_expected_import_batch,
    'hub_company_id', v_expected_company_id,
    'source_row', v_source_row,
    'sku', v_sku,
    'catalog_items', jsonb_build_array(jsonb_build_object(
      'source_row', v_source_row,
      'sku', v_sku,
      'id', v_catalog_item_id
    )),
    'catalog_item_categories', jsonb_build_array(jsonb_build_object(
      'catalog_item_id', v_catalog_item_id,
      'category_id', v_category_id
    )),
    'catalog_item_units', jsonb_build_array(jsonb_build_object(
      'catalog_item_id', v_catalog_item_id,
      'uom_code', v_unit_code
    )),
    'stock_movements', jsonb_build_array(jsonb_build_object(
      'source_row', v_source_row,
      'sku', v_sku,
      'id', v_stock_movement_id,
      'product_id', v_catalog_item_id
    ))
  );
end;
$$;

-- Permissoes devem ser definidas em migration futura, com executor operacional
-- minimo. Nao conceder execucao ampla sem revisao de seguranca.
