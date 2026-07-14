begin;

drop trigger if exists trg_enforce_moveis_logistics_release on mod_logistics.deliveries;
drop trigger if exists trg_create_purchase_ap_forecast on mod_supply.purchase_orders;
drop trigger if exists trg_activate_fulfillment_after_first_payment on mod_finance.installment_payments;

-- Active reservations reduced catalog availability. Return only quantities that
-- were not consumed or already released before removing the reservation ledger.
update mod_stock.catalog_items catalog set
  stock_quantity=coalesce(catalog.stock_quantity,0)+reservation.total_quantity,
  updated_at=now()
from (
  select catalog_item_id,sum(quantity) as total_quantity
  from mod_supply.order_stock_reservations
  where status='active'
  group by catalog_item_id
) reservation
where catalog.id=reservation.catalog_item_id;

delete from mod_finance.cash_entries
where source_ref like 'MOVEIS_FULFILLMENT_ALLOCATION:%';

drop view if exists public.vw_mod_supply_order_fulfillment_events;
drop view if exists public.vw_mod_supply_order_fulfillment_allocations;
drop view if exists public.vw_mod_supply_order_fulfillment;

drop function if exists public.import_moveis_open_orders(jsonb);
drop function if exists public.backfill_moveis_fulfillment_from_payments();
drop function if exists public.activate_moveis_order_fulfillment(uuid,uuid);
drop function if exists public.authorize_moveis_partial_delivery(uuid,text);
drop function if exists public.update_moveis_fulfillment_plan_promised_date(uuid,date);
drop function if exists public.inspect_moveis_fulfillment_requirement(uuid,boolean,text,jsonb);
drop function if exists public.record_moveis_fulfillment_receipt(uuid,numeric,jsonb);
drop function if exists public.record_moveis_fulfillment_event(uuid,text,text,jsonb);
drop function if exists public.upsert_moveis_fulfillment_allocation(jsonb);
drop function if exists public.upsert_moveis_fulfillment_requirement(jsonb);
drop function if exists public.complete_moveis_internal_requirement(uuid);
drop function if exists mod_supply.create_purchase_ap_forecast();
drop function if exists mod_supply.ensure_fulfillment_ap_forecast(uuid);
drop function if exists mod_supply.activate_fulfillment_after_first_payment();
drop function if exists mod_supply.enforce_moveis_logistics_release();
drop function if exists mod_supply.refresh_fulfillment_state(uuid);

drop table if exists mod_supply.order_stock_reservations;
drop table if exists mod_supply.order_fulfillment_events;
drop table if exists mod_supply.order_fulfillment_allocations;
drop table if exists mod_supply.order_fulfillment_requirements;
drop table if exists mod_supply.order_fulfillment_plans;

drop function if exists mod_supply.fulfillment_user_has_company(uuid);
drop function if exists mod_supply.fulfillment_company_is_moveis(uuid);
drop function if exists mod_supply.fulfillment_user_is_admin();
drop function if exists mod_supply.validate_fulfillment_plan();
drop function if exists mod_supply.validate_fulfillment_requirement();
drop function if exists mod_supply.validate_fulfillment_allocation();
drop function if exists mod_supply.fulfillment_touch_updated_at();

notify pgrst, 'reload schema';
commit;
