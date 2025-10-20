-- Limpar user_roles inconsistentes e garantir sincronização com profiles
-- Remove roles duplicados ou desatualizados, mantendo apenas o role atual do profile

-- 1. Deletar todos os user_roles que não correspondem ao role atual em profiles (aprovados)
DELETE FROM public.user_roles ur
WHERE EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.user_id = ur.user_id
  AND p.status = 'approved'
  AND p.role IS NOT NULL
  AND ur.role != p.role
);

-- 2. Garantir que todos os profiles aprovados tenham exatamente um user_role correto
INSERT INTO public.user_roles (user_id, role)
SELECT p.user_id, p.role
FROM public.profiles p
WHERE p.status = 'approved' 
  AND p.role IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.user_roles ur 
    WHERE ur.user_id = p.user_id 
    AND ur.role = p.role
  )
ON CONFLICT (user_id, role) DO NOTHING;

-- 3. Atualizar trigger sync_user_role para DELETAR roles antigos antes de inserir o novo
CREATE OR REPLACE FUNCTION public.sync_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Se o role foi alterado e o status é 'approved'
  IF NEW.role IS NOT NULL AND NEW.status = 'approved' THEN
    -- Primeiro, DELETAR todos os roles antigos deste usuário
    DELETE FROM public.user_roles 
    WHERE user_id = NEW.user_id;
    
    -- Depois, inserir o novo role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.user_id, NEW.role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$;