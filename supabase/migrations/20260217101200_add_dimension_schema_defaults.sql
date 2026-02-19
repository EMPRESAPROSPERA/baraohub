-- Add automation defaults to catalog_dimension_schemas

ALTER TABLE catalog_dimension_schemas
ADD COLUMN IF NOT EXISTS default_stock_strategy text CHECK (default_stock_strategy IN ('same_as_pricing', 'unitary', 'dimensional')),
ADD COLUMN IF NOT EXISTS default_stock_schema_id uuid REFERENCES catalog_dimension_schemas(id),
ADD COLUMN IF NOT EXISTS default_stock_uom_code text,
ADD COLUMN IF NOT EXISTS default_logistics_profile jsonb DEFAULT '[]'::jsonb;

COMMENT ON COLUMN catalog_dimension_schemas.default_stock_strategy IS 'Strategy for stock control: same_as_pricing, unitary, or dimensional';
COMMENT ON COLUMN catalog_dimension_schemas.default_logistics_profile IS 'JSON array of logistics metrics, e.g. [{ "metric": "WEIGHT", "schemaId": "...", "uomCode": "kg" }]';
