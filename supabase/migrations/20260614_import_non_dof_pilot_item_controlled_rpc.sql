-- Gate: Barao das Madeiras NON_DOF pilot transaction path.
-- Status: migration versionada para revisao. Nao aplicar sem gate separado.
--
-- Esta RPC importa exatamente 1 item NON_DOF do lote inicial da Barao das
-- Madeiras de forma atomica. Qualquer RAISE EXCEPTION ou erro de insert
-- reverte todas as escritas feitas pela chamada.

create or replace function mod_stock.import_non_dof_pilot_item_controlled(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_expected_company_id uuid := 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid;
  v_expected_import_batch text := 'BM-MADEIRAS-INITIAL-2026-06-PREVIEW-V1';
  v_expected_lot_code text := 'LOTE-INICIAL-TESTE-MADEIRAS-2026-06';
  v_company_id uuid;
  v_catalog_company_id uuid;
  v_movement_company_id uuid;
  v_category_id uuid;
  v_catalog_item_id uuid;
  v_stock_movement_id uuid;
  v_existing_count integer;
  v_operator text;
  v_source_row text;
  v_sku text;
  v_unit_code text;
  v_unit_link_code text;
  v_reason text;
  v_sale_price numeric;
  v_cost_price numeric;
  v_unit_price numeric;
  v_total_amount numeric;
begin
  if p_payload is null then
    raise exception 'Payload obrigatorio.';
  end if;

  if pg_catalog.jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Payload deve ser objeto JSON de item unico.';
  end if;

  if p_payload ? 'items'
    or p_payload ? 'rows'
    or p_payload ? 'catalog_items'
    or p_payload ? 'catalog_item_categories'
    or p_payload ? 'catalog_item_units'
    or p_payload ? 'stock_movements'
  then
    raise exception 'Payload com multiplos itens nao e permitido.';
  end if;

  v_operator := nullif(pg_catalog.btrim(p_payload ->> 'operator'), '');
  v_source_row := nullif(pg_catalog.btrim(p_payload ->> 'source_row'), '');
  v_sku := nullif(pg_catalog.btrim(p_payload ->> 'sku'), '');
  v_unit_code := pg_catalog.lower(pg_catalog.btrim(p_payload #>> '{catalog_item,uom_code}'));
  v_unit_link_code := pg_catalog.lower(pg_catalog.btrim(p_payload #>> '{unit_link,uom_code}'));
  v_reason := coalesce(p_payload #>> '{stock_movement,reason}', '');

  if v_operator is null then
    raise exception 'operator obrigatorio.';
  end if;

  v_company_id := (p_payload ->> 'hub_company_id')::uuid;
  if v_company_id <> v_expected_company_id then
    raise exception 'hub_company_id invalido: %', p_payload ->> 'hub_company_id';
  end if;

  if p_payload ->> 'import_batch_id' <> v_expected_import_batch then
    raise exception 'import_batch_id invalido: %', p_payload ->> 'import_batch_id';
  end if;

  if p_payload ->> 'lot_code' <> v_expected_lot_code then
    raise exception 'lot_code invalido: %', p_payload ->> 'lot_code';
  end if;

  if v_source_row is null then
    raise exception 'source_row obrigatorio.';
  end if;

  if v_sku is null then
    raise exception 'sku obrigatorio.';
  end if;

  if p_payload #>> '{catalog_item,sku}' is not null and p_payload #>> '{catalog_item,sku}' <> v_sku then
    raise exception 'catalog_item.sku deve ser igual ao sku raiz.';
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

  if pg_catalog.strpos(v_reason, 'source_row=' || v_source_row) = 0 then
    raise exception 'reason deve conter source_row.';
  end if;

  if pg_catalog.strpos(v_reason, 'lot_code=' || v_expected_lot_code) = 0 then
    raise exception 'reason deve conter lot_code.';
  end if;

  if v_unit_code not in ('pc', 'un') then
    raise exception 'Unidade invalida: esperado pc ou un.';
  end if;

  if v_unit_link_code is null or v_unit_link_code <> v_unit_code then
    raise exception 'unit_link.uom_code deve existir e ser igual a catalog_item.uom_code.';
  end if;

  v_catalog_company_id := (p_payload #>> '{catalog_item,hub_company_id}')::uuid;
  if v_catalog_company_id <> v_expected_company_id then
    raise exception 'catalog_item.hub_company_id invalido.';
  end if;

  v_movement_company_id := (p_payload #>> '{stock_movement,hub_company_id}')::uuid;
  if v_movement_company_id <> v_expected_company_id then
    raise exception 'stock_movement.hub_company_id invalido.';
  end if;

  v_sale_price := (p_payload #>> '{catalog_item,sale_price}')::numeric;
  v_cost_price := (p_payload #>> '{catalog_item,cost_price}')::numeric;
  if v_sale_price is null or v_cost_price is null or v_sale_price <> v_cost_price then
    raise exception 'catalog_item.sale_price deve ser igual a catalog_item.cost_price.';
  end if;

  if coalesce((p_payload #>> '{catalog_item,stock_quantity}')::numeric, 0) <> 0 then
    raise exception 'catalog_item.stock_quantity deve iniciar em 0; saldo vem de stock_movements.';
  end if;

  select count(*)
    into v_existing_count
    from mod_stock.catalog_items
   where hub_company_id = v_expected_company_id
     and sku = v_sku;

  if v_existing_count <> 0 then
    raise exception 'SKU ja existe no tenant: %', v_sku;
  end if;

  select count(*)
    into v_existing_count
    from mod_stock.categories
   where hub_company_id = v_expected_company_id
     and pg_catalog.lower(name) = 'bruto'
     and coalesce(is_active, true) = true;

  if v_existing_count <> 1 then
    raise exception 'Categoria BRUTO deve ser unica e ativa no tenant. Encontradas: %', v_existing_count;
  end if;

  select id
    into v_category_id
    from mod_stock.categories
   where hub_company_id = v_expected_company_id
     and pg_catalog.lower(name) = 'bruto'
     and coalesce(is_active, true) = true;

  if (p_payload #>> '{category_link,category_id}')::uuid <> v_category_id then
    raise exception 'category_link.category_id nao corresponde a categoria BRUTO ativa do tenant.';
  end if;

  if not exists (
    select 1
      from core.units
     where pg_catalog.lower(code) = v_unit_code
  ) then
    raise exception 'Unidade nao encontrada em core.units: %', v_unit_code;
  end if;

  v_unit_price := (p_payload #>> '{stock_movement,unit_price}')::numeric;
  v_total_amount := (p_payload #>> '{stock_movement,total_amount}')::numeric;
  if v_unit_price is null or v_total_amount is null or v_total_amount <> v_unit_price * 10 then
    raise exception 'stock_movement.total_amount deve ser unit_price * 10.';
  end if;

  -- Guardas de escopo: esta funcao nao referencia nem escreve em DOF, Moveis,
  -- orcamento, pedidos ou product_dimension_balances. As unicas escritas sao
  -- os quatro INSERTs abaixo.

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
    v_sale_price,
    v_cost_price,
    coalesce((p_payload #>> '{catalog_item,is_wood}')::boolean, false),
    false,
    v_unit_code,
    pg_catalog.lower(p_payload #>> '{catalog_item,commercial_unit}'),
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
    v_unit_price,
    v_total_amount,
    null,
    v_expected_import_batch,
    v_reason
  )
  returning id into v_stock_movement_id;

  return pg_catalog.jsonb_build_object(
    'mode', 'execute',
    'rpc_name', 'mod_stock.import_non_dof_pilot_item_controlled',
    'import_batch_id', v_expected_import_batch,
    'hub_company_id', v_expected_company_id,
    'operator', v_operator,
    'source_row', v_source_row,
    'sku', v_sku,
    'catalog_items', pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
      'source_row', v_source_row,
      'sku', v_sku,
      'id', v_catalog_item_id
    )),
    'catalog_item_categories', pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
      'catalog_item_id', v_catalog_item_id,
      'category_id', v_category_id
    )),
    'catalog_item_units', pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
      'catalog_item_id', v_catalog_item_id,
      'uom_code', v_unit_code
    )),
    'stock_movements', pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
      'source_row', v_source_row,
      'sku', v_sku,
      'id', v_stock_movement_id,
      'product_id', v_catalog_item_id
    ))
  );
end;
$$;

revoke execute on function mod_stock.import_non_dof_pilot_item_controlled(jsonb) from public;
revoke execute on function mod_stock.import_non_dof_pilot_item_controlled(jsonb) from anon;
revoke execute on function mod_stock.import_non_dof_pilot_item_controlled(jsonb) from authenticated;
grant execute on function mod_stock.import_non_dof_pilot_item_controlled(jsonb) to service_role;

comment on function mod_stock.import_non_dof_pilot_item_controlled(jsonb) is
  'RPC transacional controlada para piloto de 1 item NON_DOF da Barao das Madeiras. Uso real exige gate operacional separado.';
