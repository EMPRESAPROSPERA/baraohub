-- Função segura para listar usuários de uma empresa específico
-- Útil para dropdows de seleção (Reuniões, etc) onde RLS de core_user_companies bloqueia
CREATE OR REPLACE FUNCTION public.get_company_users(p_company_id UUID)
RETURNS TABLE (
  user_id UUID,
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  role TEXT,
  status TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_caller_id UUID;
  v_has_access BOOLEAN;
BEGIN
  v_caller_id := auth.uid();

  -- 1. Verificar se quem chama tem acesso à empresa solicitada
  -- (Ou é admin/superadmin, ou pertence à empresa)
  SELECT EXISTS (
    SELECT 1 
    FROM public.core_user_companies uc
    WHERE uc.user_id = v_caller_id 
    AND uc.company_id = p_company_id
  ) OR EXISTS (
    SELECT 1
    FROM public.core_profiles p
    WHERE p.user_id = v_caller_id
    AND p.role IN ('superadmin', 'admin', 'admin_grupo')
  ) INTO v_has_access;

  IF NOT v_has_access THEN
    RAISE EXCEPTION 'Access Denied: You do not have permission to view users of this company.';
  END IF;

  -- 2. Retornar usuários
  RETURN QUERY
  SELECT 
    p.user_id,
    p.first_name,
    p.last_name,
    p.email,
    p.role::text,
    p.status::text
  FROM public.core_profiles p
  JOIN public.core_user_companies uc ON uc.user_id = p.user_id
  WHERE uc.company_id = p_company_id
  AND p.status = 'approved'
  ORDER BY p.first_name;

END;
$function$;
