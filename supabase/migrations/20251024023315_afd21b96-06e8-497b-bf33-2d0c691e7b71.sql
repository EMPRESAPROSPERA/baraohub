-- ========================================
-- PADRONIZAÇÃO DO SISTEMA FINANCEIRO
-- Plano de Contas Brasileiro Completo
-- ========================================

-- 1. Adicionar campo para classificação DRE
ALTER TABLE chart_of_accounts 
ADD COLUMN IF NOT EXISTS dre_classification TEXT,
ADD COLUMN IF NOT EXISTS dre_order INTEGER DEFAULT 0;

-- 2. Inserir Plano de Contas Brasileiro Completo para Barão dos Móveis
-- (apenas se não existir)

DO $$
DECLARE
  v_company_id UUID := 'f7e8d9c0-1234-5678-9abc-def012345678'; -- Barão dos Móveis
BEGIN
  -- ============ RECEITAS ============
  INSERT INTO chart_of_accounts (company_id, code, name, account_type, category, subcategory, dre_classification, dre_order, is_active)
  VALUES 
    (v_company_id, '1.1', 'Receita Bruta', 'receita', 'Receita de Vendas', 'Venda de Mercadorias', 'RECEITA_BRUTA', 10, true),
    (v_company_id, '1.2', 'Receita de Serviços', 'receita', 'Receita de Vendas', 'Serviços Prestados', 'RECEITA_BRUTA', 11, true),
    (v_company_id, '1.3', 'Outras Receitas', 'receita', 'Receita de Vendas', 'Outras', 'RECEITA_BRUTA', 12, true)
  ON CONFLICT (company_id, code) DO NOTHING;

  -- ============ DEDUÇÕES DA RECEITA ============
  INSERT INTO chart_of_accounts (company_id, code, name, account_type, category, subcategory, dre_classification, dre_order, is_active)
  VALUES 
    (v_company_id, '2.1', 'Devoluções de Vendas', 'despesa', 'Deduções da Receita', 'Devoluções', 'DEDUCOES_RECEITA', 20, true),
    (v_company_id, '2.2', 'Descontos Concedidos', 'despesa', 'Deduções da Receita', 'Descontos', 'DEDUCOES_RECEITA', 21, true),
    (v_company_id, '2.3', 'Impostos sobre Vendas', 'despesa', 'Deduções da Receita', 'ICMS/PIS/COFINS', 'DEDUCOES_RECEITA', 22, true)
  ON CONFLICT (company_id, code) DO NOTHING;

  -- ============ CUSTOS DIRETOS (CMV/CPV) ============
  INSERT INTO chart_of_accounts (company_id, code, name, account_type, category, subcategory, dre_classification, dre_order, is_active)
  VALUES 
    (v_company_id, '3.1.1', 'Compra de Mercadorias', 'despesa', 'Custos Diretos', 'Matéria Prima', 'CUSTOS_MERCADORIA', 30, true),
    (v_company_id, '3.1.2', 'Compra de Utensílios e Acessórios', 'despesa', 'Custos Diretos', 'Matéria Prima', 'CUSTOS_MERCADORIA', 31, true),
    (v_company_id, '3.1.3', 'Material para Reparo (Lixa/Verniz/Tinta)', 'despesa', 'Custos Diretos', 'Matéria Prima', 'CUSTOS_MERCADORIA', 32, true),
    (v_company_id, '3.1.4', 'Frete sobre Compras', 'despesa', 'Custos Diretos', 'Logística', 'CUSTOS_MERCADORIA', 33, true),
    (v_company_id, '3.2.1', 'Mão de Obra Direta - Salários', 'despesa', 'Custos Diretos', 'MOD', 'CUSTOS_MOD', 40, true),
    (v_company_id, '3.2.2', 'Mão de Obra Direta - Encargos', 'despesa', 'Custos Diretos', 'MOD', 'CUSTOS_MOD', 41, true),
    (v_company_id, '3.2.3', 'Mão de Obra Direta - Benefícios', 'despesa', 'Custos Diretos', 'MOD', 'CUSTOS_MOD', 42, true)
  ON CONFLICT (company_id, code) DO NOTHING;

  -- ============ DESPESAS OPERACIONAIS ============
  -- Despesas Administrativas
  INSERT INTO chart_of_accounts (company_id, code, name, account_type, category, subcategory, dre_classification, dre_order, is_active)
  VALUES 
    (v_company_id, '4.1.1', 'Aluguel', 'despesa', 'Despesas Administrativas', 'Escritório', 'DESPESAS_ADMINISTRATIVAS', 50, true),
    (v_company_id, '4.1.2', 'Água e Esgoto', 'despesa', 'Despesas Administrativas', 'Escritório', 'DESPESAS_ADMINISTRATIVAS', 51, true),
    (v_company_id, '4.1.3', 'Energia Elétrica', 'despesa', 'Despesas Administrativas', 'Escritório', 'DESPESAS_ADMINISTRATIVAS', 52, true),
    (v_company_id, '4.1.4', 'Internet e Telefonia', 'despesa', 'Despesas Administrativas', 'Escritório', 'DESPESAS_ADMINISTRATIVAS', 53, true),
    (v_company_id, '4.1.5', 'Material de Escritório', 'despesa', 'Despesas Administrativas', 'Escritório', 'DESPESAS_ADMINISTRATIVAS', 54, true),
    (v_company_id, '4.1.6', 'Material de Limpeza', 'despesa', 'Despesas Administrativas', 'Escritório', 'DESPESAS_ADMINISTRATIVAS', 55, true),
    (v_company_id, '4.1.7', 'Serviços Contábeis', 'despesa', 'Despesas Administrativas', 'Escritório', 'DESPESAS_ADMINISTRATIVAS', 56, true),
    (v_company_id, '4.1.8', 'Serviços de Consultoria', 'despesa', 'Despesas Administrativas', 'Escritório', 'DESPESAS_ADMINISTRATIVAS', 57, true),
    (v_company_id, '4.1.9', 'Combustível', 'despesa', 'Despesas Administrativas', 'Escritório', 'DESPESAS_ADMINISTRATIVAS', 58, true),
    (v_company_id, '4.1.10', 'Manutenção de Instalações', 'despesa', 'Despesas Administrativas', 'Manutenção', 'DESPESAS_ADMINISTRATIVAS', 59, true),
    (v_company_id, '4.1.11', 'Manutenção de Máquinas', 'despesa', 'Despesas Administrativas', 'Manutenção', 'DESPESAS_ADMINISTRATIVAS', 60, true),
    (v_company_id, '4.1.12', 'Manutenção de Veículos', 'despesa', 'Despesas Administrativas', 'Manutenção', 'DESPESAS_ADMINISTRATIVAS', 61, true),
    (v_company_id, '4.2.1', 'Salários - MOI', 'despesa', 'Despesas com Pessoal', 'MOI', 'DESPESAS_PESSOAL_ADM', 70, true),
    (v_company_id, '4.2.2', 'Encargos Sociais - MOI', 'despesa', 'Despesas com Pessoal', 'MOI', 'DESPESAS_PESSOAL_ADM', 71, true),
    (v_company_id, '4.2.3', 'Benefícios - MOI', 'despesa', 'Despesas com Pessoal', 'MOI', 'DESPESAS_PESSOAL_ADM', 72, true)
  ON CONFLICT (company_id, code) DO NOTHING;

  -- Despesas Comerciais
  INSERT INTO chart_of_accounts (company_id, code, name, account_type, category, subcategory, dre_classification, dre_order, is_active)
  VALUES 
    (v_company_id, '4.3.1', 'Comissões sobre Vendas', 'despesa', 'Despesas Comerciais', 'Vendas', 'DESPESAS_VENDAS', 80, true),
    (v_company_id, '4.3.2', 'Marketing e Publicidade', 'despesa', 'Despesas Comerciais', 'Marketing', 'DESPESAS_VENDAS', 81, true),
    (v_company_id, '4.3.3', 'Propaganda Digital', 'despesa', 'Despesas Comerciais', 'Marketing', 'DESPESAS_VENDAS', 82, true),
    (v_company_id, '4.3.4', 'Eventos e Feiras', 'despesa', 'Despesas Comerciais', 'Marketing', 'DESPESAS_VENDAS', 83, true),
    (v_company_id, '4.3.5', 'Embalagens', 'despesa', 'Despesas Comerciais', 'Vendas', 'DESPESAS_VENDAS', 84, true),
    (v_company_id, '4.3.6', 'Frete sobre Vendas', 'despesa', 'Despesas Comerciais', 'Logística', 'DESPESAS_VENDAS', 85, true)
  ON CONFLICT (company_id, code) DO NOTHING;

  -- ============ DESPESAS/RECEITAS FINANCEIRAS ============
  INSERT INTO chart_of_accounts (company_id, code, name, account_type, category, subcategory, dre_classification, dre_order, is_active)
  VALUES 
    (v_company_id, '5.1', 'Receitas Financeiras', 'receita', 'Resultado Financeiro', 'Receitas', 'RECEITAS_FINANCEIRAS', 90, true),
    (v_company_id, '5.2', 'Juros sobre Empréstimos', 'despesa', 'Resultado Financeiro', 'Juros Passivos', 'DESPESAS_FINANCEIRAS', 91, true),
    (v_company_id, '5.3', 'Tarifas Bancárias', 'despesa', 'Resultado Financeiro', 'Despesas Bancárias', 'DESPESAS_FINANCEIRAS', 92, true),
    (v_company_id, '5.4', 'IOF', 'despesa', 'Resultado Financeiro', 'Impostos', 'DESPESAS_FINANCEIRAS', 93, true),
    (v_company_id, '5.5', 'Multas e Juros Pagos', 'despesa', 'Resultado Financeiro', 'Multas', 'DESPESAS_FINANCEIRAS', 94, true)
  ON CONFLICT (company_id, code) DO NOTHING;

  -- ============ IMPOSTOS E TAXAS ============
  INSERT INTO chart_of_accounts (company_id, code, name, account_type, category, subcategory, dre_classification, dre_order, is_active)
  VALUES 
    (v_company_id, '6.1', 'Simples Nacional (DAS)', 'despesa', 'Impostos e Taxas', 'Tributos', 'IMPOSTOS', 100, true),
    (v_company_id, '6.2', 'ISSQN', 'despesa', 'Impostos e Taxas', 'Tributos', 'IMPOSTOS', 101, true),
    (v_company_id, '6.3', 'IPTU', 'despesa', 'Impostos e Taxas', 'Tributos', 'IMPOSTOS', 102, true),
    (v_company_id, '6.4', 'Taxas Municipais', 'despesa', 'Impostos e Taxas', 'Tributos', 'IMPOSTOS', 103, true),
    (v_company_id, '6.5', 'Parcelamentos de Impostos', 'despesa', 'Impostos e Taxas', 'Parcelamentos', 'IMPOSTOS', 104, true)
  ON CONFLICT (company_id, code) DO NOTHING;

  -- ============ PRÓ-LABORE E DISTRIBUIÇÃO ============
  INSERT INTO chart_of_accounts (company_id, code, name, account_type, category, subcategory, dre_classification, dre_order, is_active)
  VALUES 
    (v_company_id, '7.1', 'Pró-Labore Sócios', 'despesa', 'Pró-Labore', 'Remuneração', 'OUTRAS_DESPESAS', 110, true),
    (v_company_id, '7.2', 'Distribuição de Lucros', 'despesa', 'Pró-Labore', 'Distribuição', 'OUTRAS_DESPESAS', 111, true)
  ON CONFLICT (company_id, code) DO NOTHING;

  -- ============ INVESTIMENTOS (não entra na DRE) ============
  INSERT INTO chart_of_accounts (company_id, code, name, account_type, category, subcategory, dre_classification, dre_order, is_active)
  VALUES 
    (v_company_id, '8.1', 'Compra de Máquinas e Equipamentos', 'ativo', 'Investimentos', 'Imobilizado', 'NAO_DRE', 200, true),
    (v_company_id, '8.2', 'Compra de Veículos', 'ativo', 'Investimentos', 'Imobilizado', 'NAO_DRE', 201, true),
    (v_company_id, '8.3', 'Benfeitorias', 'ativo', 'Investimentos', 'Imobilizado', 'NAO_DRE', 202, true),
    (v_company_id, '8.4', 'Consórcio', 'ativo', 'Investimentos', 'Aplicações', 'NAO_DRE', 203, true)
  ON CONFLICT (company_id, code) DO NOTHING;

END $$;

-- 3. Criar view consolidada para DRE
CREATE OR REPLACE VIEW v_dre_consolidada AS
SELECT 
  ce.company_id,
  ce.date,
  EXTRACT(YEAR FROM ce.date) as ano,
  EXTRACT(MONTH FROM ce.date) as mes,
  coa.dre_classification,
  coa.dre_order,
  coa.category,
  coa.subcategory,
  coa.name as conta_nome,
  ce.type,
  ce.status,
  SUM(ce.amount) as valor_total
FROM cash_entries ce
LEFT JOIN chart_of_accounts coa ON ce.chart_account_id = coa.id
WHERE ce.status IN ('pago', 'efetivado')
  AND coa.dre_classification IS NOT NULL
  AND coa.dre_classification != 'NAO_DRE'
GROUP BY 
  ce.company_id,
  ce.date,
  ano,
  mes,
  coa.dre_classification,
  coa.dre_order,
  coa.category,
  coa.subcategory,
  coa.name,
  ce.type,
  ce.status;

COMMENT ON VIEW v_dre_consolidada IS 'View consolidada para DRE com classificação brasileira';
