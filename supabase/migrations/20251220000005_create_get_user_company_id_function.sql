-- Criar função get_user_company_id para uso nas políticas RLS
-- Esta função retorna o company_id do usuário autenticado através de core_user_companies

BEGIN;

CREATE OR REPLACE FUNCTION public.get_user_company_id()
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
DECLARE
  v_company_id UUID;
BEGIN
  -- Buscar company_id do usuário atual através de core_user_companies
  SELECT company_id INTO v_company_id
  FROM core_user_companies
  WHERE user_id = auth.uid()
  LIMIT 1;
  
  RETURN v_company_id;
END;
$$;

-- Comentário explicativo
COMMENT ON FUNCTION public.get_user_company_id() IS
  'Retorna o company_id do usuário autenticado através de core_user_companies.
   Usado pelas políticas RLS para filtrar dados por empresa.
   Retorna NULL se o usuário não estiver vinculado a nenhuma empresa.';

COMMIT;

