-- Sync migrated Barão das Madeiras DOF lots/items into the legacy DOF tables
-- still used by quote item FK, DOF selector views, and fn_process_dof_saida.
--
-- Scope is intentionally narrow: only the 2026-07-04 migration DOFs for
-- Barão das Madeiras.

do $$
declare
  v_company_id uuid := 'ca5a72d0-55af-4367-bb99-255b2c43c580';
begin
  insert into public.mod_erp_stock_dof_lotes (
    id,
    hub_company_id,
    supplier_id,
    dof_number,
    color_tag,
    wood_species,
    unit,
    initial_quantity,
    current_quantity,
    entry_date,
    status,
    dof_file_url,
    notes,
    created_at,
    created_by,
    updated_at,
    unit_price,
    total_price,
    scientific_name,
    associated_product_type,
    species_id
  )
  select
    l.id,
    l.hub_company_id,
    l.supplier_id,
    l.dof_number,
    l.color_tag,
    l.wood_species,
    l.unit,
    l.initial_quantity,
    l.current_quantity,
    l.entry_date,
    l.status,
    l.dof_file_url,
    l.notes,
    l.created_at,
    l.created_by,
    l.updated_at,
    l.unit_price,
    l.total_price,
    l.scientific_name,
    l.associated_product_type,
    l.species_id
  from mod_stock.dof_lotes l
  where l.hub_company_id = v_company_id
    and l.dof_number like 'MIG-20260704-%'
  on conflict (id) do update
  set hub_company_id = excluded.hub_company_id,
      supplier_id = excluded.supplier_id,
      dof_number = excluded.dof_number,
      color_tag = excluded.color_tag,
      wood_species = excluded.wood_species,
      unit = excluded.unit,
      initial_quantity = excluded.initial_quantity,
      current_quantity = excluded.current_quantity,
      entry_date = excluded.entry_date,
      status = excluded.status,
      dof_file_url = excluded.dof_file_url,
      notes = excluded.notes,
      updated_at = now(),
      unit_price = excluded.unit_price,
      total_price = excluded.total_price,
      scientific_name = excluded.scientific_name,
      associated_product_type = excluded.associated_product_type,
      species_id = excluded.species_id;

  insert into public.legacy_mod_erp_stock_dof_cargas (
    id,
    dof_lote_id,
    product_id,
    quantity,
    volume_m3,
    unit_price,
    total_price,
    remaining_quantity,
    entry_date,
    hub_company_id,
    created_at,
    created_by,
    updated_at,
    processing_type
  )
  select
    i.id,
    i.dof_lote_id,
    i.product_id,
    i.quantity,
    i.volume_m3,
    i.unit_price,
    i.total_price,
    i.remaining_quantity,
    i.entry_date,
    i.hub_company_id,
    i.created_at,
    i.created_by,
    i.updated_at,
    'migracao_20260704'
  from mod_stock.dof_items i
  join mod_stock.dof_lotes l on l.id = i.dof_lote_id
  where i.hub_company_id = v_company_id
    and l.dof_number like 'MIG-20260704-%'
  on conflict (id) do update
  set dof_lote_id = excluded.dof_lote_id,
      product_id = excluded.product_id,
      quantity = excluded.quantity,
      volume_m3 = excluded.volume_m3,
      unit_price = excluded.unit_price,
      total_price = excluded.total_price,
      remaining_quantity = excluded.remaining_quantity,
      entry_date = excluded.entry_date,
      hub_company_id = excluded.hub_company_id,
      updated_at = now(),
      processing_type = excluded.processing_type;
end $$;
