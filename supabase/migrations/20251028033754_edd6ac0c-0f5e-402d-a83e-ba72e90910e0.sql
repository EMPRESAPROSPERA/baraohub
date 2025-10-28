-- ============================================================================
-- CORREÇÃO: Vínculo User↔Empresa no Modelo Novo (Multi-Tenant)
-- ============================================================================

-- 1. Criar tabela de vínculo user↔company
CREATE TABLE IF NOT EXISTS public.core_user_companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.core_hub_companies(id) ON DELETE CASCADE,
  is_default BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, company_id)
);

-- Index para performance
CREATE INDEX IF NOT EXISTS idx_core_user_companies_user_id ON public.core_user_companies(user_id);
CREATE INDEX IF NOT EXISTS idx_core_user_companies_company_id ON public.core_user_companies(company_id);
CREATE INDEX IF NOT EXISTS idx_core_user_companies_default ON public.core_user_companies(user_id, is_default) WHERE is_default = true;

-- RLS
ALTER TABLE public.core_user_companies ENABLE ROW LEVEL SECURITY;

-- Policy: usuários podem ver seus próprios vínculos
CREATE POLICY "Users can view their own company links"
  ON public.core_user_companies
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: superadmin pode ver todos
CREATE POLICY "Superadmin can view all company links"
  ON public.core_user_companies
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.core_profiles
      WHERE user_id = auth.uid() AND role = 'superadmin'
    )
  );

-- 2. Atualizar função get_current_user_company_id para o novo modelo
CREATE OR REPLACE FUNCTION public.get_current_user_company_id()
RETURNS UUID
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT company_id
  FROM public.core_user_companies
  WHERE user_id = auth.uid()
    AND is_default = true
  LIMIT 1;
$function$;

-- 3. Criar função para obter company code
CREATE OR REPLACE FUNCTION public.get_current_user_company_code()
RETURNS TEXT
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT c.code
  FROM public.core_user_companies uc
  JOIN public.core_hub_companies c ON c.id = uc.company_id
  WHERE uc.user_id = auth.uid()
    AND uc.is_default = true
  LIMIT 1;
$function$;

-- 4. Criar trigger para sincronizar ao criar perfil (migração de dados antigos)
CREATE OR REPLACE FUNCTION public.sync_user_company_from_metadata()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  v_company_id UUID;
  v_company_code TEXT;
BEGIN
  -- Tentar pegar company_id dos metadados do auth
  v_company_code := (NEW.raw_user_meta_data->>'company_code')::TEXT;
  v_company_id := (NEW.raw_user_meta_data->>'company_id')::UUID;
  
  -- Se não tiver nos metadados, pegar primeira empresa ativa
  IF v_company_id IS NULL THEN
    SELECT id INTO v_company_id
    FROM public.core_hub_companies
    WHERE status = 'active'
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;
  
  -- Criar vínculo se encontrou empresa
  IF v_company_id IS NOT NULL THEN
    INSERT INTO public.core_user_companies (user_id, company_id, is_default)
    VALUES (NEW.id, v_company_id, true)
    ON CONFLICT (user_id, company_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Trigger on auth.users (executado ao criar usuário)
DROP TRIGGER IF EXISTS on_auth_user_created_sync_company ON auth.users;
CREATE TRIGGER on_auth_user_created_sync_company
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_user_company_from_metadata();

-- 5. Migrar dados existentes (se houver usuários sem vínculo)
DO $$
DECLARE
  v_user RECORD;
  v_company_id UUID;
BEGIN
  -- Para cada usuário em core_profiles sem vínculo
  FOR v_user IN 
    SELECT cp.user_id
    FROM public.core_profiles cp
    LEFT JOIN public.core_user_companies cuc ON cuc.user_id = cp.user_id
    WHERE cuc.id IS NULL
  LOOP
    -- Pegar primeira empresa ativa como padrão
    SELECT id INTO v_company_id
    FROM public.core_hub_companies
    WHERE status = 'active'
    ORDER BY created_at ASC
    LIMIT 1;
    
    IF v_company_id IS NOT NULL THEN
      INSERT INTO public.core_user_companies (user_id, company_id, is_default)
      VALUES (v_user.user_id, v_company_id, true)
      ON CONFLICT (user_id, company_id) DO NOTHING;
      
      RAISE NOTICE 'Vínculo criado para user: %', v_user.user_id;
    END IF;
  END LOOP;
END;
$$;

COMMENT ON TABLE public.core_user_companies IS 'Vínculo entre usuários e empresas no modelo multi-tenant novo';
COMMENT ON FUNCTION public.get_current_user_company_id() IS 'Retorna empresa padrão do usuário logado (modelo novo)';
COMMENT ON FUNCTION public.get_current_user_company_code() IS 'Retorna código da empresa padrão do usuário logado';