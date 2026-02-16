-- Standard Dimensions (Bitolas Padrão)
CREATE TABLE IF NOT EXISTS mod_stock.standard_dimensions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hub_company_id UUID NOT NULL,
    width NUMERIC(10,2) NOT NULL,
    thickness NUMERIC(10,2) NOT NULL,
    label VARCHAR(50), 
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT unique_standard_dimension UNIQUE (hub_company_id, width, thickness)
);

-- Standard Lengths (Comprimentos Padrão)
CREATE TABLE IF NOT EXISTS mod_stock.standard_lengths (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hub_company_id UUID NOT NULL,
    length NUMERIC(10,2) NOT NULL,
    label VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT unique_standard_length UNIQUE (hub_company_id, length)

);

-- Enable RLS
ALTER TABLE mod_stock.standard_dimensions ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_stock.standard_lengths ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Enable all access for authenticated users" ON mod_stock.standard_dimensions
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Enable all access for authenticated users" ON mod_stock.standard_lengths
    FOR ALL TO authenticated USING (true) WITH CHECK (true);
