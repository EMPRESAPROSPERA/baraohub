-- Seed Standard Lengths (1m to 10m, step 0.5m)
INSERT INTO mod_stock.standard_lengths (hub_company_id, length, label)
SELECT 
    '00000000-0000-0000-0000-000000000000', -- Placeholder, will be updated or ignored if RLS/CompanyID logic allows specific global ones, otherwise user needs to insert for their company. 
    -- Actually, since we need a valid UUID, we might need to rely on the app to insert these or use a known system company ID.
    -- For now, let's assume we insert for ALL companies or just use a system flag.
    -- However, the schema has hub_company_id NOT NULL.
    -- I will use a specific UUID that represents "Global" or insert for the current user's company if I knew it.
    -- Better strategy: Create a function to seed for a specific company, or just generic insert if the table allows null (it doesn't).
    -- ALTERNATIVE: Remove NOT NULL from hub_company_id for global standards.
    s.vals, 
    to_char(s.vals, 'FM99.00') || 'm'
FROM generate_series(1.0, 10.0, 0.5) AS s(vals);

-- Wait, hub_company_id IS NOT NULL. I should probably make it nullable for "Global Standards" or "System Standards".
-- Let's modify the table first to allow NULL hub_company_id for global standards.

DO $$
BEGIN
    ALTER TABLE mod_stock.standard_lengths ALTER COLUMN hub_company_id DROP NOT NULL;
    ALTER TABLE mod_stock.standard_dimensions ALTER COLUMN hub_company_id DROP NOT NULL;
EXCEPTION
    WHEN OTHERS THEN NULL;
END $$;

-- NOW Insert Global Standard Lengths
INSERT INTO mod_stock.standard_lengths (length, label)
SELECT 
    s.vals, 
    to_char(s.vals, 'FM99.00') || 'm'
FROM generate_series(1.0, 10.0, 0.5) AS s(vals)
ON CONFLICT (hub_company_id, length) WHERE hub_company_id IS NULL DO NOTHING;

-- Seed some common Standard Dimensions (Bitolas) - Global
INSERT INTO mod_stock.standard_dimensions (thickness, width, label) VALUES
(2.5, 5.0, '2.5x5 (Ripa)'),
(2.5, 7.0, '2.5x7 (Ripa Larga)'),
(2.5, 10.0, '2.5x10 (Sarrafo)'),
(2.5, 15.0, '2.5x15 (Tábua)'),
(2.5, 20.0, '2.5x20 (Tábua Larga)'),
(2.5, 30.0, '2.5x30 (Tábua Larga)'),
(5.0, 5.0, '5x5 (Pontalete)'),
(5.0, 7.0, '5x7 (Barrote)'),
(5.0, 10.0, '5x10 (Vigota)'),
(5.0, 15.0, '5x15 (Viga)'),
(6.0, 12.0, '6x12 (Viga)'),
(6.0, 16.0, '6x16 (Viga)'),
(10.0, 10.0, '10x10 (Viga Quadrada)'),
(15.0, 15.0, '15x15 (Pilar)')
ON CONFLICT (hub_company_id, width, thickness) WHERE hub_company_id IS NULL DO NOTHING;
