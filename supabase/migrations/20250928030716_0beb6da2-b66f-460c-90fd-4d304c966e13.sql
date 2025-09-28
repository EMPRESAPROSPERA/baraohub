-- Criar métodos de pagamento padrão para cada empresa
DO $$
DECLARE
  company_rec RECORD;
BEGIN
  -- Inserir métodos de pagamento padrão para cada empresa
  FOR company_rec IN SELECT id FROM companies LOOP
    -- Inserir métodos de pagamento se não existirem
    INSERT INTO payment_methods (company_id, code, name, description, requires_bank_account, is_active)
    VALUES 
      (company_rec.id, 'DINHEIRO', 'Dinheiro', 'Pagamento em espécie', false, true),
      (company_rec.id, 'PIX', 'PIX', 'Transferência instantânea', true, true),
      (company_rec.id, 'TED', 'TED', 'Transferência Eletrônica Disponível', true, true),
      (company_rec.id, 'DOC', 'DOC', 'Documento de Ordem de Crédito', true, true),
      (company_rec.id, 'CARTAO_CREDITO', 'Cartão de Crédito', 'Pagamento com cartão de crédito', false, true),
      (company_rec.id, 'CARTAO_DEBITO', 'Cartão de Débito', 'Pagamento com cartão de débito', true, true),
      (company_rec.id, 'BOLETO', 'Boleto Bancário', 'Pagamento via boleto', false, true),
      (company_rec.id, 'CHEQUE', 'Cheque', 'Pagamento em cheque', true, true),
      (company_rec.id, 'DEPOSITO', 'Depósito Bancário', 'Depósito em conta', true, true),
      (company_rec.id, 'FINANCIAMENTO', 'Financiamento', 'Pagamento via financiamento', false, true)
    ON CONFLICT (company_id, code) DO NOTHING;
  END LOOP;
END $$;

-- Criar plano de contas padrão para recebimentos
DO $$
DECLARE
  company_rec RECORD;
BEGIN
  FOR company_rec IN SELECT id FROM companies LOOP
    -- Contas de Receita - Recebimentos
    INSERT INTO chart_of_accounts (company_id, code, name, account_type, category, subcategory, description, is_active)
    VALUES 
      (company_rec.id, '3.1.001', 'Vendas à Vista', 'receita', 'Receitas Operacionais', 'Vendas', 'Receitas de vendas recebidas à vista', true),
      (company_rec.id, '3.1.002', 'Vendas a Prazo', 'receita', 'Receitas Operacionais', 'Vendas', 'Receitas de vendas a prazo', true),
      (company_rec.id, '3.1.003', 'Prestação de Serviços', 'receita', 'Receitas Operacionais', 'Serviços', 'Receitas de prestação de serviços', true),
      (company_rec.id, '3.1.004', 'Comissões Recebidas', 'receita', 'Receitas Operacionais', 'Comissões', 'Comissões e intermediações recebidas', true),
      (company_rec.id, '3.2.001', 'Receitas Financeiras', 'receita', 'Receitas Não Operacionais', 'Financeiras', 'Juros e rendimentos recebidos', true),
      (company_rec.id, '3.2.002', 'Outras Receitas', 'receita', 'Receitas Não Operacionais', 'Diversas', 'Outras receitas eventuais', true),
      
      -- Contas de Despesa - Pagamentos  
      (company_rec.id, '4.1.001', 'Fornecedores', 'despesa', 'Despesas Operacionais', 'Compras', 'Pagamentos a fornecedores', true),
      (company_rec.id, '4.1.002', 'Salários e Encargos', 'despesa', 'Despesas Operacionais', 'Pessoal', 'Folha de pagamento e encargos', true),
      (company_rec.id, '4.1.003', 'Aluguel e Condomínio', 'despesa', 'Despesas Operacionais', 'Ocupação', 'Despesas com imóveis', true),
      (company_rec.id, '4.1.004', 'Energia Elétrica', 'despesa', 'Despesas Operacionais', 'Utilidades', 'Conta de energia elétrica', true),
      (company_rec.id, '4.1.005', 'Telefone e Internet', 'despesa', 'Despesas Operacionais', 'Comunicação', 'Despesas de telecomunicações', true),
      (company_rec.id, '4.1.006', 'Combustível e Transportes', 'despesa', 'Despesas Operacionais', 'Logística', 'Combustível e fretes', true),
      (company_rec.id, '4.1.007', 'Material de Escritório', 'despesa', 'Despesas Operacionais', 'Administrativas', 'Materiais de consumo', true),
      (company_rec.id, '4.1.008', 'Marketing e Publicidade', 'despesa', 'Despesas Operacionais', 'Comerciais', 'Investimentos em marketing', true),
      (company_rec.id, '4.1.009', 'Manutenção e Reparos', 'despesa', 'Despesas Operacionais', 'Manutenção', 'Manutenção de equipamentos', true),
      (company_rec.id, '4.1.010', 'Impostos e Taxas', 'despesa', 'Despesas Operacionais', 'Tributos', 'Impostos e taxas diversas', true),
      (company_rec.id, '4.2.001', 'Despesas Financeiras', 'despesa', 'Despesas Não Operacionais', 'Financeiras', 'Juros e tarifas bancárias', true),
      (company_rec.id, '4.2.002', 'Outras Despesas', 'despesa', 'Despesas Não Operacionais', 'Diversas', 'Outras despesas eventuais', true)
    ON CONFLICT (company_id, code) DO NOTHING;
  END LOOP;
END $$;

-- Criar centros de custo padrão
DO $$
DECLARE
  company_rec RECORD;
BEGIN
  FOR company_rec IN SELECT id FROM companies LOOP
    INSERT INTO cost_centers (company_id, code, name, description, is_active)
    VALUES 
      (company_rec.id, 'ADM', 'Administrativo', 'Centro de custo administrativo geral', true),
      (company_rec.id, 'VEN', 'Vendas', 'Centro de custo do departamento comercial', true),
      (company_rec.id, 'PRO', 'Produção', 'Centro de custo da produção', true),
      (company_rec.id, 'LOG', 'Logística', 'Centro de custo da logística e transportes', true),
      (company_rec.id, 'MKT', 'Marketing', 'Centro de custo de marketing e publicidade', true),
      (company_rec.id, 'FIN', 'Financeiro', 'Centro de custo financeiro', true),
      (company_rec.id, 'RH', 'Recursos Humanos', 'Centro de custo de RH', true)
    ON CONFLICT (company_id, code) DO NOTHING;
  END LOOP;
END $$;