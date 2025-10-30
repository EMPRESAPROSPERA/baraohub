-- Migration: Adicionar hub_company_id à tabela payment_terms para suportar sistema novo
-- Data: 2025-10-30
-- Descrição: Migrar payment_terms para usar core_hub_companies (sistema multi-tenant novo)

-- 1. Adicionar coluna hub_company_id
ALTER TABLE payment_terms 
ADD COLUMN IF NOT EXISTS hub_company_id uuid REFERENCES core_hub_companies(id);

-- 2. Criar índice para melhor performance
CREATE INDEX IF NOT EXISTS idx_payment_terms_hub_company_id 
ON payment_terms(hub_company_id);

-- 3. Migrar dados existentes: copiar company_id para hub_company_id
-- (Assumindo que os IDs das empresas foram mantidos iguais na migração)
UPDATE payment_terms pt
SET hub_company_id = pt.company_id
WHERE hub_company_id IS NULL
  AND EXISTS (
    SELECT 1 FROM core_hub_companies chc 
    WHERE chc.id = pt.company_id
  );

-- 4. Comentário para documentação
COMMENT ON COLUMN payment_terms.hub_company_id IS 
  '✅ FK para core_hub_companies (sistema novo). Use este campo ao invés de company_id.';

COMMENT ON COLUMN payment_terms.company_id IS 
  '⚠️ DEPRECATED - FK para companies (sistema antigo). Use hub_company_id.';

