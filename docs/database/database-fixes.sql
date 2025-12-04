-- ============================================================================
-- SCRIPT DE CORREÇÕES DE BANCO DE DADOS - FLUXOS CRÍTICOS
-- ============================================================================
-- Data: 2025-01-18
-- Objetivo: Corrigir Foreign Keys ausentes que causam erros PGRST200 em JOINs
-- 
-- IMPORTANTE: Este script NÃO será executado automaticamente.
-- Ele documenta as correções necessárias para referência futura.
-- ============================================================================

-- ============================================================================
-- 1. FOREIGN KEY: mod_comercial_orcamentos_itens → mod_comercial_orcamentos_propostas
-- ============================================================================
-- Problema: Erro PGRST200 ao fazer JOIN entre itens e orçamentos
-- Solução: Criar FK para permitir nested selects
-- ============================================================================

ALTER TABLE mod_comercial_orcamentos_itens
ADD CONSTRAINT fk_orcamentos_itens_quote
FOREIGN KEY (quote_id) 
REFERENCES mod_comercial_orcamentos_propostas(id)
ON DELETE CASCADE;

-- Índice para melhorar performance do JOIN
CREATE INDEX IF NOT EXISTS idx_orcamentos_itens_quote_id 
ON mod_comercial_orcamentos_itens(quote_id);


-- ============================================================================
-- 2. VALIDAÇÃO: Foreign Keys de mod_erp_stock_dof_lotes
-- ============================================================================
-- As FKs abaixo já foram criadas em migration anterior (20251117224514)
-- Esta seção apenas documenta para confirmação:
-- ============================================================================

-- ✅ FK supplier_id → suppliers(id)
-- ALTER TABLE mod_erp_stock_dof_lotes
-- ADD CONSTRAINT fk_dof_lotes_supplier
-- FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL;

-- ✅ FK product_id → products(id)
-- ALTER TABLE mod_erp_stock_dof_lotes
-- ADD CONSTRAINT fk_dof_lotes_product
-- FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;

-- ✅ FK species_id → species_catalog(id)
-- ALTER TABLE mod_erp_stock_dof_lotes
-- ADD CONSTRAINT fk_dof_lotes_species
-- FOREIGN KEY (species_id) REFERENCES species_catalog(id) ON DELETE SET NULL;

-- Índices para melhorar performance dos JOINs DOF
CREATE INDEX IF NOT EXISTS idx_dof_lotes_supplier_id 
ON mod_erp_stock_dof_lotes(supplier_id);

CREATE INDEX IF NOT EXISTS idx_dof_lotes_product_id 
ON mod_erp_stock_dof_lotes(product_id);

CREATE INDEX IF NOT EXISTS idx_dof_lotes_species_id 
ON mod_erp_stock_dof_lotes(species_id);


-- ============================================================================
-- 3. ÍNDICES ADICIONAIS PARA PERFORMANCE
-- ============================================================================
-- Melhorar performance de queries frequentes
-- ============================================================================

-- Índice para filtro por empresa em DOFs
CREATE INDEX IF NOT EXISTS idx_dof_lotes_company_id 
ON mod_erp_stock_dof_lotes(hub_company_id);

-- Índice para filtro por status em DOFs
CREATE INDEX IF NOT EXISTS idx_dof_lotes_status 
ON mod_erp_stock_dof_lotes(status);

-- Índice composto para queries filtradas por empresa + status
CREATE INDEX IF NOT EXISTS idx_dof_lotes_company_status 
ON mod_erp_stock_dof_lotes(hub_company_id, status);

-- Índice para ordens de produção por empresa
CREATE INDEX IF NOT EXISTS idx_production_orders_company_id 
ON production_orders(hub_company_id);

-- Índice composto para ordens filtradas por empresa + status
CREATE INDEX IF NOT EXISTS idx_production_orders_company_status 
ON production_orders(hub_company_id, status);


-- ============================================================================
-- VALIDAÇÃO PÓS-EXECUÇÃO
-- ============================================================================
-- Execute as queries abaixo para validar que os JOINs funcionam:
-- ============================================================================

-- Validar JOIN de orçamentos com itens:
-- SELECT 
--   op.*,
--   oi.* 
-- FROM mod_comercial_orcamentos_propostas op
-- LEFT JOIN mod_comercial_orcamentos_itens oi ON oi.quote_id = op.id
-- LIMIT 5;

-- Validar JOIN de DOF com supplier/product/species:
-- SELECT 
--   d.*,
--   s.name as supplier_name,
--   p.name as product_name,
--   sp.popular_name as species_name
-- FROM mod_erp_stock_dof_lotes d
-- LEFT JOIN suppliers s ON d.supplier_id = s.id
-- LEFT JOIN products p ON d.product_id = p.id
-- LEFT JOIN species_catalog sp ON d.species_id = sp.id
-- LIMIT 5;
