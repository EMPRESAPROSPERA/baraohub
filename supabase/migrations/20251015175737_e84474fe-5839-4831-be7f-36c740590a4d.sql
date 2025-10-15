-- Sincronizar user_roles com profiles para admin_grupo (corrigido)
INSERT INTO public.user_roles (user_id, role)
SELECT 
  p.user_id,
  'admin_grupo'::user_role
FROM public.profiles p
WHERE p.role = 'admin_grupo'
  AND p.status = 'approved'
  AND NOT EXISTS (
    SELECT 1 FROM public.user_roles ur 
    WHERE ur.user_id = p.user_id 
    AND ur.role = 'admin_grupo'
  )
ON CONFLICT (user_id, role) DO NOTHING;