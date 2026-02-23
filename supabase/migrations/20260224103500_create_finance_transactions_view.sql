-- 20260224103500_create_finance_transactions_view.sql

-- 1. Garantir que o esquema existe
CREATE SCHEMA IF NOT EXISTS mod_finance;

-- 2. Criar índice para performance de filtros por status (se não existir)
CREATE INDEX IF NOT EXISTS idx_transactions_status ON mod_finance.transactions(status);

-- 3. Criar a View de Transações Financeiras
-- Usamos security_invoker para que a view respeite as políticas de RLS da tabela base.
CREATE OR REPLACE VIEW mod_finance.vw_mod_finance_transactions 
WITH (security_invoker = true) AS
SELECT
    id,
    hub_company_id,
    hub_unit_id,
    company_id,
    date,
    type,
    account,
    amount,
    description,
    status,
    payment_date,
    document_number,
    chart_account_id,
    cost_center_id,
    bank_account_id,
    payment_method_id,
    customer_supplier_id,
    created_at,
    updated_at
FROM mod_finance.transactions
WHERE status != 'deleted';

-- 4. Reforçar a Segurança (RLS) na tabela base
-- Removemos a política excessivamente permissiva encontrada na inspeção prévia
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_finance.transactions;

-- Garantimos que a política de isolamento por inquilino é a principal (e única necessária para multi-tenancy)
-- Nota: A política "Tenant isolation for transactions" já existe, mas vou recriá-la para garantir conformidade
DROP POLICY IF EXISTS "Tenant isolation for transactions" ON mod_finance.transactions;
CREATE POLICY "Tenant isolation for transactions" ON mod_finance.transactions
    FOR ALL
    TO authenticated
    USING (
        hub_company_id = (auth.jwt() -> 'user_metadata' ->> 'company_id')::uuid
        OR 
        hub_company_id IN (
            SELECT company_id 
            FROM core.core_user_companies 
            WHERE user_id = auth.uid()
        )
    )
    WITH CHECK (
        hub_company_id = (auth.jwt() -> 'user_metadata' ->> 'company_id')::uuid
        OR 
        hub_company_id IN (
            SELECT company_id 
            FROM core.core_user_companies 
            WHERE user_id = auth.uid()
        )
    );

-- 5. Habilitar RLS na tabela (caso não esteja)
ALTER TABLE mod_finance.transactions ENABLE ROW LEVEL SECURITY;
