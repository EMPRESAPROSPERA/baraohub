
-- ==========================================
-- FIX: RLS Policies for mod_comercial_clientes (customers)
-- Permitir admins criar/editar clientes em empresas vinculadas
-- ==========================================

-- 1. Criar função helper para verificar se usuário é admin
CREATE OR REPLACE FUNCTION public.core_is_admin_or_superadmin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM core_profiles 
    WHERE user_id = auth.uid() 
    AND role IN ('superadmin', 'admin')
  );
END;
$$;

-- 2. Criar função para verificar se usuário tem acesso à empresa
CREATE OR REPLACE FUNCTION public.user_has_company_access(p_company_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Superadmin tem acesso a tudo
  IF EXISTS (
    SELECT 1 FROM core_profiles 
    WHERE user_id = auth.uid() 
    AND role = 'superadmin'
  ) THEN
    RETURN true;
  END IF;
  
  -- Admin tem acesso às empresas vinculadas em core_user_companies
  IF EXISTS (
    SELECT 1 FROM core_profiles 
    WHERE user_id = auth.uid() 
    AND role = 'admin'
  ) THEN
    RETURN EXISTS (
      SELECT 1 FROM core_user_companies 
      WHERE user_id = auth.uid() 
      AND company_id = p_company_id
    );
  END IF;
  
  -- Usuários comuns: acesso apenas à empresa atual (default ou selecionada)
  RETURN EXISTS (
    SELECT 1 FROM core_user_companies 
    WHERE user_id = auth.uid() 
    AND company_id = p_company_id
    AND is_default = true
  );
END;
$$;

-- 3. Remover política antiga
DROP POLICY IF EXISTS "mod_comercial_clientes_access_policy" ON mod_comercial_clientes;

-- 4. Criar políticas separadas para cada operação

-- SELECT: Superadmins veem tudo, admins veem empresas vinculadas, usuários veem sua empresa
CREATE POLICY "clientes_select_policy" ON mod_comercial_clientes
FOR SELECT
USING (
  -- Superadmin vê tudo
  (SELECT role FROM core_profiles WHERE user_id = auth.uid()) = 'superadmin'
  OR
  -- Admin vê empresas vinculadas
  (
    (SELECT role FROM core_profiles WHERE user_id = auth.uid()) = 'admin'
    AND hub_company_id IN (
      SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
    )
  )
  OR
  -- Usuários comuns veem apenas empresa default
  hub_company_id IN (
    SELECT company_id FROM core_user_companies 
    WHERE user_id = auth.uid() AND is_default = true
  )
);

-- INSERT: Validar que usuário tem acesso à empresa do registro
CREATE POLICY "clientes_insert_policy" ON mod_comercial_clientes
FOR INSERT
WITH CHECK (
  public.user_has_company_access(hub_company_id)
);

-- UPDATE: Validar acesso à empresa do registro
CREATE POLICY "clientes_update_policy" ON mod_comercial_clientes
FOR UPDATE
USING (
  public.user_has_company_access(hub_company_id)
)
WITH CHECK (
  public.user_has_company_access(hub_company_id)
);

-- DELETE: Apenas admins podem deletar, e somente nas empresas vinculadas
CREATE POLICY "clientes_delete_policy" ON mod_comercial_clientes
FOR DELETE
USING (
  public.core_is_admin_or_superadmin()
  AND public.user_has_company_access(hub_company_id)
);

-- 5. Comentários
COMMENT ON FUNCTION public.core_is_admin_or_superadmin IS 'Verifica se usuário atual é admin ou superadmin';
COMMENT ON FUNCTION public.user_has_company_access IS 'Verifica se usuário tem acesso a uma empresa específica baseado em seu role';
