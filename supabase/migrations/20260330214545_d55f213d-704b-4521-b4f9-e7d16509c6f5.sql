
-- ============================================================================
-- MIGRATION: Views Públicas - Módulo LOGÍSTICA (Madeiras)
-- Tabelas base: mod_logistics.deliveries, mod_logistics.mod_logistics_vehicles
-- ============================================================================

-- 1. vw_mod_logistics_deliveries
CREATE OR REPLACE VIEW public.vw_mod_logistics_deliveries
WITH (security_invoker = on)
AS SELECT * FROM mod_logistics.deliveries;

-- 2. vw_mod_logistics_vehicles
CREATE OR REPLACE VIEW public.vw_mod_logistics_vehicles
WITH (security_invoker = on)
AS SELECT * FROM mod_logistics.mod_logistics_vehicles;

-- INSTEAD OF rules para DML

-- deliveries INSERT
CREATE OR REPLACE RULE rule_vw_mod_logistics_deliveries_insert AS
ON INSERT TO public.vw_mod_logistics_deliveries
DO INSTEAD
INSERT INTO mod_logistics.deliveries VALUES (NEW.*)
RETURNING *;

-- deliveries UPDATE
CREATE OR REPLACE RULE rule_vw_mod_logistics_deliveries_update AS
ON UPDATE TO public.vw_mod_logistics_deliveries
DO INSTEAD
UPDATE mod_logistics.deliveries SET
  order_id = NEW.order_id,
  driver_name = NEW.driver_name,
  vehicle_info = NEW.vehicle_info,
  scheduled_date = NEW.scheduled_date,
  delivery_date = NEW.delivery_date,
  delivery_address = NEW.delivery_address,
  status = NEW.status,
  notes = NEW.notes,
  distance_km = NEW.distance_km,
  tracking_code = NEW.tracking_code,
  tracking_sent_at = NEW.tracking_sent_at,
  delivery_photos = NEW.delivery_photos,
  signature_data = NEW.signature_data,
  signed_by_name = NEW.signed_by_name,
  signed_at = NEW.signed_at,
  customer_phone = NEW.customer_phone,
  customer_id = NEW.customer_id,
  payment_terms = NEW.payment_terms,
  hub_company_id = NEW.hub_company_id,
  hub_unit_id = NEW.hub_unit_id,
  mod_customer_id = NEW.mod_customer_id,
  dof_lote_id = NEW.dof_lote_id,
  dof_number = NEW.dof_number,
  dof_color_tag = NEW.dof_color_tag,
  updated_at = now()
WHERE id = OLD.id
RETURNING *;

-- deliveries DELETE
CREATE OR REPLACE RULE rule_vw_mod_logistics_deliveries_delete AS
ON DELETE TO public.vw_mod_logistics_deliveries
DO INSTEAD
DELETE FROM mod_logistics.deliveries WHERE id = OLD.id
RETURNING *;

-- vehicles INSERT
CREATE OR REPLACE RULE rule_vw_mod_logistics_vehicles_insert AS
ON INSERT TO public.vw_mod_logistics_vehicles
DO INSTEAD
INSERT INTO mod_logistics.mod_logistics_vehicles VALUES (NEW.*)
RETURNING *;

-- vehicles UPDATE
CREATE OR REPLACE RULE rule_vw_mod_logistics_vehicles_update AS
ON UPDATE TO public.vw_mod_logistics_vehicles
DO INSTEAD
UPDATE mod_logistics.mod_logistics_vehicles SET
  plate = NEW.plate,
  type = NEW.type,
  km = NEW.km,
  status = NEW.status,
  hub_company_id = NEW.hub_company_id,
  hub_unit_id = NEW.hub_unit_id,
  updated_at = now()
WHERE id = OLD.id
RETURNING *;
