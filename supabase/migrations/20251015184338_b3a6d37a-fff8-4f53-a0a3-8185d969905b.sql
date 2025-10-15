-- Sync admin roles from profiles to user_roles (idempotent)
INSERT INTO public.user_roles (user_id, role)
SELECT p.user_id, p.role
FROM public.profiles p
WHERE p.role IN ('admin_grupo', 'superadmin')
  AND p.status = 'approved'
  AND NOT EXISTS (
    SELECT 1 FROM public.user_roles ur 
    WHERE ur.user_id = p.user_id AND ur.role = p.role
  );

-- Ensure RLS is enabled on suppliers
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;

-- Admins can select all suppliers
DO $$
BEGIN
  CREATE POLICY "Admins can view all suppliers"
  ON public.suppliers
  FOR SELECT
  TO authenticated
  USING (public.is_admin_user());
EXCEPTION WHEN duplicate_object THEN
  NULL;
END$$;

-- Users can view suppliers from their company
DO $$
BEGIN
  CREATE POLICY "Users can view suppliers from their company"
  ON public.suppliers
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT profiles.company_id FROM public.profiles
      WHERE profiles.user_id = auth.uid()
    )
  );
EXCEPTION WHEN duplicate_object THEN
  NULL;
END$$;

-- Users can create suppliers for their company
DO $$
BEGIN
  CREATE POLICY "Users can create suppliers for their company"
  ON public.suppliers
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT profiles.company_id FROM public.profiles
      WHERE profiles.user_id = auth.uid()
    )
  );
EXCEPTION WHEN duplicate_object THEN
  NULL;
END$$;

-- Users can update suppliers from their company
DO $$
BEGIN
  CREATE POLICY "Users can update suppliers from their company"
  ON public.suppliers
  FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT profiles.company_id FROM public.profiles
      WHERE profiles.user_id = auth.uid()
    )
  );
EXCEPTION WHEN duplicate_object THEN
  NULL;
END$$;

-- Users can delete suppliers from their company
DO $$
BEGIN
  CREATE POLICY "Users can delete suppliers from their company"
  ON public.suppliers
  FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT profiles.company_id FROM public.profiles
      WHERE profiles.user_id = auth.uid()
    )
  );
EXCEPTION WHEN duplicate_object THEN
  NULL;
END$$;
