-- Modificar política de INSERT para permitir que admins criem categorias em qualquer empresa
-- Enquanto usuários comuns ainda precisam ter a empresa em profiles ou core_user_companies

DROP POLICY IF EXISTS "Users can create product categories for their company" ON public.product_categories;
CREATE POLICY "Users can create product categories for their company"
ON public.product_categories
FOR INSERT
WITH CHECK (
  -- Admins (superadmin, admin_grupo, admin) podem criar em qualquer empresa
  (
    EXISTS (
      SELECT 1 FROM user_roles 
      WHERE user_id = auth.uid() 
      AND role IN ('superadmin', 'admin_grupo')
    )
    OR EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role IN ('superadmin', 'admin')
    )
  )
  OR
  -- Usuários com permissão de gerenciar categorias E pertencentes à empresa
  (
    can_manage_categories()
    AND (
      company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
      OR hub_company_id IN (SELECT company_id FROM core_user_companies WHERE user_id = auth.uid())
    )
  )
);

-- Modificar política de UPDATE com a mesma lógica
DROP POLICY IF EXISTS "Users can update product categories from their company" ON public.product_categories;
CREATE POLICY "Users can update product categories from their company"
ON public.product_categories
FOR UPDATE
USING (
  -- Admins podem atualizar qualquer categoria
  (
    EXISTS (
      SELECT 1 FROM user_roles 
      WHERE user_id = auth.uid() 
      AND role IN ('superadmin', 'admin_grupo')
    )
    OR EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role IN ('superadmin', 'admin')
    )
  )
  OR
  -- Usuários com permissão E pertencentes à empresa
  (
    can_manage_categories()
    AND (
      company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
      OR hub_company_id IN (SELECT company_id FROM core_user_companies WHERE user_id = auth.uid())
    )
  )
)
WITH CHECK (
  (
    EXISTS (
      SELECT 1 FROM user_roles 
      WHERE user_id = auth.uid() 
      AND role IN ('superadmin', 'admin_grupo')
    )
    OR EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role IN ('superadmin', 'admin')
    )
  )
  OR
  (
    can_manage_categories()
    AND (
      company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
      OR hub_company_id IN (SELECT company_id FROM core_user_companies WHERE user_id = auth.uid())
    )
  )
);