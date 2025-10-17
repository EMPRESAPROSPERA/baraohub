-- Ensure RLS is enabled on quote_items (no-op if already enabled)
ALTER TABLE public.quote_items ENABLE ROW LEVEL SECURITY;

-- Allow admins to access all quote_items (aligns with quotes table policy)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'quote_items' 
      AND policyname = 'Admins can access all quote_items'
  ) THEN
    CREATE POLICY "Admins can access all quote_items"
    ON public.quote_items
    FOR ALL
    USING (public.is_admin_user());
  END IF;
END $$;