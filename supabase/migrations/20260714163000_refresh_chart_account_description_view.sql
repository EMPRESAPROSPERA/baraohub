-- Expose the chart-account description added by 20260713193000 through the
-- canonical public view consumed by the finance screens.
CREATE OR REPLACE VIEW public.vw_mod_finance_chart_of_accounts
WITH (security_invoker = on)
AS
SELECT *
FROM mod_finance.chart_of_accounts;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.vw_mod_finance_chart_of_accounts
TO authenticated;

NOTIFY pgrst, 'reload schema';
