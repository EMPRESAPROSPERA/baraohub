-- ============================================
-- Sincronização de Roles: Backfill + Trigger
-- ============================================

-- 1. BACKFILL: Sincronizar user_roles com profiles.role para todos os perfis aprovados
INSERT INTO public.user_roles (user_id, role)
SELECT 
  p.user_id,
  p.role
FROM public.profiles p
WHERE 
  p.status = 'approved' 
  AND p.role IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 
    FROM public.user_roles ur 
    WHERE ur.user_id = p.user_id 
    AND ur.role = p.role
  )
ON CONFLICT (user_id, role) DO NOTHING;

-- 2. TRIGGER: Manter sincronização automática de profiles.role -> user_roles
-- Função que sincroniza o role sempre que profiles for alterado
CREATE OR REPLACE FUNCTION public.sync_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Se o role foi alterado e o status é 'approved'
  IF NEW.role IS NOT NULL AND NEW.status = 'approved' THEN
    -- UPSERT na tabela user_roles
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.user_id, NEW.role)
    ON CONFLICT (user_id, role) DO NOTHING;
    
    -- Se o role mudou, remover o role antigo (se existir)
    IF TG_OP = 'UPDATE' AND OLD.role IS DISTINCT FROM NEW.role THEN
      DELETE FROM public.user_roles 
      WHERE user_id = NEW.user_id 
      AND role = OLD.role;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Criar trigger que executa após INSERT ou UPDATE em profiles
DROP TRIGGER IF EXISTS trigger_sync_user_role ON public.profiles;
CREATE TRIGGER trigger_sync_user_role
  AFTER INSERT OR UPDATE OF role, status ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_user_role();