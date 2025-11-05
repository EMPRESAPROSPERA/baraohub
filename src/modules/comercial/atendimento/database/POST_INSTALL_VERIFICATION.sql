-- ═══════════════════════════════════════════════════════════════════════════
-- POST-INSTALL VERIFICATION - Migration 015
-- Data: 05/11/2025
-- Objetivo: Verificar se a Migration 015 foi aplicada corretamente
-- ═══════════════════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════════════════
-- 1. VERIFICAR CAMPOS DE PROGRESSO
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  field_count integer;
BEGIN
  SELECT COUNT(*) INTO field_count
  FROM information_schema.columns
  WHERE table_name = 'mod_comercial_atendimento_whatsapp_n8n_setup'
    AND column_name IN ('import_progress', 'import_progress_current', 'import_progress_total');
  
  IF field_count = 3 THEN
    RAISE NOTICE '✅ Campos de progresso criados com sucesso!';
    RAISE NOTICE '   - import_progress (porcentagem)';
    RAISE NOTICE '   - import_progress_current (processados)';
    RAISE NOTICE '   - import_progress_total (total)';
  ELSE
    RAISE WARNING '⚠️  Faltam campos de progresso! Encontrados: %, esperados: 3', field_count;
    RAISE WARNING '   Execute: migrations/015_add_import_progress_fields.sql';
  END IF;
END $$;

-- ═══════════════════════════════════════════════════════════════════════════
-- 2. VERIFICAR ÍNDICE
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'mod_comercial_atendimento_whatsapp_n8n_setup'
      AND indexname = 'idx_n8n_setup_import_progress'
  ) THEN
    RAISE NOTICE '✅ Índice de progresso criado com sucesso!';
  ELSE
    RAISE WARNING '⚠️  Índice idx_n8n_setup_import_progress não encontrado';
  END IF;
END $$;

-- ═══════════════════════════════════════════════════════════════════════════
-- 3. VERIFICAR ESTRUTURA DA TABELA DE CONTATOS
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  contact_table_exists boolean;
  contact_count integer;
BEGIN
  -- Verificar se a tabela existe
  SELECT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_name = 'mod_comercial_atendimento_whatsapp_contacts'
  ) INTO contact_table_exists;
  
  IF contact_table_exists THEN
    RAISE NOTICE '✅ Tabela de contatos existe';
    
    -- Contar contatos
    SELECT COUNT(*) INTO contact_count
    FROM mod_comercial_atendimento_whatsapp_contacts;
    
    RAISE NOTICE '   Total de contatos: %', contact_count;
  ELSE
    RAISE WARNING '⚠️  Tabela de contatos não encontrada!';
    RAISE WARNING '   Execute: migrations/012_whatsapp_contacts.sql';
  END IF;
END $$;

-- ═══════════════════════════════════════════════════════════════════════════
-- 4. DETALHES DOS CAMPOS DE PROGRESSO
-- ═══════════════════════════════════════════════════════════════════════════

SELECT 
  column_name,
  data_type,
  column_default,
  is_nullable,
  col_description('mod_comercial_atendimento_whatsapp_n8n_setup'::regclass, ordinal_position) as description
FROM information_schema.columns
WHERE table_name = 'mod_comercial_atendimento_whatsapp_n8n_setup'
  AND column_name LIKE 'import_progress%'
ORDER BY column_name;

-- ═══════════════════════════════════════════════════════════════════════════
-- 5. TESTAR FUNCIONALIDADE DE PROGRESSO
-- ═══════════════════════════════════════════════════════════════════════════

-- Verificar se há importações em andamento
SELECT 
  i.instance_name,
  s.import_progress || '%' as progresso_percentual,
  s.import_progress_current || ' de ' || s.import_progress_total as contatos_processados,
  s.step_contacts_status as status,
  s.updated_at as ultima_atualizacao
FROM mod_comercial_atendimento_whatsapp_n8n_setup s
LEFT JOIN mod_comercial_atendimento_whatsapp_instances i ON i.id = s.instance_id
WHERE s.import_progress IS NOT NULL
ORDER BY s.updated_at DESC
LIMIT 5;

-- ═══════════════════════════════════════════════════════════════════════════
-- 6. ESTATÍSTICAS DE CONTATOS POR INSTÂNCIA
-- ═══════════════════════════════════════════════════════════════════════════

SELECT 
  i.instance_name,
  COUNT(*) as total_contatos,
  COUNT(*) FILTER (WHERE c.is_active = true) as ativos,
  COUNT(*) FILTER (WHERE c.is_active = false) as inativos,
  COUNT(*) FILTER (WHERE c.ev_is_group = true) as grupos,
  COUNT(*) FILTER (WHERE c.ev_is_group = false) as individuais,
  MAX(c.last_seen_at) as ultimo_contato_ativo
FROM mod_comercial_atendimento_whatsapp_contacts c
JOIN mod_comercial_atendimento_whatsapp_instances i ON i.id = c.instance_id
GROUP BY i.instance_name, i.id
ORDER BY total_contatos DESC;

-- ═══════════════════════════════════════════════════════════════════════════
-- 7. VERIFICAR ÍNDICES DE PERFORMANCE
-- ═══════════════════════════════════════════════════════════════════════════

SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename IN (
  'mod_comercial_atendimento_whatsapp_n8n_setup',
  'mod_comercial_atendimento_whatsapp_contacts'
)
  AND indexname LIKE '%import%' OR indexname LIKE '%progress%'
ORDER BY tablename, indexname;

-- ═══════════════════════════════════════════════════════════════════════════
-- 8. RESUMO FINAL
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  progress_fields_ok boolean;
  index_ok boolean;
  contacts_table_ok boolean;
  total_contacts integer;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════════════';
  RAISE NOTICE '  RESUMO DA VERIFICAÇÃO - MIGRATION 015';
  RAISE NOTICE '═══════════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  -- Verificar campos
  SELECT COUNT(*) = 3 INTO progress_fields_ok
  FROM information_schema.columns
  WHERE table_name = 'mod_comercial_atendimento_whatsapp_n8n_setup'
    AND column_name IN ('import_progress', 'import_progress_current', 'import_progress_total');
  
  -- Verificar índice
  SELECT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE indexname = 'idx_n8n_setup_import_progress'
  ) INTO index_ok;
  
  -- Verificar tabela de contatos
  SELECT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_name = 'mod_comercial_atendimento_whatsapp_contacts'
  ) INTO contacts_table_ok;
  
  -- Contar contatos
  IF contacts_table_ok THEN
    SELECT COUNT(*) INTO total_contacts
    FROM mod_comercial_atendimento_whatsapp_contacts;
  ELSE
    total_contacts := 0;
  END IF;
  
  -- Resultados
  IF progress_fields_ok THEN
    RAISE NOTICE '✅ Campos de progresso: OK';
  ELSE
    RAISE WARNING '❌ Campos de progresso: FALTANDO';
  END IF;
  
  IF index_ok THEN
    RAISE NOTICE '✅ Índice de progresso: OK';
  ELSE
    RAISE WARNING '❌ Índice de progresso: FALTANDO';
  END IF;
  
  IF contacts_table_ok THEN
    RAISE NOTICE '✅ Tabela de contatos: OK (% contatos)', total_contacts;
  ELSE
    RAISE WARNING '❌ Tabela de contatos: FALTANDO';
  END IF;
  
  RAISE NOTICE '';
  
  IF progress_fields_ok AND index_ok AND contacts_table_ok THEN
    RAISE NOTICE '🎉 MIGRATION 015 APLICADA COM SUCESSO!';
    RAISE NOTICE '';
    RAISE NOTICE 'Próximos passos:';
    RAISE NOTICE '1. Testar importação de contatos';
    RAISE NOTICE '2. Verificar progresso em tempo real';
    RAISE NOTICE '3. Confirmar performance melhorada';
  ELSE
    RAISE WARNING '⚠️  MIGRATION 015 INCOMPLETA!';
    RAISE WARNING '';
    RAISE WARNING 'Execute as migrations faltantes:';
    IF NOT contacts_table_ok THEN
      RAISE WARNING '- migrations/012_whatsapp_contacts.sql';
    END IF;
    IF NOT progress_fields_ok OR NOT index_ok THEN
      RAISE WARNING '- migrations/015_add_import_progress_fields.sql';
    END IF;
  END IF;
  
  RAISE NOTICE '═══════════════════════════════════════════════════════════════';
END $$;

