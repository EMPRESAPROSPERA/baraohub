-- Habilitar RLS na tabela se ainda não estiver habilitado
ALTER TABLE public.mod_comercial_pdf_templates ENABLE ROW LEVEL SECURITY;

-- 1. Policy para SELECT
CREATE POLICY "mod_comercial_pdf_templates_select"
  ON public.mod_comercial_pdf_templates
  FOR SELECT
  TO authenticated, dashboard_user
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- 2. Policy para INSERT
CREATE POLICY "mod_comercial_pdf_templates_insert"
  ON public.mod_comercial_pdf_templates
  FOR INSERT
  TO authenticated, dashboard_user
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- 3. Policy para UPDATE
CREATE POLICY "mod_comercial_pdf_templates_update"
  ON public.mod_comercial_pdf_templates
  FOR UPDATE
  TO authenticated, dashboard_user
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- 4. Policy para DELETE
CREATE POLICY "mod_comercial_pdf_templates_delete"
  ON public.mod_comercial_pdf_templates
  FOR DELETE
  TO authenticated, dashboard_user
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = (select auth.uid())
    )
  );

-- Adicional: Permitir acesso total para superadmins (opcional, mas recomendado)
CREATE POLICY "mod_comercial_pdf_templates_superadmin_all"
  ON public.mod_comercial_pdf_templates
  FOR ALL
  TO authenticated, dashboard_user
  USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE user_id = auth.uid()
        AND role = 'superadmin'
    )
  );
