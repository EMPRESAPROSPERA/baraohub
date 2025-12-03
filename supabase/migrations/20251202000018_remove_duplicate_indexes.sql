-- ============================================================================
-- MIGRATION: Remover Índices Duplicados
-- Problema: Índices duplicados ocupam espaço e degradam performance de writes
-- Solução: Manter apenas um índice por coluna/combinação
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. cost_profiles - Índices duplicados em product_id
-- ============================================================================

-- Verificar qual índice manter (geralmente o mais antigo ou com nome mais descritivo)
-- Removendo idx_cost_profiles_product_id (nome genérico)
DROP INDEX IF EXISTS public.idx_cost_profiles_product_id;

-- Mantém: idx_cost_profiles_product

-- ============================================================================
-- 2. mod_comercial_orcamentos_itens - Índices duplicados em quote_id
-- ============================================================================

-- Removendo idx_orcamentos_itens_quote_id (nome antigo)
DROP INDEX IF EXISTS public.idx_orcamentos_itens_quote_id;

-- Mantém: idx_mod_com_orc_itens_quote_id (nome padronizado)

COMMIT;

-- ============================================================================
-- RESULTADO:
-- - 2 índices duplicados removidos
-- - Espaço liberado em disco
-- - Performance de INSERT/UPDATE/DELETE melhorada
-- ============================================================================


