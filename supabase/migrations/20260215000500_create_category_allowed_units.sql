-- ============================================================================
-- Create Category Allowed Units Table
-- Purpose: Implement Many-to-Many relationship for Category <-> Unit constraints
-- Schema: mod_stock
-- ============================================================================

BEGIN;

-- 1. Create the physical table in mod_stock
CREATE TABLE IF NOT EXISTS mod_stock.category_allowed_units (
    category_id uuid NOT NULL,
    unit_code text NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    
    CONSTRAINT category_allowed_units_pkey PRIMARY KEY (category_id, unit_code),
    
    CONSTRAINT fk_category 
        FOREIGN KEY (category_id) 
        REFERENCES mod_stock.categories(id) 
        ON DELETE CASCADE,
        
    CONSTRAINT fk_unit 
        FOREIGN KEY (unit_code) 
        REFERENCES core.units(code) 
        ON DELETE CASCADE
);

-- 2. Enable RLS
ALTER TABLE mod_stock.category_allowed_units ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS Policies
-- Allow read access for authenticated users
CREATE POLICY "Allow read access for authenticated users"
ON mod_stock.category_allowed_units
FOR SELECT
TO authenticated
USING (true);

-- Allow write access for authenticated users (assuming app logic handles permission checks via UI/API roles)
CREATE POLICY "Allow insert access for authenticated users"
ON mod_stock.category_allowed_units
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Allow delete access for authenticated users"
ON mod_stock.category_allowed_units
FOR DELETE
TO authenticated
USING (true);

-- 4. Create Standard View in Public (Gold Standard Architecture)
CREATE OR REPLACE VIEW public.vw_mod_stock_category_allowed_units
WITH (security_invoker = true) AS 
SELECT * FROM mod_stock.category_allowed_units;

-- 5. Grant Permissions
GRANT ALL ON mod_stock.category_allowed_units TO postgres, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON mod_stock.category_allowed_units TO authenticated;

GRANT ALL ON public.vw_mod_stock_category_allowed_units TO postgres, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_category_allowed_units TO authenticated;

COMMIT;
