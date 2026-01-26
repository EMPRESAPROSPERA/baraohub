-- Drop the incorrect duplicate table in public (it was empty)
DROP TABLE IF EXISTS public.mod_finance_cost_profiles;

-- Create View in Public for Realtime Access (Standard Pattern)
CREATE OR REPLACE VIEW public.mod_finance_cost_profiles AS
SELECT * FROM mod_finance.cost_profiles;

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mod_finance_cost_profiles TO authenticated;
