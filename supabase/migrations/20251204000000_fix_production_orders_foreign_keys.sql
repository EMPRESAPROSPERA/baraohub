-- =============================================================================
-- Correção de Foreign Keys após renomeação de production_orders -> mod_producao_ordens
-- =============================================================================
-- Esta migração corrige todas as foreign keys que ainda referenciam
-- a tabela antiga 'production_orders' para apontar para 'mod_producao_ordens'

-- =============================================================================
-- 1. production_history
-- =============================================================================
-- Remover foreign key antiga
ALTER TABLE IF EXISTS public.production_history
  DROP CONSTRAINT IF EXISTS production_history_production_order_id_fkey;

-- Recriar foreign key apontando para mod_producao_ordens
ALTER TABLE IF EXISTS public.production_history
  ADD CONSTRAINT production_history_production_order_id_fkey
  FOREIGN KEY (production_order_id)
  REFERENCES public.mod_producao_ordens(id)
  ON DELETE CASCADE;

-- =============================================================================
-- 2. quality_control
-- =============================================================================
-- Remover foreign key antiga
ALTER TABLE IF EXISTS public.quality_control
  DROP CONSTRAINT IF EXISTS quality_control_production_order_id_fkey;

-- Recriar foreign key apontando para mod_producao_ordens
ALTER TABLE IF EXISTS public.quality_control
  ADD CONSTRAINT quality_control_production_order_id_fkey
  FOREIGN KEY (production_order_id)
  REFERENCES public.mod_producao_ordens(id)
  ON DELETE CASCADE;

-- =============================================================================
-- 3. production_order_history
-- =============================================================================
-- Remover foreign key antiga
ALTER TABLE IF EXISTS public.production_order_history
  DROP CONSTRAINT IF EXISTS production_order_history_production_order_id_fkey;

-- Recriar foreign key apontando para mod_producao_ordens
ALTER TABLE IF EXISTS public.production_order_history
  ADD CONSTRAINT production_order_history_production_order_id_fkey
  FOREIGN KEY (production_order_id)
  REFERENCES public.mod_producao_ordens(id)
  ON DELETE CASCADE;

-- =============================================================================
-- 4. production_pauses
-- =============================================================================
-- Remover foreign key antiga
ALTER TABLE IF EXISTS public.production_pauses
  DROP CONSTRAINT IF EXISTS production_pauses_production_order_id_fkey;

-- Recriar foreign key apontando para mod_producao_ordens
ALTER TABLE IF EXISTS public.production_pauses
  ADD CONSTRAINT production_pauses_production_order_id_fkey
  FOREIGN KEY (production_order_id)
  REFERENCES public.mod_producao_ordens(id)
  ON DELETE CASCADE;

-- =============================================================================
-- 5. production_order_steps
-- =============================================================================
-- Remover foreign key antiga
ALTER TABLE IF EXISTS public.production_order_steps
  DROP CONSTRAINT IF EXISTS production_order_steps_production_order_id_fkey;

-- Recriar foreign key apontando para mod_producao_ordens
ALTER TABLE IF EXISTS public.production_order_steps
  ADD CONSTRAINT production_order_steps_production_order_id_fkey
  FOREIGN KEY (production_order_id)
  REFERENCES public.mod_producao_ordens(id)
  ON DELETE CASCADE;

-- =============================================================================
-- 6. Atualizar função log_production_order_action
-- =============================================================================
-- A função busca dados de production_orders, precisa usar mod_producao_ordens
CREATE OR REPLACE FUNCTION log_production_order_action(
  p_production_order_id UUID,
  p_action_type TEXT,
  p_action_description TEXT,
  p_action_details JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_company_id UUID;
  v_user_name TEXT;
  v_history_id UUID;
BEGIN
  -- Buscar company_id da ordem (agora de mod_producao_ordens)
  SELECT hub_company_id INTO v_company_id
  FROM mod_producao_ordens
  WHERE id = p_production_order_id;

  -- Se não encontrou, tentar company_id (fallback para compatibilidade)
  IF v_company_id IS NULL THEN
    SELECT company_id INTO v_company_id
    FROM mod_producao_ordens
    WHERE id = p_production_order_id;
  END IF;

  -- Buscar nome do usuário
  -- ✅ CORRIGIDO: core_profiles tem apenas first_name, last_name e email
  -- NÃO tem 'name' nem 'full_name'
  SELECT COALESCE(
    NULLIF(TRIM(CONCAT(COALESCE(p.first_name, ''), ' ', COALESCE(p.last_name, ''))), ''), -- Concatena first_name + last_name
    p.email,                                                                                  -- Fallback para email
    auth.email()                                                                              -- Último fallback
  ) INTO v_user_name
  FROM core_profiles p
  WHERE p.user_id = auth.uid();

  -- Se não encontrou nome, usar email do auth
  IF v_user_name IS NULL OR TRIM(v_user_name) = '' THEN
    v_user_name := COALESCE(auth.email(), 'Sistema');
  END IF;

  -- Inserir no histórico
  INSERT INTO production_order_history (
    production_order_id,
    company_id,
    action_type,
    action_description,
    action_details,
    performed_by,
    performed_by_name
  ) VALUES (
    p_production_order_id,
    v_company_id,
    p_action_type,
    p_action_description,
    p_action_details,
    auth.uid(),
    v_user_name
  )
  RETURNING id INTO v_history_id;

  RETURN v_history_id;
END;
$$;

-- =============================================================================
-- 7. Verificar se há outras foreign keys que precisam ser corrigidas
-- =============================================================================
-- Listar todas as foreign keys que ainda referenciam production_orders
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT
      tc.table_name,
      tc.constraint_name,
      kcu.column_name
    FROM information_schema.table_constraints AS tc
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND ccu.table_name = 'production_orders'
      AND tc.table_schema = 'public'
  LOOP
    RAISE NOTICE 'Foreign key encontrada: %.% -> production_orders (precisa ser corrigida manualmente)', 
      r.table_name, r.constraint_name;
  END LOOP;
END $$;

