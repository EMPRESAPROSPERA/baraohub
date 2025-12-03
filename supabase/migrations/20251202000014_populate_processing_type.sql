-- ============================================================================
-- MIGRATION: Preencher campo processing_type nos produtos existentes
-- Classifica produtos em: madeira_serrada, madeira_beneficiada, produto_acabado
-- ============================================================================

BEGIN;

-- Atualizar produtos para MADEIRA_SERRADA (produtos básicos serrados)
UPDATE mod_estoque_produto
SET processing_type = 'madeira_serrada'
WHERE processing_type IS NULL
  AND is_active = true
  AND (
    LOWER(name) LIKE '%prancha%' OR
    LOWER(name) LIKE '%tabua%' OR
    LOWER(name) LIKE '%tábua%' OR
    LOWER(name) LIKE '%viga%' OR
    LOWER(name) LIKE '%caibro%' OR
    LOWER(name) LIKE '%sarrafo%' OR
    LOWER(name) LIKE '%pontalete%' OR
    LOWER(name) LIKE '%dormente%' OR
    LOWER(name) LIKE '%tora%' OR
    LOWER(name) LIKE '%eucalipto%'
  );

-- Atualizar produtos para MADEIRA_BENEFICIADA (produtos processados/beneficiados)
UPDATE mod_estoque_produto
SET processing_type = 'madeira_beneficiada'
WHERE processing_type IS NULL
  AND is_active = true
  AND (
    LOWER(name) LIKE '%deck%' OR
    LOWER(name) LIKE '%forro%' OR
    LOWER(name) LIKE '%rodapé%' OR
    LOWER(name) LIKE '%rodape%' OR
    LOWER(name) LIKE '%lambri%' OR
    LOWER(name) LIKE '%lambril%' OR
    LOWER(name) LIKE '%meia%cana%' OR
    LOWER(name) LIKE '%manta%' OR
    LOWER(name) LIKE '%taco%' OR
    LOWER(name) LIKE '%régua%' OR
    LOWER(name) LIKE '%regua%' OR
    LOWER(name) LIKE '%cordão%' OR
    LOWER(name) LIKE '%cordao%' OR
    LOWER(name) LIKE '%baguete%'
  );

-- Atualizar produtos para PRODUTO_ACABADO (móveis e produtos finais)
UPDATE mod_estoque_produto
SET processing_type = 'produto_acabado'
WHERE processing_type IS NULL
  AND is_active = true
  AND (
    LOWER(name) LIKE '%mesa%' OR
    LOWER(name) LIKE '%banqueta%' OR
    LOWER(name) LIKE '%coluna%' OR
    LOWER(name) LIKE '%batente%' OR
    LOWER(name) LIKE '%porta%' OR
    LOWER(name) LIKE '%cadeira%' OR
    LOWER(name) LIKE '%arcaz%' OR
    LOWER(name) LIKE '%armario%' OR
    LOWER(name) LIKE '%armário%' OR
    LOWER(name) LIKE '%banco%' OR
    LOWER(name) LIKE '%aparador%' OR
    LOWER(name) LIKE '%escrivaninha%' OR
    LOWER(name) LIKE '%guarnição%' OR
    LOWER(name) LIKE '%guarnicao%' OR
    LOWER(name) LIKE '%janela%' OR
    LOWER(name) LIKE '%portão%' OR
    LOWER(name) LIKE '%portao%' OR
    LOWER(name) LIKE '%ombreira%' OR
    LOWER(name) LIKE '%esquadria%'
  );

-- Produtos que não se encaixam em nenhuma categoria (materiais diversos, ferragens, etc.)
-- Vão ficar como produto_acabado por padrão se ainda tiverem NULL
UPDATE mod_estoque_produto
SET processing_type = 'produto_acabado'
WHERE processing_type IS NULL
  AND is_active = true;

-- Adicionar comentário explicativo
COMMENT ON COLUMN mod_estoque_produto.processing_type IS 
  'Tipo de processamento do produto: madeira_serrada (básico), madeira_beneficiada (processado), produto_acabado (final/móvel). Usado para filtrar produtos na distribuição DOF.';

COMMIT;

-- ============================================================================
-- RELATÓRIO: Ver resultado da classificação
-- ============================================================================
DO $$
DECLARE
  v_serrada INTEGER;
  v_beneficiada INTEGER;
  v_acabado INTEGER;
  v_total INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_serrada FROM mod_estoque_produto WHERE processing_type = 'madeira_serrada' AND is_active = true;
  SELECT COUNT(*) INTO v_beneficiada FROM mod_estoque_produto WHERE processing_type = 'madeira_beneficiada' AND is_active = true;
  SELECT COUNT(*) INTO v_acabado FROM mod_estoque_produto WHERE processing_type = 'produto_acabado' AND is_active = true;
  SELECT COUNT(*) INTO v_total FROM mod_estoque_produto WHERE is_active = true;
  
  RAISE NOTICE 'CLASSIFICAÇÃO CONCLUÍDA:';
  RAISE NOTICE '  - Madeira Serrada: % produtos', v_serrada;
  RAISE NOTICE '  - Madeira Beneficiada: % produtos', v_beneficiada;
  RAISE NOTICE '  - Produto Acabado: % produtos', v_acabado;
  RAISE NOTICE '  - TOTAL: % produtos classificados', v_total;
END $$;


