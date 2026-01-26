-- Migration: Enforce Security Invoker on AlL Public Views
-- This ensures Row Level Security (RLS) policies are always checked when accessing views.

DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN SELECT viewname FROM pg_views WHERE schemaname = 'public'
    LOOP
        EXECUTE format('ALTER VIEW public.%I SET (security_invoker = true);', r.viewname);
    END LOOP;
END $$;
