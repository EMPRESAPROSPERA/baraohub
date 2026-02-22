-- Migration: Make schema_id optional in catalog_item_measurements
-- Description: Allow measurements (PRICING, STOCK) to exist for general products without a dimensional schema.

ALTER TABLE mod_stock.catalog_item_measurements 
  ALTER COLUMN schema_id DROP NOT NULL;
