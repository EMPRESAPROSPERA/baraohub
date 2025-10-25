-- ==========================================
-- CRM SEED DATA
-- Dados iniciais para o módulo funcionar
-- ==========================================

-- IMPORTANTE: Este script usa auth.uid() para pegar o usuário atual
-- Execute após fazer login ou substitua auth.uid() por UUID específico

-- ==========================================
-- 1. FUNIL PADRÃO CORPORATIVO
-- ==========================================

-- Inserir funil padrão (apenas se não existir)
INSERT INTO funnels (id, name, description, type, color, user_id, is_active)
SELECT 
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Consórcio Corporativo',
  'Funil padrão para vendas de consórcio corporativo',
  'corporate',
  '#A48CF0',
  auth.uid(),
  true
WHERE NOT EXISTS (
  SELECT 1 FROM funnels WHERE id = 'a0000000-0000-0000-0000-000000000001'::UUID
);

-- ==========================================
-- 2. ETAPAS PADRÃO DO FUNIL
-- ==========================================

-- Etapa 1: Lead
INSERT INTO funnel_stages (id, funnel_id, name, color, position, is_active)
SELECT 
  'a1000000-0000-0000-0000-000000000001'::UUID,
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Lead',
  '#94A3B8',
  1,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM funnel_stages WHERE id = 'a1000000-0000-0000-0000-000000000001'::UUID
);

-- Etapa 2: Contato Inicial
INSERT INTO funnel_stages (id, funnel_id, name, color, position, is_active)
SELECT 
  'a1000000-0000-0000-0000-000000000002'::UUID,
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Contato Inicial',
  '#91C8F6',
  2,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM funnel_stages WHERE id = 'a1000000-0000-0000-0000-000000000002'::UUID
);

-- Etapa 3: Em Negociação
INSERT INTO funnel_stages (id, funnel_id, name, color, position, is_active)
SELECT 
  'a1000000-0000-0000-0000-000000000003'::UUID,
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Em Negociação',
  '#A48CF0',
  3,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM funnel_stages WHERE id = 'a1000000-0000-0000-0000-000000000003'::UUID
);

-- Etapa 4: Proposta Enviada
INSERT INTO funnel_stages (id, funnel_id, name, color, position, is_active)
SELECT 
  'a1000000-0000-0000-0000-000000000004'::UUID,
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Proposta Enviada',
  '#FFB3B3',
  4,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM funnel_stages WHERE id = 'a1000000-0000-0000-0000-000000000004'::UUID
);

-- Etapa 5: Pronto para Fechar
INSERT INTO funnel_stages (id, funnel_id, name, color, position, is_active)
SELECT 
  'a1000000-0000-0000-0000-000000000005'::UUID,
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Pronto para Fechar',
  '#F4A261',
  5,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM funnel_stages WHERE id = 'a1000000-0000-0000-0000-000000000005'::UUID
);

-- Etapa 6: Ganho
INSERT INTO funnel_stages (id, funnel_id, name, color, position, is_active)
SELECT 
  'a1000000-0000-0000-0000-000000000006'::UUID,
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Ganho',
  '#B9FBC0',
  6,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM funnel_stages WHERE id = 'a1000000-0000-0000-0000-000000000006'::UUID
);

-- Etapa 7: Perdido
INSERT INTO funnel_stages (id, funnel_id, name, color, position, is_active)
SELECT 
  'a1000000-0000-0000-0000-000000000007'::UUID,
  'a0000000-0000-0000-0000-000000000001'::UUID,
  'Perdido',
  '#DC2626',
  7,
  true
WHERE NOT EXISTS (
  SELECT 1 FROM funnel_stages WHERE id = 'a1000000-0000-0000-0000-000000000007'::UUID
);

-- ==========================================
-- 3. VERIFICAÇÃO
-- ==========================================

-- Verificar que o funil foi criado
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count FROM funnels WHERE id = 'a0000000-0000-0000-0000-000000000001'::UUID;
  
  IF v_count > 0 THEN
    RAISE NOTICE '✅ Funil padrão criado com sucesso';
    
    SELECT COUNT(*) INTO v_count FROM funnel_stages WHERE funnel_id = 'a0000000-0000-0000-0000-000000000001'::UUID;
    RAISE NOTICE '✅ % etapas criadas', v_count;
  ELSE
    RAISE WARNING '⚠️  Funil padrão não foi criado. Verifique se há um usuário autenticado.';
  END IF;
END $$;

-- ==========================================
-- FIM DO SEED
-- ==========================================

-- NOTA: Para criar funil para usuário específico, execute:
-- UPDATE funnels SET user_id = '{seu-user-id}' WHERE id = 'a0000000-0000-0000-0000-000000000001';



