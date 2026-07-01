DROP INDEX IF EXISTS mod_finance.ux_cash_entries_company_source_ref;
CREATE UNIQUE INDEX ux_cash_entries_company_source_ref
  ON mod_finance.cash_entries (hub_company_id, source_ref);