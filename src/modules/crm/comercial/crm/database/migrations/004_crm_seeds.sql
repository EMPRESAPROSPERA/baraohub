-- ==========================================
-- CRM SEED DATA
-- Dados iniciais para o módulo funcionar
-- Convenção: mod_comercial_crm_*
-- ==========================================

-- IMPORTANTE: Este script usa auth.uid() para pegar o usuário atual
-- Execute após fazer login ou substitua auth.uid() por UUID específico

-- ==========================================
-- 1. FUNIL PADRÃO CORPORATIVO
-- ==========================================

-- Inserir funil padrão (apenas se não existir)
-- CORREÇÃO: Usar primeiro admin encontrado ao invés de UUID inválido
DO $$
DECLARE
  current_user_id UUID := auth.uid();
BEGIN
  -- Se não houver usuário autenticado, buscar primeiro admin
  IF current_user_id IS NULL THEN
    SELECT id INTO current_user_id
    FROM core_profiles
    WHERE role IN ('admin', 'superadmin')
    ORDER BY created_at
    LIMIT 1;
    
    IF current_user_id IS NULL THEN
      RAISE EXCEPTION 'Nenhum usuário admin encontrado. Crie um admin primeiro ou execute esta migration com um usuário logado.';
    END IF;
  END IF;
  
  -- Inserir funil padrão usando current_user_id válido
  INSERT INTO mod_comercial_crm_funnels (id, name, description, type, color, user_id, is_active)
  SELECT 
    'a0000000-0000-0000-0000-000000000001'::UUID,
    'Consórcio Corporativo',
    'Funil padrão para vendas de consórcio corporativo',
    'corporate',
    '#A48CF0',
    current_user_id,
    true
  WHERE NOT EXISTS (
    SELECT 1 FROM mod_comercial_crm_funnels WHERE id = 'a0000000-0000-0000-0000-000000000001'::UUID
  );
END $$;

-- ==========================================
-- 2. ETAPAS PADRÃO DO FUNIL
-- ==========================================

-- Etapa 1: Lead
INSERT INTO mod_comercial_crm_funnel_stages (id, funnel_id, name, color, position, is_active)
SELECT 
  'a1000000-0000-0000-0000-000000000001'::UUID,
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Lead',
  '#94A3B8',
  1,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM mod_comercial_crm_funnel_stages WHERE id = 'a1000000-0000-0000-0000-000000000001'::UUID
);

-- Etapa 2: Contato Inicial
INSERT INTO mod_comercial_crm_funnel_stages (id, funnel_id, name, color, position, is_active)
SELECT 
  'a1000000-0000-0000-0000-000000000002'::UUID,
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Contato Inicial',
  '#91C8F6',
  2,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM mod_comercial_crm_funnel_stages WHERE id = 'a1000000-0000-0000-0000-000000000002'::UUID
);

-- Etapa 3: Em Negociação
INSERT INTO mod_comercial_crm_funnel_stages (id, funnel_id, name, color, position, is_active)
SELECT 
  'a1000000-0000-0000-0000-000000000003'::UUID,
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Em Negociação',
  '#A48CF0',
  3,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM mod_comercial_crm_funnel_stages WHERE id = 'a1000000-0000-0000-0000-000000000003'::UUID
);

-- Etapa 4: Proposta Enviada
INSERT INTO mod_comercial_crm_funnel_stages (id, funnel_id, name, color, position, is_active)
SELECT 
  'a1000000-0000-0000-0000-000000000004'::UUID,
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Proposta Enviada',
  '#FFB3B3',
  4,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM mod_comercial_crm_funnel_stages WHERE id = 'a1000000-0000-0000-0000-000000000004'::UUID
);

-- Etapa 5: Pronto para Fechar
INSERT INTO mod_comercial_crm_funnel_stages (id, funnel_id, name, color, position, is_active)
SELECT 
  'a1000000-0000-0000-0000-000000000005'::UUID,
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Pronto para Fechar',
  '#F4A261',
  5,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM mod_comercial_crm_funnel_stages WHERE id = 'a1000000-0000-0000-0000-000000000005'::UUID
);

-- Etapa 6: Ganho
INSERT INTO mod_comercial_crm_funnel_stages (id, funnel_id, name, color, position, is_active)
SELECT 
  'a1000000-0000-0000-0000-000000000006'::UUID,
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Ganho',
  '#B9FBC0',
  6,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM mod_comercial_crm_funnel_stages WHERE id = 'a1000000-0000-0000-0000-000000000006'::UUID
);

-- Etapa 7: Perdido
INSERT INTO mod_comercial_crm_funnel_stages (id, funnel_id, name, color, position, is_active)
SELECT 
  'a1000000-0000-0000-0000-000000000007'::UUID,
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Perdido',
  '#DC2626',
  7,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM mod_comercial_crm_funnel_stages WHERE id = 'a1000000-0000-0000-0000-000000000007'::UUID
);

-- ==========================================
-- 3. VERIFICAÇÃO
-- ==========================================

-- Verificar que o funil foi criado
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM mod_comercial_crm_funnels WHERE id = 'a0000000-0000-0000-0000-000000000001'::UUID;
  
  IF v_count > 0 THEN
    RAISE NOTICE '✅ Funil padrão "Consórcio Corporativo" criado com sucesso';
    
    SELECT COUNT(*) INTO v_count FROM mod_comercial_crm_funnel_stages WHERE funnel_id = 'a0000000-0000-0000-0000-000000000001'::UUID;
    RAISE NOTICE '✅ % etapas criadas no funil', v_count;
  ELSE
    RAISE WARNING '⚠️  Funil padrão não foi criado. Verifique se há um usuário autenticado.';
  END IF;
END $$;

-- ==========================================
-- ✅ FIM DO SEED CRM
-- ==========================================
-- 1 funil corporativo criado
-- 7 etapas padrão configuradas
-- Pronto para uso em novas instalações
-- ==========================================

-- NOTA: Para criar funil para usuário específico, execute:
-- UPDATE mod_comercial_crm_funnels SET user_id = '{seu-user-id}' WHERE id = 'a0000000-0000-0000-0000-000000000001';
