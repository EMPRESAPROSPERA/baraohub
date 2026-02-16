-- Migration: Refine Materials Architecture (Big Tech Standard)
-- Date: 2026-02-15
-- Author: Antigravity

-- 1. Add material_type to mod_stock.materials
ALTER TABLE mod_stock.materials 
ADD COLUMN IF NOT EXISTS material_type text;

-- 2. Migrate Data (Smart Mapping)
-- Reset first
UPDATE mod_stock.materials SET material_type = 'other';

-- Broad Categories
UPDATE mod_stock.materials SET material_type = 'wood' WHERE is_base_material = true;
UPDATE mod_stock.materials SET material_type = 'other' WHERE is_base_material = false;

-- Specific Overrides based on Name Patterns
UPDATE mod_stock.materials SET material_type = 'board' 
WHERE name ILIKE '%MDF%' 
   OR name ILIKE '%MDP%' 
   OR name ILIKE '%OSB%' 
   OR name ILIKE '%COMPENSADO%';

UPDATE mod_stock.materials SET material_type = 'metal' 
WHERE name ILIKE '%AÇO%' 
   OR name ILIKE '%FERRO%' 
   OR name ILIKE '%ALUMÍNIO%' 
   OR name ILIKE '%INOX%' 
   OR name ILIKE '%LATÃO%'
   OR name ILIKE '%METAL%';

UPDATE mod_stock.materials SET material_type = 'glass' 
WHERE name ILIKE '%VIDRO%' 
   OR name ILIKE '%ESPELHO%';

UPDATE mod_stock.materials SET material_type = 'fabric' 
WHERE name ILIKE '%TECIDO%' 
   OR name ILIKE '%LINHO%' 
   OR name ILIKE '%VELUDO%' 
   OR name ILIKE '%SUEDE%' 
   OR name ILIKE '%COURO%';

-- 3. Recreate category_allowed_materials with hub_company_id (Multi-tenant)
DROP TABLE IF EXISTS mod_stock.category_allowed_materials CASCADE;

CREATE TABLE mod_stock.category_allowed_materials (
    hub_company_id uuid NOT NULL references mod_crm.companies(id),
    category_id uuid NOT NULL references mod_stock.categories(id) ON DELETE CASCADE,
    material_id uuid NOT NULL references mod_stock.materials(id) ON DELETE CASCADE,
    created_at timestamp with time zone DEFAULT now(),
    PRIMARY KEY (hub_company_id, category_id, material_id)
);

CREATE INDEX idx_cat_allowed_mat_tenant_cat ON mod_stock.category_allowed_materials(hub_company_id, category_id);
CREATE INDEX idx_cat_allowed_mat_tenant_mat ON mod_stock.category_allowed_materials(hub_company_id, material_id);

-- Enable RLS
ALTER TABLE mod_stock.category_allowed_materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant Isolation" ON mod_stock.category_allowed_materials
    USING (hub_company_id = (current_setting('app.current_company_id'::text))::uuid);

-- 4. Create catalog_item_materials (Composition)
CREATE TABLE IF NOT EXISTS mod_stock.catalog_item_materials (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    hub_company_id uuid NOT NULL references mod_crm.companies(id),
    catalog_item_id uuid NOT NULL references mod_stock.catalog_items(id) ON DELETE CASCADE,
    material_id uuid NOT NULL references mod_stock.materials(id) ON DELETE RESTRICT,
    role text NOT NULL CHECK (role IN ('primary', 'structure', 'finish', 'upholstery', 'component', 'core')),
    quantity numeric,
    percentage numeric CHECK (percentage BETWEEN 0 AND 100),
    notes text,
    created_at timestamp with time zone DEFAULT now(),
    UNIQUE(hub_company_id, catalog_item_id, material_id, role)
);

CREATE INDEX idx_item_mat_tenant_item ON mod_stock.catalog_item_materials(hub_company_id, catalog_item_id);

-- Enable RLS
ALTER TABLE mod_stock.catalog_item_materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant Isolation" ON mod_stock.catalog_item_materials
    USING (hub_company_id = (current_setting('app.current_company_id'::text))::uuid);

-- 5. Create Views for Frontend (Standardized)

-- View for Allowed Materials
CREATE OR REPLACE VIEW public.vw_mod_stock_category_allowed_materials AS
SELECT 
    cam.hub_company_id,
    cam.category_id,
    cam.material_id,
    m.name as material_name,
    m.material_type
FROM mod_stock.category_allowed_materials cam
JOIN mod_stock.materials m ON cam.material_id = m.id;

-- Grant permissions
GRANT SELECT ON public.vw_mod_stock_category_allowed_materials TO service_role, authenticated;
GRANT ALL ON TABLE mod_stock.category_allowed_materials TO service_role, authenticated;
GRANT ALL ON TABLE mod_stock.catalog_item_materials TO service_role, authenticated;
