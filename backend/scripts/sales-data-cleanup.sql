-- CLEANUP SCRIPT: Sales Data Integrity
-- Objetivo: Remover registros órfãos para preparar o banco para a adição de ON DELETE CASCADE
-- Data: 23/02/2026

BEGIN;

-- 1. Limpeza de itens órfãos (mod_comercial)
-- Embora o banco já tenha CASCADE, rodamos preventivamente
DELETE FROM mod_comercial.orcamentos_itens
WHERE quote_id NOT IN (SELECT id FROM mod_comercial.orcamentos_propostas);

-- 2. Limpeza de parcelas órfãs (mod_finance)
-- Relacionamento com o novo schema (mod_comercial)
DELETE FROM mod_finance.installments
WHERE mod_quote_id IS NOT NULL 
  AND mod_quote_id NOT IN (SELECT id FROM mod_comercial.orcamentos_propostas)
  AND mod_quote_id NOT IN (SELECT id FROM mod_crm.orcamentos);

-- Relacionamento com o schema legado (mod_crm)
DELETE FROM mod_finance.installments
WHERE quote_id IS NOT NULL 
  AND quote_id NOT IN (SELECT id FROM mod_crm.quotes_legacy);

COMMIT;

-- Verificação final
SELECT 'Restantes em orcamentos_itens:' as check, COUNT(*) FROM mod_comercial.orcamentos_itens;
SELECT 'Restantes em installments:' as check, COUNT(*) FROM mod_finance.installments;
