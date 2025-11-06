-- ==========================================
-- AUDITORIA COMPLETA: MIGRAÇÃO DE CONTATOS
-- Script para verificar se tudo está correto após a migração
-- ==========================================

\echo ''
\echo '========================================'
\echo '🔍 AUDITORIA: CONTATOS WHATSAPP'
\echo '========================================'
\echo ''

-- ==========================================
-- 1. VERIFICAR ESTRUTURA DAS TABELAS
-- ==========================================

\echo '1️⃣  VERIFICANDO ESTRUTURA DAS TABELAS...'
\echo ''

-- Verificar se as tabelas existem
SELECT 
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'mod_comercial_atendimento_whatsapp_contacts') 
    THEN '✅ Tabela mod_comercial_atendimento_whatsapp_contacts existe'
    ELSE '❌ Tabela mod_comercial_atendimento_whatsapp_contacts NÃO existe'
  END as tabela_contacts;

SELECT 
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'mod_comercial_atendimento_whatsapp_contacts_history') 
    THEN '✅ Tabela mod_comercial_atendimento_whatsapp_contacts_history existe'
    ELSE '❌ Tabela mod_comercial_atendimento_whatsapp_contacts_history NÃO existe'
  END as tabela_history;

\echo ''

-- ==========================================
-- 2. VERIFICAR FOREIGN KEYS
-- ==========================================

\echo '2️⃣  VERIFICANDO FOREIGN KEYS...'
\echo ''

SELECT
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  rc.delete_rule
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
JOIN information_schema.referential_constraints AS rc
  ON rc.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name IN ('mod_comercial_atendimento_whatsapp_contacts', 'mod_comercial_atendimento_whatsapp_contacts_history')
ORDER BY tc.table_name, kcu.column_name;

\echo ''

-- Verificar se ON DELETE CASCADE está configurado corretamente
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 
      FROM information_schema.referential_constraints rc
      JOIN information_schema.table_constraints tc ON rc.constraint_name = tc.constraint_name
      WHERE tc.table_name = 'mod_comercial_atendimento_whatsapp_contacts'
        AND tc.constraint_type = 'FOREIGN KEY'
        AND rc.delete_rule = 'CASCADE'
        AND EXISTS (
          SELECT 1 
          FROM information_schema.key_column_usage kcu
          WHERE kcu.constraint_name = tc.constraint_name
            AND kcu.column_name = 'instance_id'
        )
    )
    THEN '✅ ON DELETE CASCADE configurado para instance_id'
    ELSE '❌ ON DELETE CASCADE NÃO configurado para instance_id'
  END as fk_cascade_instance;

\echo ''

-- ==========================================
-- 3. VERIFICAR RLS (ROW LEVEL SECURITY)
-- ==========================================

\echo '3️⃣  VERIFICANDO ROW LEVEL SECURITY...'
\echo ''

SELECT 
  tablename,
  CASE 
    WHEN rowsecurity THEN '✅ RLS HABILITADO'
    ELSE '❌ RLS DESABILITADO'
  END as rls_status
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('mod_comercial_atendimento_whatsapp_contacts', 'mod_comercial_atendimento_whatsapp_contacts_history')
ORDER BY tablename;

\echo ''

-- Verificar policies criadas
SELECT 
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('mod_comercial_atendimento_whatsapp_contacts', 'mod_comercial_atendimento_whatsapp_contacts_history')
ORDER BY tablename, policyname;

\echo ''

-- Contar policies
SELECT 
  tablename,
  COUNT(*) as total_policies
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('mod_comercial_atendimento_whatsapp_contacts', 'mod_comercial_atendimento_whatsapp_contacts_history')
GROUP BY tablename
ORDER BY tablename;

\echo ''

-- ==========================================
-- 4. VERIFICAR ÍNDICES
-- ==========================================

\echo '4️⃣  VERIFICANDO ÍNDICES...'
\echo ''

SELECT
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('mod_comercial_atendimento_whatsapp_contacts', 'mod_comercial_atendimento_whatsapp_contacts_history')
ORDER BY tablename, indexname;

\echo ''

-- Contar índices
SELECT 
  tablename,
  COUNT(*) as total_indexes
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('mod_comercial_atendimento_whatsapp_contacts', 'mod_comercial_atendimento_whatsapp_contacts_history')
GROUP BY tablename
ORDER BY tablename;

\echo ''

-- Verificar índices importantes
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_indexes 
      WHERE tablename = 'mod_comercial_atendimento_whatsapp_contacts'
        AND indexname LIKE '%ev_id%'
    )
    THEN '✅ Índice em ev_id existe'
    ELSE '❌ Índice em ev_id NÃO existe'
  END as idx_ev_id;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_indexes 
      WHERE tablename = 'mod_comercial_atendimento_whatsapp_contacts'
        AND indexname LIKE '%instance_id%'
    )
    THEN '✅ Índice em instance_id existe'
    ELSE '❌ Índice em instance_id NÃO existe'
  END as idx_instance_id;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_indexes 
      WHERE tablename = 'mod_comercial_atendimento_whatsapp_contacts'
        AND (indexname LIKE '%unique%' OR indexdef LIKE '%UNIQUE%')
    )
    THEN '✅ Constraint UNIQUE(instance_id, ev_id) existe'
    ELSE '❌ Constraint UNIQUE(instance_id, ev_id) NÃO existe'
  END as unique_constraint;

\echo ''

-- ==========================================
-- 5. VERIFICAR TRIGGERS
-- ==========================================

\echo '5️⃣  VERIFICANDO TRIGGERS...'
\echo ''

SELECT
  tgname as trigger_name,
  tgrelid::regclass as table_name,
  tgenabled as enabled,
  tgtype::text as trigger_type,
  proname as function_name
FROM pg_trigger t
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE tgrelid IN (
  SELECT oid FROM pg_class 
  WHERE relname IN ('mod_comercial_atendimento_whatsapp_contacts', 'mod_comercial_atendimento_whatsapp_contacts_history')
)
AND tgisinternal = false
ORDER BY tgrelid::regclass, tgname;

\echo ''

-- Verificar triggers específicos
SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_trigger 
      WHERE tgname = 'trigger_update_whatsapp_contacts_updated_at'
    )
    THEN '✅ Trigger updated_at existe'
    ELSE '❌ Trigger updated_at NÃO existe'
  END as trigger_updated_at;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_trigger 
      WHERE tgname = 'trigger_log_whatsapp_contact_changes'
    )
    THEN '✅ Trigger de histórico existe'
    ELSE '❌ Trigger de histórico NÃO existe'
  END as trigger_history;

\echo ''

-- ==========================================
-- 6. VERIFICAR DADOS MIGRADOS
-- ==========================================

\echo '6️⃣  VERIFICANDO DADOS MIGRADOS...'
\echo ''

-- Total de contatos na tabela
SELECT 
  COUNT(*) as total_contacts,
  COUNT(*) FILTER (WHERE is_active = true) as active_contacts,
  COUNT(*) FILTER (WHERE is_active = false) as inactive_contacts,
  COUNT(*) FILTER (WHERE import_source = 'migration') as migrated_contacts,
  COUNT(*) FILTER (WHERE import_source = 'evolution_api') as api_contacts,
  COUNT(*) FILTER (WHERE ev_is_group = true) as groups,
  COUNT(DISTINCT instance_id) as distinct_instances,
  COUNT(DISTINCT company_id) as distinct_companies
FROM mod_comercial_atendimento_whatsapp_contacts;

\echo ''

-- Contatos por instância
SELECT 
  i.instance_name,
  COUNT(c.id) as total_contacts,
  COUNT(*) FILTER (WHERE c.is_active = true) as active,
  COUNT(*) FILTER (WHERE c.is_active = false) as inactive,
  COUNT(*) FILTER (WHERE c.import_source = 'migration') as migrated
FROM mod_comercial_atendimento_whatsapp_contacts c
LEFT JOIN mod_comercial_atendimento_whatsapp_instances i ON i.id = c.instance_id
GROUP BY i.instance_name
ORDER BY total_contacts DESC;

\echo ''

-- Comparar com dados originais no JSONB
SELECT 
  s.id as setup_id,
  i.instance_name,
  (s.step_contacts_data->'contacts')::jsonb as original_contacts,
  jsonb_array_length(COALESCE(s.step_contacts_data->'contacts', '[]'::jsonb)) as contacts_in_jsonb,
  (SELECT COUNT(*) FROM mod_comercial_atendimento_whatsapp_contacts c WHERE c.instance_id = s.instance_id) as contacts_in_table,
  CASE 
    WHEN jsonb_array_length(COALESCE(s.step_contacts_data->'contacts', '[]'::jsonb)) = 
         (SELECT COUNT(*) FROM mod_comercial_atendimento_whatsapp_contacts c WHERE c.instance_id = s.instance_id AND c.import_source = 'migration')
    THEN '✅ OK'
    ELSE '⚠️  DIVERGÊNCIA'
  END as status
FROM mod_comercial_atendimento_whatsapp_n8n_setup s
LEFT JOIN mod_comercial_atendimento_whatsapp_instances i ON i.id = s.instance_id
WHERE s.step_contacts_data IS NOT NULL
  AND s.step_contacts_data != '{}'::jsonb
  AND s.step_contacts_data ? 'contacts'
  AND jsonb_array_length(COALESCE(s.step_contacts_data->'contacts', '[]'::jsonb)) > 0
ORDER BY contacts_in_jsonb DESC;

\echo ''

-- ==========================================
-- 7. VERIFICAR HISTÓRICO
-- ==========================================

\echo '7️⃣  VERIFICANDO HISTÓRICO...'
\echo ''

SELECT 
  change_type,
  COUNT(*) as total_changes
FROM mod_comercial_atendimento_whatsapp_contacts_history
GROUP BY change_type
ORDER BY total_changes DESC;

\echo ''

-- Verificar se histórico foi criado para contatos migrados
SELECT 
  COUNT(DISTINCT c.id) as contacts_with_history,
  COUNT(h.id) as total_history_entries
FROM mod_comercial_atendimento_whatsapp_contacts c
LEFT JOIN mod_comercial_atendimento_whatsapp_contacts_history h ON h.contact_id = c.id
WHERE c.import_source = 'migration';

\echo ''

-- ==========================================
-- 8. VERIFICAR INTEGRIDADE
-- ==========================================

\echo '8️⃣  VERIFICANDO INTEGRIDADE...'
\echo ''

-- Contatos sem instance_id
SELECT 
  CASE 
    WHEN COUNT(*) = 0 THEN '✅ Nenhum contato sem instance_id'
    ELSE '❌ ' || COUNT(*) || ' contatos sem instance_id'
  END as check_instance_id
FROM mod_comercial_atendimento_whatsapp_contacts
WHERE instance_id IS NULL;

-- Contatos sem company_id
SELECT 
  CASE 
    WHEN COUNT(*) = 0 THEN '✅ Nenhum contato sem company_id'
    ELSE '❌ ' || COUNT(*) || ' contatos sem company_id'
  END as check_company_id
FROM mod_comercial_atendimento_whatsapp_contacts
WHERE company_id IS NULL;

-- Contatos sem ev_id
SELECT 
  CASE 
    WHEN COUNT(*) = 0 THEN '✅ Nenhum contato sem ev_id'
    ELSE '❌ ' || COUNT(*) || ' contatos sem ev_id'
  END as check_ev_id
FROM mod_comercial_atendimento_whatsapp_contacts
WHERE ev_id IS NULL OR ev_id = '';

-- Contatos duplicados (mesma instância + ev_id)
SELECT 
  CASE 
    WHEN COUNT(*) = 0 THEN '✅ Nenhum contato duplicado'
    ELSE '❌ ' || COUNT(*) || ' pares de contatos duplicados'
  END as check_duplicates,
  CASE 
    WHEN COUNT(*) > 0 THEN (
      SELECT string_agg(DISTINCT instance_id::text, ', ')
      FROM (
        SELECT instance_id, ev_id, COUNT(*) as cnt
        FROM mod_comercial_atendimento_whatsapp_contacts
        GROUP BY instance_id, ev_id
        HAVING COUNT(*) > 1
      ) dups
    )
    ELSE NULL
  END as duplicate_instances
FROM (
  SELECT instance_id, ev_id, COUNT(*) as cnt
  FROM mod_comercial_atendimento_whatsapp_contacts
  GROUP BY instance_id, ev_id
  HAVING COUNT(*) > 1
) duplicates;

\echo ''

-- ==========================================
-- 9. VERIFICAR RELACIONAMENTOS
-- ==========================================

\echo '9️⃣  VERIFICANDO RELACIONAMENTOS...'
\echo ''

-- Contatos vinculados a clientes
SELECT 
  COUNT(*) as total_contacts,
  COUNT(*) FILTER (WHERE client_id IS NOT NULL) as linked_to_clients,
  ROUND(100.0 * COUNT(*) FILTER (WHERE client_id IS NOT NULL) / NULLIF(COUNT(*), 0), 2) as percentage_linked
FROM mod_comercial_atendimento_whatsapp_contacts;

\echo ''

-- Contatos vinculados a conversas
SELECT 
  COUNT(*) as total_contacts,
  COUNT(*) FILTER (WHERE conversation_id IS NOT NULL) as linked_to_conversations,
  ROUND(100.0 * COUNT(*) FILTER (WHERE conversation_id IS NOT NULL) / NULLIF(COUNT(*), 0), 2) as percentage_linked
FROM mod_comercial_atendimento_whatsapp_contacts;

\echo ''

-- ==========================================
-- 10. RESUMO FINAL
-- ==========================================

\echo '========================================'
\echo '📊 RESUMO DA AUDITORIA'
\echo '========================================'
\echo ''

SELECT 
  'Total de Contatos' as metric,
  COUNT(*)::text as value
FROM mod_comercial_atendimento_whatsapp_contacts
UNION ALL
SELECT 
  'Contatos Ativos',
  COUNT(*)::text
FROM mod_comercial_atendimento_whatsapp_contacts
WHERE is_active = true
UNION ALL
SELECT 
  'Contatos Migrados',
  COUNT(*)::text
FROM mod_comercial_atendimento_whatsapp_contacts
WHERE import_source = 'migration'
UNION ALL
SELECT 
  'Instâncias com Contatos',
  COUNT(DISTINCT instance_id)::text
FROM mod_comercial_atendimento_whatsapp_contacts
UNION ALL
SELECT 
  'Registros de Histórico',
  COUNT(*)::text
FROM mod_comercial_atendimento_whatsapp_contacts_history
UNION ALL
SELECT 
  'Contatos com Histórico',
  COUNT(DISTINCT contact_id)::text
FROM mod_comercial_atendimento_whatsapp_contacts_history;

\echo ''
\echo '========================================'
\echo '✅ AUDITORIA CONCLUÍDA'
\echo '========================================'
\echo ''

