-- ============================================================================
-- Story 7.2: Fix Product Variations Schema - ADD hub_company_id
-- ============================================================================
-- Data: 2026-02-26
-- Objetivo: Adicionar hub_company_id à tabela product_variations para multi-tenancy
-- ============================================================================

-- PASSO 1: Adicionar coluna hub_company_id (NULLABLE primeiro)
ALTER TABLE "product_variations"
ADD COLUMN IF NOT EXISTS "hub_company_id" UUID;

-- PASSO 2: Popular hub_company_id baseado em product_id
-- (Associar cada variação ao mesmo hub_company_id do seu produto)
UPDATE "product_variations" pv
SET "hub_company_id" = p."hub_company_id"
FROM "catalog_items" p
WHERE pv."product_id" = p.id
AND pv."hub_company_id" IS NULL;

-- PASSO 3: Verificar quantos registros ficaram NULL
-- (Se houver NULLs, pode indicar produto órfão)
-- SELECT COUNT(*) as "records_with_null_hub_company_id"
-- FROM "product_variations"
-- WHERE "hub_company_id" IS NULL;

-- PASSO 4: Se ainda houver NULLs (orfãos), usar um company_id padrão
-- Descomente se necessário:
-- UPDATE "product_variations"
-- SET "hub_company_id" = (SELECT id FROM "core_hub_companies" LIMIT 1)
-- WHERE "hub_company_id" IS NULL;

-- PASSO 5: Agora fazer a coluna NOT NULL
ALTER TABLE "product_variations"
ALTER COLUMN "hub_company_id" SET NOT NULL;

-- PASSO 6: Adicionar Foreign Key constraint
ALTER TABLE "product_variations"
ADD CONSTRAINT "fk_product_variations_hub_company_id"
FOREIGN KEY ("hub_company_id")
REFERENCES "core_hub_companies"(id)
ON DELETE CASCADE;

-- PASSO 7: Criar índice para performance
CREATE INDEX IF NOT EXISTS "idx_product_variations_hub_company_id"
ON "product_variations"("hub_company_id");

-- PASSO 8: Criar índice composto (product_id + hub_company_id)
CREATE INDEX IF NOT EXISTS "idx_product_variations_product_company"
ON "product_variations"("product_id", "hub_company_id");

-- PASSO 9: RLS Policy para isolamento por tenant
DROP POLICY IF EXISTS "product_variations_tenant_isolation" ON "product_variations";

CREATE POLICY "product_variations_tenant_isolation"
ON "product_variations"
FOR ALL
USING (
  "hub_company_id" IN (
    SELECT "hub_company_id"
    FROM "core_hub_companies"
    WHERE id = (auth.jwt() ->> 'company_id')::uuid
  )
);

-- PASSO 10: Habilitar RLS se não estiver
ALTER TABLE "product_variations" ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Validação Final
-- ============================================================================
-- Execute após migração:
-- SELECT COUNT(*) as total_records,
--        COUNT(DISTINCT "hub_company_id") as unique_companies,
--        COUNT(CASE WHEN "hub_company_id" IS NULL THEN 1 END) as null_records
-- FROM "product_variations";
