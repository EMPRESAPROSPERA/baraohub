-- =========================================================
-- Reseed Plano de Contas + Centros de Custo + Formas Pagto
-- Empresa: Barão dos Móveis (hub_company_id = f7e8d9c0-1234-5678-9abc-def012345678)
-- Madeiras NÃO é tocado
-- =========================================================

-- 1) Limpa contas atuais Móveis (zero transações vinculadas — verificado)
DELETE FROM mod_finance.chart_of_accounts
WHERE hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678';

-- 2) Reseed plano de contas conforme plano simplificado solicitado
INSERT INTO mod_finance.chart_of_accounts (hub_company_id, code, name, type) VALUES
-- 1. RECEITAS
('f7e8d9c0-1234-5678-9abc-def012345678','1','1. Receitas','receita'),
('f7e8d9c0-1234-5678-9abc-def012345678','1.1','1.1 Receita de Vendas','receita'),
('f7e8d9c0-1234-5678-9abc-def012345678','1.1.01','Venda de Móveis','receita'),
('f7e8d9c0-1234-5678-9abc-def012345678','1.1.02','Venda de Decoração e Acessórios','receita'),
('f7e8d9c0-1234-5678-9abc-def012345678','1.1.03','Venda de Colchões','receita'),
('f7e8d9c0-1234-5678-9abc-def012345678','1.1.04','Venda de Estofados','receita'),
('f7e8d9c0-1234-5678-9abc-def012345678','1.1.05','Venda de Móveis Planejados','receita'),
('f7e8d9c0-1234-5678-9abc-def012345678','1.1.06','Receita de Montagem','receita'),
('f7e8d9c0-1234-5678-9abc-def012345678','1.1.07','Receita de Frete','receita'),
('f7e8d9c0-1234-5678-9abc-def012345678','1.1.08','Outras Receitas Operacionais','receita'),
('f7e8d9c0-1234-5678-9abc-def012345678','1.2','1.2 Deduções da Receita','receita'),
('f7e8d9c0-1234-5678-9abc-def012345678','1.2.01','Devoluções','receita'),
('f7e8d9c0-1234-5678-9abc-def012345678','1.2.02','Descontos Concedidos','receita'),
('f7e8d9c0-1234-5678-9abc-def012345678','1.2.03','Cancelamentos','receita'),
('f7e8d9c0-1234-5678-9abc-def012345678','1.2.04','Impostos sobre Vendas','receita'),
-- 2. CUSTOS
('f7e8d9c0-1234-5678-9abc-def012345678','2','2. Custos','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','2.1','2.1 Custo dos Produtos Vendidos','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','2.1.01','Compra de Móveis para Revenda','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','2.1.02','Compra de Colchões','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','2.1.03','Compra de Estofados','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','2.1.04','Compra de Decoração e Acessórios','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','2.1.05','Compra de Móveis Planejados','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','2.2','2.2 Custos Diretos de Venda','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','2.2.01','Frete sobre Compras','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','2.2.02','Montagem Terceirizada','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','2.2.03','Embalagens','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','2.2.04','Comissão sobre Vendas','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','2.2.05','Perdas e Avarias','despesa'),
-- 3. DESPESAS OPERACIONAIS
('f7e8d9c0-1234-5678-9abc-def012345678','3','3. Despesas Operacionais','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.1','3.1 Despesas Comerciais','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.1.01','Salários da Equipe de Vendas','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.1.02','Comissões','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.1.03','Marketing e Publicidade','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.1.04','Tráfego Pago','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.1.05','Promoções e Campanhas','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.1.06','Atendimento ao Cliente','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2','3.2 Despesas Administrativas','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.01','Pró-labore','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.02','Salários Administrativos','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.03','Aluguel','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.04','Energia Elétrica','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.05','Água','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.06','Internet e Telefonia','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.07','Material de Escritório','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.08','Sistemas e Softwares','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.09','Honorários Contábeis','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.10','Serviços Jurídicos','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.11','Limpeza e Conservação','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.12','Manutenção da Loja','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.13','Seguros','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.14','Taxas e Licenças','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.2.15','Despesas Gerais','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.3','3.3 Despesas com Pessoal','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.3.01','Encargos Trabalhistas','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.3.02','Vale Transporte','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.3.03','Vale Refeição/Alimentação','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.3.04','Benefícios','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.3.05','Treinamentos','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.4','3.4 Despesas Logísticas','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.4.01','Frete sobre Vendas','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.4.02','Combustível','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.4.03','Manutenção de Veículos','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.4.04','Pedágios','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.4.05','Terceirização de Entregas','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.5','3.5 Despesas Financeiras','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.5.01','Tarifas Bancárias','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.5.02','Taxas de Maquininha','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.5.03','Juros Pagos','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.5.04','Multas','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.5.05','IOF','despesa'),
('f7e8d9c0-1234-5678-9abc-def012345678','3.5.06','Inadimplência','despesa'),
-- 4. ATIVOS
('f7e8d9c0-1234-5678-9abc-def012345678','4','4. Ativos','ativo'),
('f7e8d9c0-1234-5678-9abc-def012345678','4.1','4.1 Caixa e Bancos','ativo'),
('f7e8d9c0-1234-5678-9abc-def012345678','4.1.01','Caixa','ativo'),
('f7e8d9c0-1234-5678-9abc-def012345678','4.1.02','Banco Conta Corrente','ativo'),
('f7e8d9c0-1234-5678-9abc-def012345678','4.1.03','Aplicações Financeiras','ativo'),
('f7e8d9c0-1234-5678-9abc-def012345678','4.2','4.2 Contas a Receber','ativo'),
('f7e8d9c0-1234-5678-9abc-def012345678','4.2.01','Clientes a Receber','ativo'),
('f7e8d9c0-1234-5678-9abc-def012345678','4.2.02','Cartões a Receber','ativo'),
('f7e8d9c0-1234-5678-9abc-def012345678','4.2.03','Boletos a Receber','ativo'),
('f7e8d9c0-1234-5678-9abc-def012345678','4.3','4.3 Estoques','ativo'),
('f7e8d9c0-1234-5678-9abc-def012345678','4.3.01','Estoque de Móveis','ativo'),
('f7e8d9c0-1234-5678-9abc-def012345678','4.3.02','Estoque de Colchões','ativo'),
('f7e8d9c0-1234-5678-9abc-def012345678','4.3.03','Estoque de Estofados','ativo'),
('f7e8d9c0-1234-5678-9abc-def012345678','4.3.04','Estoque de Decoração e Acessórios','ativo'),
('f7e8d9c0-1234-5678-9abc-def012345678','4.3.05','Estoque de Planejados','ativo'),
-- 5. PASSIVOS
('f7e8d9c0-1234-5678-9abc-def012345678','5','5. Passivos','passivo'),
('f7e8d9c0-1234-5678-9abc-def012345678','5.1','5.1 Obrigações de Curto Prazo','passivo'),
('f7e8d9c0-1234-5678-9abc-def012345678','5.1.01','Fornecedores','passivo'),
('f7e8d9c0-1234-5678-9abc-def012345678','5.1.02','Salários a Pagar','passivo'),
('f7e8d9c0-1234-5678-9abc-def012345678','5.1.03','Encargos a Pagar','passivo'),
('f7e8d9c0-1234-5678-9abc-def012345678','5.1.04','Impostos a Recolher','passivo'),
('f7e8d9c0-1234-5678-9abc-def012345678','5.1.05','Aluguéis a Pagar','passivo'),
('f7e8d9c0-1234-5678-9abc-def012345678','5.1.06','Empréstimos e Financiamentos','passivo'),
('f7e8d9c0-1234-5678-9abc-def012345678','5.1.07','Outras Contas a Pagar','passivo'),
-- 6. PATRIMÔNIO
('f7e8d9c0-1234-5678-9abc-def012345678','6','6. Patrimônio','patrimonio'),
('f7e8d9c0-1234-5678-9abc-def012345678','6.1','Capital Social','patrimonio'),
('f7e8d9c0-1234-5678-9abc-def012345678','6.2','Lucros Acumulados','patrimonio'),
('f7e8d9c0-1234-5678-9abc-def012345678','6.3','Prejuízos Acumulados','patrimonio'),
('f7e8d9c0-1234-5678-9abc-def012345678','6.4','Retirada de Sócios','patrimonio');

-- 3) Centros de custo Móveis: remover errados (sem transações vinculadas — verificado)
DELETE FROM mod_finance.cost_centers
WHERE hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'
  AND code IN ('CMA','CMO','PRO','OPE','RH','FIN');

-- Inserir centros corretos (idempotente)
INSERT INTO mod_finance.cost_centers (hub_company_id, code, name)
SELECT 'f7e8d9c0-1234-5678-9abc-def012345678', v.code, v.name
FROM (VALUES
  ('LOJ','Loja'),
  ('COM','Comercial'),
  ('ADM','Administrativo'),
  ('ENT','Entregas'),
  ('MON','Montagem'),
  ('MKT','Marketing'),
  ('EST','Estoque')
) AS v(code, name)
WHERE NOT EXISTS (
  SELECT 1 FROM mod_finance.cost_centers cc
  WHERE cc.hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678' AND cc.code = v.code
);

-- 4) Formas de pagamento faltantes
INSERT INTO mod_finance.payment_methods (hub_company_id, code, name, requires_bank_account)
SELECT 'f7e8d9c0-1234-5678-9abc-def012345678', v.code, v.name, v.req
FROM (VALUES
  ('BOL','Boleto', true),
  ('TRA','Transferência', true),
  ('CHE','Cheque', true)
) AS v(code, name, req)
WHERE NOT EXISTS (
  SELECT 1 FROM mod_finance.payment_methods pm
  WHERE pm.hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678' AND pm.code = v.code
);