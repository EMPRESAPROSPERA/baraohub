-- Migration to add is_wood_schema to catalog_dimension_schemas

ALTER TABLE mod_stock.catalog_dimension_schemas ADD COLUMN IF NOT EXISTS is_wood_schema BOOLEAN NOT NULL DEFAULT false;

UPDATE mod_stock.catalog_dimension_schemas 
SET is_wood_schema = true 
WHERE name IN ('Tábua Serrada', 'Viga / Caibro', 'Painel / Chapa', 'Ripa / Sarrafo', 'Poste / Tora');

-- View will be updated below once its definition is found
