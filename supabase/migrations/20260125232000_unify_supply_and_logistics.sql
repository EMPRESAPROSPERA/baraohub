-- Migration: Unify Supply and Logistics Schemas (Replace Public Tables with Views)

-- 1. Supply: Suppliers
DROP TABLE IF EXISTS public.mod_supply_fornecedores CASCADE;
CREATE OR REPLACE VIEW public.mod_supply_fornecedores AS 
SELECT * FROM mod_supply.suppliers;

-- 2. Supply: Purchase Orders
DROP TABLE IF EXISTS public.mod_supply_pedidos_compra CASCADE;
CREATE OR REPLACE VIEW public.mod_supply_pedidos_compra AS 
SELECT * FROM mod_supply.purchase_orders;

-- 3. Supply: Purchase Order Items
DROP TABLE IF EXISTS public.mod_supply_pedidos_compra_itens CASCADE;
CREATE OR REPLACE VIEW public.mod_supply_pedidos_compra_itens AS 
SELECT * FROM mod_supply.purchase_order_items;

-- 4. Logistics: Vehicles
DROP TABLE IF EXISTS public.mod_logistics_vehicles CASCADE;
CREATE OR REPLACE VIEW public.mod_logistics_vehicles AS 
SELECT * FROM mod_logistics.mod_logistics_vehicles;

-- Grant permissions to ensure accessibility
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA mod_supply TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA mod_logistics TO authenticated;

GRANT SELECT ON public.mod_supply_fornecedores TO authenticated;
GRANT SELECT ON public.mod_supply_pedidos_compra TO authenticated;
GRANT SELECT ON public.mod_supply_pedidos_compra_itens TO authenticated;
GRANT SELECT ON public.mod_logistics_vehicles TO authenticated;
