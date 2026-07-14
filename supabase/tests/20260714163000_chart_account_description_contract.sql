DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'mod_finance'
      AND table_name = 'chart_of_accounts'
      AND column_name = 'description'
  ) THEN
    RAISE EXCEPTION 'mod_finance.chart_of_accounts.description is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'vw_mod_finance_chart_of_accounts'
      AND column_name = 'description'
  ) THEN
    RAISE EXCEPTION 'public finance chart-account view does not expose description';
  END IF;
END
$$;
