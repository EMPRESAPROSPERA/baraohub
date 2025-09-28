-- ===================================
-- SISTEMA FINANCEIRO ROBUSTO - BARON GROUP (CORRIGIDO)
-- Separação total por empresa: Barão dos Móveis vs Barão das Madeiras
-- ===================================

-- 1. PLANO DE CONTAS (Chart of Accounts)
CREATE TABLE IF NOT EXISTS public.chart_of_accounts (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    company_id UUID NOT NULL,
    code TEXT NOT NULL, -- Código hierárquico (1.1.1, 1.2.1, etc)
    name TEXT NOT NULL,
    description TEXT,
    account_type TEXT NOT NULL CHECK (account_type IN ('receita', 'despesa', 'ativo', 'passivo')),
    category TEXT NOT NULL, -- Receita com Produtos, Custo Variável, etc
    subcategory TEXT,
    parent_id UUID REFERENCES public.chart_of_accounts(id),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(company_id, code)
);

-- 2. CENTROS DE CUSTO (Cost Centers)
CREATE TABLE IF NOT EXISTS public.cost_centers (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    company_id UUID NOT NULL,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    parent_id UUID REFERENCES public.cost_centers(id),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(company_id, code)
);

-- 3. BANCOS E CONTAS BANCÁRIAS (Banks and Bank Accounts)
CREATE TABLE IF NOT EXISTS public.bank_accounts (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    company_id UUID NOT NULL,
    bank_name TEXT NOT NULL,
    bank_code TEXT,
    agency TEXT,
    account_number TEXT NOT NULL,
    account_type TEXT NOT NULL CHECK (account_type IN ('corrente', 'poupanca', 'investimento')),
    initial_balance NUMERIC(15,2) NOT NULL DEFAULT 0,
    current_balance NUMERIC(15,2) NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 4. FORMAS DE PAGAMENTO (Payment Methods)
CREATE TABLE IF NOT EXISTS public.payment_methods (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    company_id UUID NOT NULL,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    description TEXT,
    requires_bank_account BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(company_id, code)
);

-- 5. LANÇAMENTOS FINANCEIROS (Financial Entries) - Melhorado
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cash_entries' AND column_name = 'chart_account_id') THEN
        ALTER TABLE public.cash_entries ADD COLUMN chart_account_id UUID REFERENCES public.chart_of_accounts(id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cash_entries' AND column_name = 'cost_center_id') THEN
        ALTER TABLE public.cash_entries ADD COLUMN cost_center_id UUID REFERENCES public.cost_centers(id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cash_entries' AND column_name = 'bank_account_id') THEN
        ALTER TABLE public.cash_entries ADD COLUMN bank_account_id UUID REFERENCES public.bank_accounts(id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cash_entries' AND column_name = 'payment_method_id') THEN
        ALTER TABLE public.cash_entries ADD COLUMN payment_method_id UUID REFERENCES public.payment_methods(id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cash_entries' AND column_name = 'customer_supplier_id') THEN
        ALTER TABLE public.cash_entries ADD COLUMN customer_supplier_id UUID;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cash_entries' AND column_name = 'payment_date') THEN
        ALTER TABLE public.cash_entries ADD COLUMN payment_date DATE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cash_entries' AND column_name = 'status') THEN
        ALTER TABLE public.cash_entries ADD COLUMN status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'pago', 'cancelado'));
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cash_entries' AND column_name = 'recurrence_type') THEN
        ALTER TABLE public.cash_entries ADD COLUMN recurrence_type TEXT CHECK (recurrence_type IN ('unico', 'diario', 'semanal', 'mensal', 'anual'));
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cash_entries' AND column_name = 'recurrence_end_date') THEN
        ALTER TABLE public.cash_entries ADD COLUMN recurrence_end_date DATE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cash_entries' AND column_name = 'document_number') THEN
        ALTER TABLE public.cash_entries ADD COLUMN document_number TEXT;
    END IF;
END $$;

-- 6. TRANSFERÊNCIAS BANCÁRIAS (Bank Transfers)
CREATE TABLE IF NOT EXISTS public.bank_transfers (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    company_id UUID NOT NULL,
    from_bank_account_id UUID NOT NULL REFERENCES public.bank_accounts(id),
    to_bank_account_id UUID NOT NULL REFERENCES public.bank_accounts(id),
    amount NUMERIC(15,2) NOT NULL,
    transfer_date DATE NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'concluido', 'cancelado')),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 7. CONTAS A RECEBER (Accounts Receivable)
CREATE TABLE IF NOT EXISTS public.accounts_receivable (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    company_id UUID NOT NULL,
    customer_id UUID REFERENCES public.customers(id),
    invoice_number TEXT,
    amount NUMERIC(15,2) NOT NULL,
    due_date DATE NOT NULL,
    issue_date DATE NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto', 'parcial', 'pago', 'vencido', 'cancelado')),
    paid_amount NUMERIC(15,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 8. CONTAS A PAGAR (Accounts Payable) - Melhorada
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ap_bills' AND column_name = 'supplier_name') THEN
        ALTER TABLE public.ap_bills ADD COLUMN supplier_name TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ap_bills' AND column_name = 'invoice_number') THEN
        ALTER TABLE public.ap_bills ADD COLUMN invoice_number TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ap_bills' AND column_name = 'paid_amount') THEN
        ALTER TABLE public.ap_bills ADD COLUMN paid_amount NUMERIC(15,2) NOT NULL DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ap_bills' AND column_name = 'chart_account_id') THEN
        ALTER TABLE public.ap_bills ADD COLUMN chart_account_id UUID REFERENCES public.chart_of_accounts(id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ap_bills' AND column_name = 'cost_center_id') THEN
        ALTER TABLE public.ap_bills ADD COLUMN cost_center_id UUID REFERENCES public.cost_centers(id);
    END IF;
END $$;

-- ===================================
-- RLS POLICIES PARA SEPARAÇÃO POR EMPRESA
-- ===================================

-- Chart of Accounts RLS
ALTER TABLE public.chart_of_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can access chart_of_accounts from their company" ON public.chart_of_accounts;
CREATE POLICY "Users can access chart_of_accounts from their company"
ON public.chart_of_accounts
FOR ALL
USING (company_id IN (SELECT profiles.company_id FROM profiles WHERE profiles.user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can access all chart_of_accounts" ON public.chart_of_accounts;
CREATE POLICY "Admins can access all chart_of_accounts"
ON public.chart_of_accounts
FOR ALL
USING (is_admin_user());

-- Cost Centers RLS
ALTER TABLE public.cost_centers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can access cost_centers from their company" ON public.cost_centers;
CREATE POLICY "Users can access cost_centers from their company"
ON public.cost_centers
FOR ALL
USING (company_id IN (SELECT profiles.company_id FROM profiles WHERE profiles.user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can access all cost_centers" ON public.cost_centers;
CREATE POLICY "Admins can access all cost_centers"
ON public.cost_centers
FOR ALL
USING (is_admin_user());

-- Bank Accounts RLS
ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can access bank_accounts from their company" ON public.bank_accounts;
CREATE POLICY "Users can access bank_accounts from their company"
ON public.bank_accounts
FOR ALL
USING (company_id IN (SELECT profiles.company_id FROM profiles WHERE profiles.user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can access all bank_accounts" ON public.bank_accounts;
CREATE POLICY "Admins can access all bank_accounts"
ON public.bank_accounts
FOR ALL
USING (is_admin_user());

-- Payment Methods RLS
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can access payment_methods from their company" ON public.payment_methods;
CREATE POLICY "Users can access payment_methods from their company"
ON public.payment_methods
FOR ALL
USING (company_id IN (SELECT profiles.company_id FROM profiles WHERE profiles.user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can access all payment_methods" ON public.payment_methods;
CREATE POLICY "Admins can access all payment_methods"
ON public.payment_methods
FOR ALL
USING (is_admin_user());

-- Bank Transfers RLS
ALTER TABLE public.bank_transfers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can access bank_transfers from their company" ON public.bank_transfers;
CREATE POLICY "Users can access bank_transfers from their company"
ON public.bank_transfers
FOR ALL
USING (company_id IN (SELECT profiles.company_id FROM profiles WHERE profiles.user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can access all bank_transfers" ON public.bank_transfers;
CREATE POLICY "Admins can access all bank_transfers"
ON public.bank_transfers
FOR ALL
USING (is_admin_user());

-- Accounts Receivable RLS
ALTER TABLE public.accounts_receivable ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can access accounts_receivable from their company" ON public.accounts_receivable;
CREATE POLICY "Users can access accounts_receivable from their company"
ON public.accounts_receivable
FOR ALL
USING (company_id IN (SELECT profiles.company_id FROM profiles WHERE profiles.user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can access all accounts_receivable" ON public.accounts_receivable;
CREATE POLICY "Admins can access all accounts_receivable"
ON public.accounts_receivable
FOR ALL
USING (is_admin_user());