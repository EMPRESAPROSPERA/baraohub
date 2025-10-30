-- Corrigir essências de produtos já importados com wood_essence null ou incorreto
-- Baseado no nome do produto ou bitola

-- 1. CAMBARÁ ROSA (com ou sem acento)
UPDATE products 
SET wood_essence = 'CAMBARA ROSA'
WHERE hub_company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
  AND (
    wood_essence IS NULL 
    OR wood_essence = 'CAMBARÁ' 
    OR wood_essence = 'CAMBARA'
    OR wood_essence = 'Cambará'
    OR wood_essence = 'Cambara'
  )
  AND (
    name ILIKE '%cambara%' 
    OR name ILIKE '%cambará%'
    OR wood_caliber ILIKE '%cambara%'
    OR wood_caliber = 'Cambara'
  );

-- 2. GARAPEIRA
UPDATE products 
SET wood_essence = 'GARAPEIRA'
WHERE hub_company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
  AND (wood_essence IS NULL OR wood_essence != 'GARAPEIRA')
  AND (
    name ILIKE '%garapeira%' 
    OR wood_caliber ILIKE '%garapeira%'
    OR wood_caliber = 'Garapeira'
  );

-- 3. CEDRINHO
UPDATE products 
SET wood_essence = 'CEDRINHO'
WHERE hub_company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
  AND (wood_essence IS NULL OR wood_essence != 'CEDRINHO')
  AND (
    name ILIKE '%cedrinho%' 
    OR wood_caliber ILIKE '%cedrinho%'
    OR wood_caliber = 'Cedrinho'
  );

-- 4. CUMARU
UPDATE products 
SET wood_essence = 'CUMARU'
WHERE hub_company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
  AND (wood_essence IS NULL OR wood_essence != 'CUMARU')
  AND (
    name ILIKE '%cumaru%' 
    OR wood_caliber ILIKE '%cumaru%'
    OR wood_caliber = 'Cumaru '
  );

-- 5. EUCALIPTO (sem "tratado")
UPDATE products 
SET wood_essence = 'EUCALIPTO'
WHERE hub_company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
  AND wood_essence IS NULL
  AND name ILIKE '%eucalipto%'
  AND name NOT ILIKE '%tratado%';

-- 6. EUCALIPTO TRATADO
UPDATE products 
SET wood_essence = 'EUCALIPTO TRATADO'
WHERE hub_company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
  AND (wood_essence IS NULL OR wood_essence = 'TRATADO')
  AND (
    name ILIKE '%eucalipto%tratado%' 
    OR name ILIKE '%tratado%'
    OR category ILIKE '%tratado%'
  );

-- 7. PINUS (diversos)
UPDATE products 
SET wood_essence = 'PINUS'
WHERE hub_company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
  AND wood_essence IS NULL
  AND (
    name ILIKE '%pinus%'
    OR category ILIKE '%pinus%'
  );

-- 8. ANGELIM
UPDATE products 
SET wood_essence = 'ANGELIM'
WHERE hub_company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
  AND wood_essence IS NULL
  AND name ILIKE '%angelim%';