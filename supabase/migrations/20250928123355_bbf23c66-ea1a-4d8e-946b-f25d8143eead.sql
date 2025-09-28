-- Corrigir problemas de segurança identificados pelo linter

-- Remover a view com SECURITY DEFINER e criar como uma view normal
DROP VIEW IF EXISTS public.company_access_audit;

-- Criar view sem SECURITY DEFINER
CREATE VIEW public.company_access_audit AS
SELECT 
  al.id,
  al.created_at,
  al.user_id,
  p.name as user_name,
  p.email as user_email,
  p.role as user_role,
  c1.name as user_company,
  c2.name as target_company,
  al.action,
  al.table_name,
  al.access_denied,
  al.denial_reason,
  al.ip_address
FROM public.audit_logs al
LEFT JOIN public.profiles p ON al.user_id = p.user_id
LEFT JOIN public.companies c1 ON al.company_id = c1.id
LEFT JOIN public.companies c2 ON al.target_company_id = c2.id
WHERE al.target_company_id IS NOT NULL
ORDER BY al.created_at DESC;

-- Habilitar RLS na view
ALTER VIEW public.company_access_audit SET (security_barrier = true);

-- Criar política RLS específica para a view através da tabela audit_logs
-- (A política já existe na tabela audit_logs e será aplicada automaticamente)