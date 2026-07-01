CREATE UNIQUE INDEX IF NOT EXISTS ux_cash_entries_company_source_ref
  ON mod_finance.cash_entries (hub_company_id, source_ref)
  WHERE source_ref IS NOT NULL;