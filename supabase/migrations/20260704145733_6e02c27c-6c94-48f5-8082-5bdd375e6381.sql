ALTER TABLE mod_finance.cash_entries ADD COLUMN IF NOT EXISTS payment_rule_id uuid;
NOTIFY pgrst, 'reload schema';