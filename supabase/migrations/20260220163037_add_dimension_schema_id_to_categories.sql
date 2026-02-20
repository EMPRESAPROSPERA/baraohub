ALTER TABLE categories ADD COLUMN dimension_schema_id UUID REFERENCES catalog_dimension_schemas(id) ON DELETE SET NULL;
UPDATE categories SET dimension_schema_id = (SELECT id FROM catalog_dimension_schemas WHERE catalog_dimension_schemas.name = categories.dimension_schema AND catalog_dimension_schemas.hub_company_id = categories.hub_company_id) WHERE dimension_schema IS NOT NULL;
CREATE INDEX idx_categories_dimension_schema_id ON categories(dimension_schema_id);
