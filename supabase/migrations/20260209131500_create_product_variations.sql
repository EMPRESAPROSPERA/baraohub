-- Create product_variations table
CREATE TABLE IF NOT EXISTS mod_stock.product_variations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES mod_stock.catalog_items(id) ON DELETE CASCADE,
    width NUMERIC(10, 2) NOT NULL,
    thickness NUMERIC(10, 2) NOT NULL,
    allow_dynamic_lengths BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Ensure unique dimensions per product
    CONSTRAINT unique_product_dimensions UNIQUE (product_id, width, thickness)
);

-- Create product_variation_lengths table
CREATE TABLE IF NOT EXISTS mod_stock.product_variation_lengths (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    variation_id UUID NOT NULL REFERENCES mod_stock.product_variations(id) ON DELETE CASCADE,
    length NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Ensure unique length per variation
    CONSTRAINT unique_variation_length UNIQUE (variation_id, length)
);

-- Enable RLS
ALTER TABLE mod_stock.product_variations ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_stock.product_variation_lengths ENABLE ROW LEVEL SECURITY;

-- Create policies (allow all for authenticated users for now, matching existing pattern)
CREATE POLICY "Enable all access for authenticated users" ON mod_stock.product_variations
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Enable all access for authenticated users" ON mod_stock.product_variation_lengths
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Create trigger for updated_at using moddatetime extension (assuming it's available)
-- If not available, we can create a simple function, but let's try moddatetime first as it's standard in Supabase
CREATE EXTENSION IF NOT EXISTS moddatetime SCHEMA extensions;

CREATE TRIGGER update_product_variations_modtime
    BEFORE UPDATE ON mod_stock.product_variations
    FOR EACH ROW EXECUTE FUNCTION extensions.moddatetime (updated_at);
