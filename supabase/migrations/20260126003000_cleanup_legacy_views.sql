-- Migration: Cleanup Legacy Views (Phase 4)
-- The code has been refactored to use vw_mod_* views.
-- We can now safely drop the old aliases.

DROP VIEW IF EXISTS public.clientes CASCADE;
DROP VIEW IF EXISTS public.bank_accounts CASCADE;
DROP VIEW IF EXISTS public.quotes CASCADE;
DROP VIEW IF EXISTS public.quote_items CASCADE;
-- Also cleaning potential leftovers if any
DROP VIEW IF EXISTS public.mod_rh_funcionarios_legacy CASCADE; 
