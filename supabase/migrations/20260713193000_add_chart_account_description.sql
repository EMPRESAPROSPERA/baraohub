-- Story 8.72: align the canonical finance table with the chart-account form.
ALTER TABLE mod_finance.chart_of_accounts
  ADD COLUMN IF NOT EXISTS description text;

COMMENT ON COLUMN mod_finance.chart_of_accounts.description IS
  'Optional account description used by financial classification and operators.';

NOTIFY pgrst, 'reload schema';
