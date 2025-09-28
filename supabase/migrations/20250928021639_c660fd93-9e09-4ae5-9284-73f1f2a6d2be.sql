-- ===================================
-- DADOS INICIAIS PARA O SISTEMA FINANCEIRO
-- ===================================

-- Dados iniciais para Plano de Contas (Barão dos Móveis)
INSERT INTO public.chart_of_accounts (company_id, code, name, account_type, category) 
SELECT c.id, '1.1.1', 'Receita com Produtos', 'receita', 'Receita Operacional'
FROM public.companies c WHERE c.name = 'Barão dos Móveis'
ON CONFLICT (company_id, code) DO NOTHING;

INSERT INTO public.chart_of_accounts (company_id, code, name, account_type, category) 
SELECT c.id, '1.1.2', 'Receita com Serviços', 'receita', 'Receita Operacional'
FROM public.companies c WHERE c.name = 'Barão dos Móveis'
ON CONFLICT (company_id, code) DO NOTHING;

INSERT INTO public.chart_of_accounts (company_id, code, name, account_type, category) 
SELECT c.id, '2.1.1', 'Custo Variável', 'despesa', 'Custo dos Produtos Vendidos'
FROM public.companies c WHERE c.name = 'Barão dos Móveis'
ON CONFLICT (company_id, code) DO NOTHING;

-- Dados iniciais para Plano de Contas (Barão das Madeiras)
INSERT INTO public.chart_of_accounts (company_id, code, name, account_type, category) 
SELECT c.id, '1.1.1', 'Receita com Produtos', 'receita', 'Receita Operacional'
FROM public.companies c WHERE c.name = 'Barão das Madeiras'
ON CONFLICT (company_id, code) DO NOTHING;

INSERT INTO public.chart_of_accounts (company_id, code, name, account_type, category) 
SELECT c.id, '1.1.2', 'Receita com Serviços', 'receita', 'Receita Operacional'
FROM public.companies c WHERE c.name = 'Barão das Madeiras'
ON CONFLICT (company_id, code) DO NOTHING;

-- Centros de Custo padrão para ambas empresas
INSERT INTO public.cost_centers (company_id, code, name, description)
SELECT c.id, 'ADM', 'Administrativo', 'Centro de custo administrativo'
FROM public.companies c WHERE c.name IN ('Barão dos Móveis', 'Barão das Madeiras')
ON CONFLICT (company_id, code) DO NOTHING;

INSERT INTO public.cost_centers (company_id, code, name, description)
SELECT c.id, 'VEN', 'Vendas', 'Centro de custo de vendas'
FROM public.companies c WHERE c.name IN ('Barão dos Móveis', 'Barão das Madeiras')
ON CONFLICT (company_id, code) DO NOTHING;

INSERT INTO public.cost_centers (company_id, code, name, description)
SELECT c.id, 'OPE', 'Operacional', 'Centro de custo operacional'
FROM public.companies c WHERE c.name IN ('Barão dos Móveis', 'Barão das Madeiras')
ON CONFLICT (company_id, code) DO NOTHING;

-- Formas de Pagamento padrão
INSERT INTO public.payment_methods (company_id, name, code, requires_bank_account)
SELECT c.id, 'Dinheiro', 'DIN', false
FROM public.companies c WHERE c.name IN ('Barão dos Móveis', 'Barão das Madeiras')
ON CONFLICT (company_id, code) DO NOTHING;

INSERT INTO public.payment_methods (company_id, name, code, requires_bank_account)
SELECT c.id, 'PIX', 'PIX', true
FROM public.companies c WHERE c.name IN ('Barão dos Móveis', 'Barão das Madeiras')
ON CONFLICT (company_id, code) DO NOTHING;

INSERT INTO public.payment_methods (company_id, name, code, requires_bank_account)
SELECT c.id, 'Cartão de Débito', 'DEB', true
FROM public.companies c WHERE c.name IN ('Barão dos Móveis', 'Barão das Madeiras')
ON CONFLICT (company_id, code) DO NOTHING;

INSERT INTO public.payment_methods (company_id, name, code, requires_bank_account)
SELECT c.id, 'Cartão de Crédito', 'CRE', true
FROM public.companies c WHERE c.name IN ('Barão dos Móveis', 'Barão das Madeiras')
ON CONFLICT (company_id, code) DO NOTHING;