-- Non-destructive compatibility rollback.
--
-- The base description column and its public exposure are intentionally kept:
-- removing a column from this public view would require dropping the view and
-- could invalidate dependent objects or already deployed clients. Recreating
-- the view is idempotent and keeps the previous API contract compatible.
CREATE OR REPLACE VIEW public.vw_mod_finance_chart_of_accounts
WITH (security_invoker = on)
AS
SELECT *
FROM mod_finance.chart_of_accounts;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.vw_mod_finance_chart_of_accounts
TO authenticated;

NOTIFY pgrst, 'reload schema';
