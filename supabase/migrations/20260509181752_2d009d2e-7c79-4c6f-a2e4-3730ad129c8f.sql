ALTER TABLE mod_finance.chart_of_accounts 
ADD COLUMN IF NOT EXISTS code TEXT,
ADD COLUMN IF NOT EXISTS dre_group TEXT,
ADD COLUMN IF NOT EXISTS cashflow_group TEXT,
ADD COLUMN IF NOT EXISTS is_shared BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Update existing shared categories if any (logic based on having no company_id)
UPDATE mod_finance.chart_of_accounts 
SET is_shared = true 
WHERE hub_company_id IS NULL;