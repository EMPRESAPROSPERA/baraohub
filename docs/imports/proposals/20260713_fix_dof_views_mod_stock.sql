-- Barão das Madeiras - corrigir origem das views DOF para a base limpa mod_stock
-- Motivo:
--   A UI usa public.vw_mod_stock_dof_lotes / public.vw_mod_stock_dof_items /
--   public.v_stock_by_dof, mas essas views ainda apontavam para tabelas legadas.
--   O estoque GO limpo e os saldos m3 rastreáveis estão em mod_stock.*.
--
-- Rollback:
--   Restaurar as definições salvas em
--   artifacts/go-final-barao-madeiras/GO-TEST-20260713030207/snapshot-dof-views-before-20260713.json

begin;

create or replace view public.vw_mod_stock_dof_lotes as
select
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
  unit_price::numeric as unit_price,
  total_price::numeric as total_price,
  scientific_name,
  associated_product_type,
  species_id
from mod_stock.dof_lotes;

create or replace view public.vw_mod_stock_dof_items as
select
  id,
  dof_lote_id,
  product_id,
  quantity,
  volume_m3,
  unit_price::numeric as unit_price,
  total_price::numeric as total_price,
  remaining_quantity,
  entry_date,
  hub_company_id,
  created_at,
  created_by,
  updated_at,
  length,
  width,
  thickness
from mod_stock.dof_items;

create or replace view public.v_stock_by_dof as
select
  di.product_id,
  coalesce(ci.name, ''::text) as product_name,
  coalesce(ci.sku, ''::text) as sku,
  di.dof_lote_id,
  dl.dof_number,
  dl.color_tag,
  dl.entry_date as dof_entry_date,
  sum(di.quantity) as total_quantity,
  sum(di.remaining_quantity) as remaining_quantity,
  sum(coalesce(di.volume_m3, 0::numeric)) as total_volume_m3,
  min(di.entry_date) as first_entry_date,
  max(di.entry_date) as last_entry_date,
  di.hub_company_id
from mod_stock.dof_items di
join mod_stock.dof_lotes dl on dl.id = di.dof_lote_id
left join public.vw_mod_stock_catalog_items ci on ci.id = di.product_id
group by
  di.product_id,
  ci.name,
  ci.sku,
  di.dof_lote_id,
  dl.dof_number,
  dl.color_tag,
  dl.entry_date,
  di.hub_company_id;

comment on view public.vw_mod_stock_dof_lotes is
  'Compatibility view for DOF lots. Source of truth: mod_stock.dof_lotes.';

comment on view public.vw_mod_stock_dof_items is
  'Compatibility view for DOF item balances. Source of truth: mod_stock.dof_items.';

comment on view public.v_stock_by_dof is
  'FIFO/traceability stock by DOF. Source of truth: mod_stock.dof_items + mod_stock.dof_lotes.';

notify pgrst, 'reload schema';

commit;

-- Pós-view: garante que novas alterações em itens DOF recalculem o lote
-- a partir do estoque rastreado em mod_stock.dof_items.
begin;

create or replace function mod_stock.fn_recalculate_dof_lote_current_quantity(p_dof_lote_id uuid)
returns numeric
language plpgsql
security definer
set search_path = mod_stock, public
as $$
declare
  v_current numeric;
begin
  select round(coalesce(sum(
    case
      when coalesce(di.quantity, 0) > 0 and di.volume_m3 is not null then
        di.volume_m3 * coalesce(di.remaining_quantity, di.quantity) / nullif(di.quantity, 0)
      when di.length is not null and coalesce(di.width, 0) > 0 and coalesce(di.thickness, 0) > 0 then
        coalesce(di.remaining_quantity, di.quantity, 0) * di.width * di.thickness * di.length / 10000.0
      else
        coalesce(di.volume_m3, 0)
    end
  ), 0), 4)
  into v_current
  from mod_stock.dof_items di
  where di.dof_lote_id = p_dof_lote_id;

  update mod_stock.dof_lotes
     set current_quantity = v_current,
         status = case when v_current > 0 then 'ativo' else 'encerrado' end,
         updated_at = now()
   where id = p_dof_lote_id;

  return v_current;
end;
$$;

create or replace function mod_stock.trg_recalculate_dof_lote_current_quantity()
returns trigger
language plpgsql
security definer
set search_path = mod_stock, public
as $$
begin
  if tg_op in ('INSERT', 'UPDATE') and new.dof_lote_id is not null then
    perform mod_stock.fn_recalculate_dof_lote_current_quantity(new.dof_lote_id);
  end if;

  if tg_op in ('UPDATE', 'DELETE') and old.dof_lote_id is not null
     and (tg_op = 'DELETE' or old.dof_lote_id is distinct from new.dof_lote_id) then
    perform mod_stock.fn_recalculate_dof_lote_current_quantity(old.dof_lote_id);
  end if;

  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

drop trigger if exists trg_recalculate_dof_lote_current_quantity on mod_stock.dof_items;

create trigger trg_recalculate_dof_lote_current_quantity
after insert or update or delete on mod_stock.dof_items
for each row
execute function mod_stock.trg_recalculate_dof_lote_current_quantity();

-- Normaliza os lotes existentes da Barão das Madeiras com a mesma regra.
select mod_stock.fn_recalculate_dof_lote_current_quantity(id)
from mod_stock.dof_lotes
where hub_company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'::uuid;

notify pgrst, 'reload schema';

commit;
