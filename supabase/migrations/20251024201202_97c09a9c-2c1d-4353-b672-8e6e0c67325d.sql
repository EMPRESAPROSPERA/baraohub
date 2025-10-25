-- Unificar e normalizar todas as essências de madeira
-- 1. PINUS: Unificar "Pinus Tratado", "Pinus com Nó", "Pinus sem Nó" → "PINUS"
UPDATE products 
SET wood_essence = 'PINUS'
WHERE wood_essence IN ('Pinus Tratado', 'Pinus com Nó', 'Pinus sem Nó', 'Pinus');

-- 2. EUCALIPTO TRATADO: Unificar "Tratado" → "EUCALIPTO TRATADO"
UPDATE products 
SET wood_essence = 'EUCALIPTO TRATADO'
WHERE wood_essence = 'Tratado';

-- 3. CUMARU: Normalizar variações
UPDATE products 
SET wood_essence = 'CUMARU'
WHERE wood_essence IN ('Cumaru ', 'Cumaru Mesclado');

-- 4. GARAPEIRA: Normalizar
UPDATE products 
SET wood_essence = 'GARAPEIRA'
WHERE wood_essence = 'Garapeira';

-- 5. ANGELIM: Normalizar
UPDATE products 
SET wood_essence = 'ANGELIM'
WHERE wood_essence = 'Angelim';

-- 6. CEDRINHO: Normalizar
UPDATE products 
SET wood_essence = 'CEDRINHO'
WHERE wood_essence = 'Cedrinho';

-- 7. Limpar valores inválidos (não são essências de madeira)
UPDATE products 
SET wood_essence = NULL
WHERE wood_essence IN ('2 Face ', '4 Face ', 'Comum ', 'Cupinicida', 'Deck ', 'Escora de Laje ', 'Montana ', 'Plastificado');

-- 8. Adicionar comentário explicativo
COMMENT ON COLUMN products.wood_essence IS 'Essência padronizada: CAMBARA ROSA, CEDRINHO, CUMARU, EUCALIPTO, EUCALIPTO TRATADO, GARAPEIRA, ANGELIM, PINUS';