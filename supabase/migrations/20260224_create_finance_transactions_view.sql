-- Story 8.4: Create financial transactions view with RLS
-- Ensures multi-tenancy security and performance optimization

-- 1. Create mod_finance schema
CREATE SCHEMA IF NOT EXISTS mod_finance;

-- 2. Create transactions table with multi-tenancy support
CREATE TABLE IF NOT EXISTS mod_finance.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id UUID NOT NULL REFERENCES core_hub_companies(id) ON DELETE CASCADE,
  scope_set_id UUID REFERENCES core_hub_scope_sets(id),
  is_global BOOLEAN DEFAULT false,
  effective_scope VARCHAR(50) DEFAULT 'per_company',
  type VARCHAR(50) NOT NULL,
  amount DECIMAL(15, 2) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Enable RLS on transactions table
ALTER TABLE mod_finance.transactions ENABLE ROW LEVEL SECURITY;

-- 3. Create performance indexes
CREATE INDEX IF NOT EXISTS idx_mod_finance_transactions_company
ON mod_finance.transactions(hub_company_id);

CREATE INDEX IF NOT EXISTS idx_mod_finance_transactions_status
ON mod_finance.transactions(status);

CREATE INDEX IF NOT EXISTS idx_mod_finance_transactions_company_status
ON mod_finance.transactions(hub_company_id, status);

CREATE INDEX IF NOT EXISTS idx_mod_finance_transactions_created_at
ON mod_finance.transactions(created_at DESC);

-- 4. Create view for financial transactions (filtered, RLS-protected)
CREATE OR REPLACE VIEW mod_finance.vw_mod_finance_transactions AS
SELECT
  id,
  hub_company_id,
  type,
  amount,
  description,
  status,
  created_at,
  updated_at
FROM mod_finance.transactions
WHERE status != 'deleted'
WITH (security_invoker);

-- Enable RLS on view
ALTER VIEW mod_finance.vw_mod_finance_transactions ENABLE ROW LEVEL SECURITY;

-- 5. Create RLS policies for table
-- Policy: Users can only view transactions from their own company
CREATE POLICY "transactions_company_isolation" ON mod_finance.transactions
  FOR SELECT
  USING (
    hub_company_id = (
      SELECT (auth.jwt() -> 'company_id')::uuid
    )
  );

-- Policy: Users can only insert transactions for their own company
CREATE POLICY "transactions_insert_own_company" ON mod_finance.transactions
  FOR INSERT
  WITH CHECK (
    hub_company_id = (
      SELECT (auth.jwt() -> 'company_id')::uuid
    )
  );

-- Policy: Users can only update transactions from their own company
CREATE POLICY "transactions_update_own_company" ON mod_finance.transactions
  FOR UPDATE
  USING (
    hub_company_id = (
      SELECT (auth.jwt() -> 'company_id')::uuid
    )
  )
  WITH CHECK (
    hub_company_id = (
      SELECT (auth.jwt() -> 'company_id')::uuid
    )
  );

-- Policy: Users can only delete transactions from their own company
CREATE POLICY "transactions_delete_own_company" ON mod_finance.transactions
  FOR DELETE
  USING (
    hub_company_id = (
      SELECT (auth.jwt() -> 'company_id')::uuid
    )
  );

-- Summary:
-- ✅ Schema mod_finance created
-- ✅ Table transactions with multi-tenancy support
-- ✅ RLS enabled and policies enforcing hub_company_id isolation
-- ✅ Performance indexes on company, status, and date fields
-- ✅ View vw_mod_finance_transactions with security_invoker
-- ✅ SELECT, INSERT, UPDATE, DELETE operations covered
