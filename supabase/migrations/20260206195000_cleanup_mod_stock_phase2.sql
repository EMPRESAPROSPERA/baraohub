-- Migration: Cleanup mod_stock Schema (Phase 2 - Final - Fixed)
-- Description: Removes broken/duplicate tables and deprecates legacy ones (with CASCADE).

-- 1. Remover tabela Quebrada/Duplicada (Com CASCADE para remover views dependentes)
DROP TABLE IF EXISTS mod_stock.dof_saidas CASCADE;

-- 2. Deprecar (Renomear) tabela de saldo antiga
-- Verificar se ja nao foi renomeada para evitar erro
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'mod_stock' AND table_name = 'stock_balances') THEN
        ALTER TABLE mod_stock.stock_balances RENAME TO legacy_stock_balances;
    END IF;
END $$;

-- 3. Documentar Tags (Já que decidimos manter)
COMMENT ON TABLE mod_stock.tags IS 'Etiquetas Flexíveis (Ex: "Seca em Estufa", "Promoção"). Mantida para uso futuro.';
