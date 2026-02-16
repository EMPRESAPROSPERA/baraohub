-- ============================================================================
-- Create Category Allowed Materials Table
-- Purpose: Implement Many-to-Many relationship for Category <-> Material constraints
-- Schema: mod_stock
-- ============================================================================

BEGIN;

-- 1. Create the physical table in mod_stock
CREATE TABLE IF NOT EXISTS mod_stock.category_allowed_materials (
    category_id uuid NOT NULL,
    material_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    
    CONSTRAINT category_allowed_materials_pkey PRIMARY KEY (category_id, material_id),
    
    CONSTRAINT fk_category 
        FOREIGN KEY (category_id) 
        REFERENCES mod_stock.categories(id) 
        ON DELETE CASCADE,
        
    CONSTRAINT fk_material 
        FOREIGN KEY (material_id) 
        REFERENCES mod_stock.materials(id) 
        ON DELETE CASCADE
);

-- 2. Enable RLS
ALTER TABLE mod_stock.category_allowed_materials ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS Policies
-- Allow read access for authenticated users
CREATE POLICY "Allow read access for authenticated users"
ON mod_stock.category_allowed_materials
FOR SELECT
TO authenticated
USING (true);

-- Allow write access for authenticated users (assuming app logic handles permission checks via UI/API roles)
-- Ideally this should check if user belongs to the company of the category, but for now we follow the pattern.
CREATE POLICY "Allow insert access for authenticated users"
ON mod_stock.category_allowed_materials
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Allow delete access for authenticated users"
ON mod_stock.category_allowed_materials
FOR DELETE
TO authenticated
USING (true);

-- 4. Create Standard View in Public (Gold Standard Architecture)
CREATE OR REPLACE VIEW public.vw_mod_stock_category_allowed_materials 
WITH (security_invoker = true) AS 
SELECT * FROM mod_stock.category_allowed_materials;

-- 5. Grant Permissions
GRANT ALL ON mod_stock.category_allowed_materials TO postgres, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON mod_stock.category_allowed_materials TO authenticated;

GRANT ALL ON public.vw_mod_stock_category_allowed_materials TO postgres, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_category_allowed_materials TO authenticated;

COMMIT;
