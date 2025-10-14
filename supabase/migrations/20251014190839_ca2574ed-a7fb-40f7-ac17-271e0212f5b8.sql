-- =====================================================
-- SINCRONIZAÇÃO ENTRE PROFILES E HR_EMPLOYEES
-- =====================================================

-- 1. Migrar usuários existentes de profiles para hr_employees
-- (apenas os que ainda não existem)
INSERT INTO public.hr_employees (
  company_id,
  user_id,
  name,
  email,
  role,
  hire_date,
  created_at,
  updated_at
)
SELECT 
  p.company_id,
  p.user_id,
  p.name,
  p.email,
  p.role::text,
  NOW()::date as hire_date,
  p.created_at,
  p.updated_at
FROM public.profiles p
WHERE p.status = 'approved'
  AND NOT EXISTS (
    SELECT 1 FROM public.hr_employees e 
    WHERE e.user_id = p.user_id
  );

-- 2. Adicionar foreign key constraint (se ainda não existir)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'hr_employees_user_id_fkey'
  ) THEN
    ALTER TABLE public.hr_employees
    ADD CONSTRAINT hr_employees_user_id_fkey 
    FOREIGN KEY (user_id) 
    REFERENCES auth.users(id) 
    ON DELETE CASCADE;
  END IF;
END $$;

-- 3. Criar função para sincronizar novos usuários aprovados
CREATE OR REPLACE FUNCTION public.sync_profile_to_hr_employee()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Quando um perfil é criado ou aprovado
  IF (TG_OP = 'INSERT' AND NEW.status = 'approved') OR 
     (TG_OP = 'UPDATE' AND OLD.status != 'approved' AND NEW.status = 'approved') THEN
    
    -- Verificar se já existe em hr_employees
    IF NOT EXISTS (
      SELECT 1 FROM public.hr_employees 
      WHERE user_id = NEW.user_id
    ) THEN
      -- Criar registro em hr_employees
      INSERT INTO public.hr_employees (
        company_id,
        user_id,
        name,
        email,
        role,
        hire_date,
        created_at,
        updated_at
      ) VALUES (
        NEW.company_id,
        NEW.user_id,
        NEW.name,
        NEW.email,
        NEW.role::text,
        CURRENT_DATE,
        NOW(),
        NOW()
      );
    END IF;
  END IF;
  
  -- Se o perfil for atualizado, atualizar hr_employees também
  IF TG_OP = 'UPDATE' AND NEW.status = 'approved' THEN
    UPDATE public.hr_employees
    SET 
      name = NEW.name,
      email = NEW.email,
      role = NEW.role::text,
      updated_at = NOW()
    WHERE user_id = NEW.user_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- 4. Criar trigger para sincronização automática
DROP TRIGGER IF EXISTS sync_profile_to_hr_trigger ON public.profiles;

CREATE TRIGGER sync_profile_to_hr_trigger
  AFTER INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_profile_to_hr_employee();

-- 5. Criar índice para melhor performance
CREATE INDEX IF NOT EXISTS idx_hr_employees_user_id 
  ON public.hr_employees(user_id);

COMMENT ON TRIGGER sync_profile_to_hr_trigger ON public.profiles IS 
  'Sincroniza automaticamente usuários aprovados de profiles para hr_employees';