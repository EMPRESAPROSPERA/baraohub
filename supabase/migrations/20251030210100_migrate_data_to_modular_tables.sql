-- ============================================================================
-- Migração: Migrar dados para tabelas modulares
-- Data: 2025-10-30
-- Descrição: Copiar dados das tabelas antigas para novas (excluindo dados falsos)
-- ============================================================================

-- ============================================================================
-- 1. MIGRAR CLIENTES (apenas legítimos - 407 esperados)
-- ============================================================================

INSERT INTO mod_comercial_clientes (
  id, name, document, phone, email, address, 
  street_type, street_name, number, block, lot, neighborhood, 
  condominium, km, city, customer_type, hub_company_id, 
  hub_unit_id, company_id, is_active, created_at, updated_at
)
SELECT 
  id, name, document, phone, email, address,
  street_type, street_name, number, block, lot, neighborhood,
  condominium, km, city, customer_type, hub_company_id,
  hub_unit_id, company_id, true as is_active, created_at, updated_at
FROM customers
WHERE id != 'd0c83e33-25fd-4e79-a72a-c023c12961cc' -- Excluir "Cliente não identificado"
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. MIGRAR PAYMENT TERMS (10 esperados)
-- ============================================================================

INSERT INTO mod_comercial_orcamentos_condicoes_pagamento (
  id, name, description, hub_company_id, company_id,
  is_active, created_at, updated_at
)
SELECT 
  id, name, description, hub_company_id, company_id,
  is_active, created_at, updated_at
FROM payment_terms
ON CONFLICT (hub_company_id, name) DO NOTHING;

-- ============================================================================
-- 3. MIGRAR ORÇAMENTOS (apenas legítimos - 600 esperados)
-- ============================================================================

INSERT INTO mod_comercial_orcamentos_propostas (
  id, customer_id, hub_company_id, hub_unit_id, company_id,
  quote_type, status, document_number,
  gross_amount, discount_amount, net_amount, card_fee_amount,
  amount_to_receive, received_amount, total,
  salesperson_id, salesperson_name, payment_method_id, payment_terms,
  valid_until, due_date, sale_date, sale_type,
  customer_name, customer_phone, customer_email, notes, pdf_url,
  financial_entry_id, created_at, updated_at
)
SELECT 
  id, customer_id, hub_company_id, hub_unit_id, company_id,
  quote_type, status, document_number,
  gross_amount, discount_amount, net_amount, card_fee_amount,
  amount_to_receive, received_amount, total,
  salesperson_id, salesperson_name, payment_method_id, payment_terms,
  valid_until, due_date, sale_date, sale_type,
  customer_name, customer_phone, customer_email, notes, pdf_url,
  financial_entry_id, created_at, updated_at
FROM quotes
WHERE customer_id != 'd0c83e33-25fd-4e79-a72a-c023c12961cc' -- Excluir quotes falsos
  AND customer_id IS NOT NULL
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 4. MIGRAR QUOTE ITEMS (5 esperados)
-- ============================================================================

INSERT INTO mod_comercial_orcamentos_itens (
  id, quote_id, product_name, product_code, quantity,
  unit_price, total_price, calc_snapshot, created_at, updated_at
)
SELECT 
  qi.id, qi.quote_id, qi.product_name, qi.product_code, qi.quantity,
  qi.unit_price, qi.total_price, qi.calc_snapshot, qi.created_at, qi.updated_at
FROM quote_items qi
WHERE qi.quote_id IN (SELECT id FROM mod_comercial_orcamentos_propostas)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 5. MIGRAR CASH ENTRIES (549 esperados - TODOS para MOVEIS por enquanto)
-- ============================================================================

INSERT INTO mod_financeiro_lancamentos_caixa (
  id, hub_company_id, hub_unit_id, company_id,
  date, type, account, amount, source_ref, description,
  chart_account_id, cost_center_id, bank_account_id,
  payment_method_id, customer_supplier_id, payment_date, status,
  recurrence_type, recurrence_end_date, document_number,
  created_at, updated_at
)
SELECT 
  id, hub_company_id, hub_unit_id, company_id,
  date, type, account, amount, source_ref, description,
  chart_account_id, cost_center_id, bank_account_id,
  payment_method_id, customer_supplier_id, payment_date, status,
  recurrence_type, recurrence_end_date, document_number,
  created_at, updated_at
FROM cash_entries
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- LOGS DE VALIDAÇÃO
-- ============================================================================

DO $$
DECLARE
  v_clientes INTEGER;
  v_propostas INTEGER;
  v_itens INTEGER;
  v_condicoes INTEGER;
  v_lancamentos INTEGER;
  v_quotes_falsos INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_clientes FROM mod_comercial_clientes;
  SELECT COUNT(*) INTO v_propostas FROM mod_comercial_orcamentos_propostas;
  SELECT COUNT(*) INTO v_itens FROM mod_comercial_orcamentos_itens;
  SELECT COUNT(*) INTO v_condicoes FROM mod_comercial_orcamentos_condicoes_pagamento;
  SELECT COUNT(*) INTO v_lancamentos FROM mod_financeiro_lancamentos_caixa;
  SELECT COUNT(*) INTO v_quotes_falsos FROM quotes WHERE customer_id = 'd0c83e33-25fd-4e79-a72a-c023c12961cc';
  
  RAISE NOTICE '╔════════════════════════════════════════════════════════════╗';
  RAISE NOTICE '║  MIGRAÇÃO DE DADOS CONCLUÍDA                               ║';
  RAISE NOTICE '╠════════════════════════════════════════════════════════════╣';
  RAISE NOTICE '║  mod_comercial_clientes: % registros (esperado: 407)', LPAD(v_clientes::TEXT, 8);
  RAISE NOTICE '║  mod_comercial_orcamentos_propostas: % (esperado: 600)', LPAD(v_propostas::TEXT, 4);
  RAISE NOTICE '║  mod_comercial_orcamentos_itens: % (esperado: 5)', LPAD(v_itens::TEXT, 8);
  RAISE NOTICE '║  mod_comercial_orcamentos_condicoes_pagamento: % (esp: 10)', LPAD(v_condicoes::TEXT, 3);
  RAISE NOTICE '║  mod_financeiro_lancamentos_caixa: % (esperado: 549)', LPAD(v_lancamentos::TEXT, 6);
  RAISE NOTICE '╠════════════════════════════════════════════════════════════╣';
  RAISE NOTICE '║  Quotes falsos NÃO migrados: %                      ║', LPAD(v_quotes_falsos::TEXT, 19);
  RAISE NOTICE '╚════════════════════════════════════════════════════════════╝';
  
  IF v_quotes_falsos > 0 THEN
    RAISE WARNING 'ATENÇÃO: % quotes falsos permanecem na tabela antiga!', v_quotes_falsos;
  END IF;
  
  RAISE WARNING 'ANÁLISE NECESSÁRIA: Todos % cash_entries foram migrados para MOVEIS. Alguns podem ser de MADEIRAS!', v_lancamentos;
END $$;

