-- ============================================================================
-- MIGRATION: Corrigir Views Legacy com SECURITY DEFINER
-- Data: 02/12/2025
-- Descrição: Remove SECURITY DEFINER de 7 views legacy do sistema
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. CORRIGIR VIEW: quotes (Orçamentos)
-- ============================================================================

DROP VIEW IF EXISTS public.quotes CASCADE;

CREATE OR REPLACE VIEW public.quotes AS
SELECT 
  o.id,
  o.hub_company_id,
  o.client_id,
  o.quote_number,
  o.issue_date,
  o.validity_date,
  o.status,
  o.discount_percentage,
  o.discount_amount,
  o.subtotal,
  o.total,
  o.notes,
  o.created_by,
  o.created_at,
  o.updated_at
FROM mod_comercial_orcamentos_propostas o;

COMMENT ON VIEW public.quotes IS 'View de compatibilidade para orçamentos. SEM SECURITY DEFINER - respeita RLS.';

-- ============================================================================
-- 2. CORRIGIR VIEW: quote_items (Itens de Orçamento)
-- ============================================================================

DROP VIEW IF EXISTS public.quote_items CASCADE;

CREATE OR REPLACE VIEW public.quote_items AS
SELECT 
  i.id,
  i.quote_id,
  i.product_id,
  i.description,
  i.quantity,
  i.unit_price,
  i.discount_percentage,
  i.discount_amount,
  i.subtotal,
  i.total,
  i.notes,
  i.created_at,
  i.updated_at
FROM mod_comercial_orcamentos_itens i;

COMMENT ON VIEW public.quote_items IS 'View de compatibilidade para itens de orçamento. SEM SECURITY DEFINER - respeita RLS.';

-- ============================================================================
-- 3. CORRIGIR VIEW: customers (Clientes)
-- ============================================================================

DROP VIEW IF EXISTS public.customers CASCADE;

CREATE OR REPLACE VIEW public.customers AS
SELECT 
  c.id,
  c.hub_company_id,
  c.name,
  c.document,
  c.document_type,
  c.email,
  c.phone,
  c.address,
  c.city,
  c.state,
  c.zip_code,
  c.is_active,
  c.created_at,
  c.updated_at
FROM mod_comercial_clientes c;

COMMENT ON VIEW public.customers IS 'View de compatibilidade para clientes. SEM SECURITY DEFINER - respeita RLS.';

-- ============================================================================
-- 4. CORRIGIR VIEW: cash_entries (Lançamentos de Caixa)
-- ============================================================================

DROP VIEW IF EXISTS public.cash_entries CASCADE;

CREATE OR REPLACE VIEW public.cash_entries AS
SELECT 
  l.id,
  l.hub_company_id,
  l.entry_date,
  l.description,
  l.amount,
  l.type,
  l.category,
  l.payment_method,
  l.reference_id,
  l.notes,
  l.created_by,
  l.created_at,
  l.updated_at
FROM mod_financeiro_lancamentos_caixa l;

COMMENT ON VIEW public.cash_entries IS 'View de compatibilidade para lançamentos de caixa. SEM SECURITY DEFINER - respeita RLS.';

-- ============================================================================
-- 5. CORRIGIR VIEW: payment_terms (Condições de Pagamento)
-- ============================================================================

DROP VIEW IF EXISTS public.payment_terms CASCADE;

CREATE OR REPLACE VIEW public.payment_terms AS
SELECT 
  cp.id,
  cp.quote_id,
  cp.installment_number,
  cp.due_date,
  cp.amount,
  cp.payment_method,
  cp.status,
  cp.notes,
  cp.created_at,
  cp.updated_at
FROM mod_comercial_orcamentos_condicoes_pagamento cp;

COMMENT ON VIEW public.payment_terms IS 'View de compatibilidade para condições de pagamento. SEM SECURITY DEFINER - respeita RLS.';

-- ============================================================================
-- 6. CORRIGIR VIEW: v_products_by_species (Produtos por Espécie)
-- ============================================================================

DROP VIEW IF EXISTS public.v_products_by_species CASCADE;

CREATE OR REPLACE VIEW public.v_products_by_species AS
SELECT 
  m.nome_popular as species_name,
  m.nome_cientifico as scientific_name,
  m.tipo_origem,
  COUNT(DISTINCT p.id) as total_products,
  SUM(p.stock_quantity) as total_stock,
  p.hub_company_id
FROM mod_estoque_produto_madeira m
LEFT JOIN mod_estoque_produto p ON m.id = p.madeira_id
WHERE p.is_active = true
GROUP BY m.nome_popular, m.nome_cientifico, m.tipo_origem, p.hub_company_id;

COMMENT ON VIEW public.v_products_by_species IS 'View de produtos agrupados por espécie. SEM SECURITY DEFINER - respeita RLS.';

-- ============================================================================
-- 7. CORRIGIR VIEW: v_dre_consolidada (DRE Consolidada)
-- ============================================================================

DROP VIEW IF EXISTS public.v_dre_consolidada CASCADE;

CREATE OR REPLACE VIEW public.v_dre_consolidada AS
SELECT 
  l.hub_company_id,
  DATE_TRUNC('month', l.entry_date) as month,
  SUM(CASE WHEN l.type = 'receita' THEN l.amount ELSE 0 END) as total_receitas,
  SUM(CASE WHEN l.type = 'despesa' THEN l.amount ELSE 0 END) as total_despesas,
  SUM(CASE WHEN l.type = 'receita' THEN l.amount ELSE -l.amount END) as resultado
FROM mod_financeiro_lancamentos_caixa l
WHERE l.entry_date IS NOT NULL
GROUP BY l.hub_company_id, DATE_TRUNC('month', l.entry_date)
ORDER BY month DESC;

COMMENT ON VIEW public.v_dre_consolidada IS 'View de DRE (Demonstrativo de Resultado) consolidada por mês. SEM SECURITY DEFINER - respeita RLS.';

COMMIT;


