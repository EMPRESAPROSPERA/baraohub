-- Criar função para verificar se usuário pode gerenciar categorias
-- Inclui: superadmin, admin_grupo, gerente_geral, gerente_comercial, colaborador

CREATE OR REPLACE FUNCTION public.can_manage_categories()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.user_roles 
    WHERE user_id = auth.uid() 
    AND role IN ('superadmin', 'admin_grupo', 'gerente_geral', 'gerente_comercial', 'colaborador')
  )
  OR EXISTS (
    SELECT 1
    FROM public.core_profiles
    WHERE user_id = auth.uid()
    AND role IN ('superadmin', 'admin', 'manager', 'user')
  );
$$;

-- Atualizar policy de INSERT para usar a nova função
DROP POLICY IF EXISTS "Users can create product categories for their company" ON public.product_categories;

CREATE POLICY "Users can create product categories for their company"
ON public.product_categories
FOR INSERT
WITH CHECK (
  can_manage_categories()
  AND (
    company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
    OR hub_company_id IN (SELECT hub_company_id FROM core_user_companies WHERE user_id = auth.uid())
  )
);

-- Atualizar policy de UPDATE também
DROP POLICY IF EXISTS "Users can update product categories from their company" ON public.product_categories;

CREATE POLICY "Users can update product categories from their company"
ON public.product_categories
FOR UPDATE
USING (
  can_manage_categories()
  AND (
    company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
    OR hub_company_id IN (SELECT hub_company_id FROM core_user_companies WHERE user_id = auth.uid())
  )
)
WITH CHECK (
  can_manage_categories()
  AND (
    company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid())
    OR hub_company_id IN (SELECT hub_company_id FROM core_user_companies WHERE user_id = auth.uid())
  )
);