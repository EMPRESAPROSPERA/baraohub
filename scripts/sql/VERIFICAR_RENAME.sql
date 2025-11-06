-- ═══════════════════════════════════════════════════════════════════════════
-- VERIFICAÇÃO DA RENOMEAÇÃO DAS TABELAS CORE
-- ═══════════════════════════════════════════════════════════════════════════
-- Execute no Supabase SQL Editor para verificar que tudo está correto
-- ═══════════════════════════════════════════════════════════════════════════

-- 1. Listar TODAS as tabelas core
SELECT 
  table_name,
  (SELECT count(*) FROM information_schema.columns WHERE table_name = t.table_name AND table_schema = 'public') as column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
  AND table_name LIKE 'core_%'
ORDER BY table_name;

-- Resultado esperado (14 tabelas):
-- core_access_levels
-- core_audit_logs
-- core_hub_business_units
-- core_hub_companies
-- core_hub_module_resource_scopes (opcional)
-- core_hub_module_tenant_configs
-- core_hub_org_groups
-- core_hub_scope_set_members
-- core_hub_scope_sets
-- core_hub_user_scope_assignments (opcional)
-- core_module_access_rules
-- core_profiles
-- core_settings
-- core_user_roles

-- ═══════════════════════════════════════════════════════════════════════════

-- 2. Verificar se NÃO EXISTE nenhuma tabela antiga (sem prefixo)
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'profiles', 
    'settings', 
    'module_access_rules', 
    'access_levels', 
    'user_roles', 
    'audit_logs',
    'hub_org_groups',
    'hub_companies',
    'hub_business_units',
    'hub_scope_sets',
    'hub_scope_set_members',
    'hub_module_tenant_configs',
    'hub_user_scope_assignments'
  );

-- Resultado esperado: NENHUMA LINHA (0 rows)
-- Se retornar algo, você ainda tem tabelas antigas!

-- ═══════════════════════════════════════════════════════════════════════════

-- 3. Verificar RLS (Row Level Security)
SELECT 
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename LIKE 'core_%'
ORDER BY tablename;

-- Resultado esperado: 
-- core_profiles → true
-- core_settings → true
-- core_hub_* → true (todas)

-- ═══════════════════════════════════════════════════════════════════════════

-- 4. Verificar Policies
SELECT 
  tablename,
  policyname
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename LIKE 'core_%'
ORDER BY tablename, policyname;

-- Deve retornar policies para core_profiles, core_settings, core_hub_*

-- ═══════════════════════════════════════════════════════════════════════════

-- 5. Verificar Índices
SELECT 
  tablename,
  indexname
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename LIKE 'core_%'
ORDER BY tablename, indexname;

-- Deve retornar índices como:
-- idx_core_profiles_email
-- idx_core_profiles_access_level
-- idx_core_settings_key
-- idx_core_settings_category
-- etc...

-- ═══════════════════════════════════════════════════════════════════════════

-- 6. Verificar Triggers
SELECT 
  event_object_table as tablename,
  trigger_name
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND (event_object_table LIKE 'core_%' OR event_object_table = 'auth.users')
ORDER BY tablename, trigger_name;

-- Deve incluir:
-- auth.users → on_auth_user_created
-- core_hub_* → hub_*_updated_at

-- ═══════════════════════════════════════════════════════════════════════════

-- 7. Verificar Funções
SELECT 
  proname as function_name,
  pg_get_function_identity_arguments(oid) as arguments
FROM pg_proc
WHERE proname IN (
  'update_updated_at_column',
  'handle_new_user',
  'is_admin',
  'has_permission',
  'get_user_role',
  'hub_is_admin',
  'secure_approve_user',
  'secure_reject_user',
  'secure_update_user_role',
  'secure_update_user_status'
)
  AND pg_function_is_visible(oid)
ORDER BY function_name;

-- Deve retornar todas as funções listadas

-- ═══════════════════════════════════════════════════════════════════════════

-- 8. Verificar Types/ENUMs
SELECT 
  typname as type_name,
  typcategory
FROM pg_type
WHERE typnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
  AND typname IN (
    'user_role',
    'hub_status',
    'hub_company_type',
    'hub_scope_kind',
    'hub_tenant_scope',
    'hub_inherit_mode'
  )
ORDER BY typname;

-- Deve retornar todos os ENUMs listados

-- ═══════════════════════════════════════════════════════════════════════════

-- 9. Teste de INSERT (opcional - apenas se quiser testar)
-- ATENÇÃO: Só execute se quiser criar dados de teste!

-- INSERT INTO core_profiles (user_id, email, access_level)
-- VALUES (
--   auth.uid(), 
--   'teste@exemplo.com',
--   'user'
-- );

-- INSERT INTO core_settings (key, value, category)
-- VALUES (
--   'test_key',
--   '"test_value"'::jsonb,
--   'test'
-- );

-- ═══════════════════════════════════════════════════════════════════════════

-- 10. Teste de SELECT (verificar que não há erro de permissão)
SELECT COUNT(*) as total FROM core_profiles;
SELECT COUNT(*) as total FROM core_settings;
SELECT COUNT(*) as total FROM core_module_access_rules;
SELECT COUNT(*) as total FROM core_access_levels;
SELECT COUNT(*) as total FROM core_user_roles;
SELECT COUNT(*) as total FROM core_audit_logs;
SELECT COUNT(*) as total FROM core_hub_org_groups;
SELECT COUNT(*) as total FROM core_hub_companies;
SELECT COUNT(*) as total FROM core_hub_business_units;
SELECT COUNT(*) as total FROM core_hub_scope_sets;
SELECT COUNT(*) as total FROM core_hub_scope_set_members;
SELECT COUNT(*) as total FROM core_hub_module_tenant_configs;

-- Deve retornar count sem erros (mesmo que seja 0)
-- Se retornar erro "does not exist" → tabela não foi criada/renomeada
-- Se retornar erro "permission denied" → problema de RLS/grants

-- ═══════════════════════════════════════════════════════════════════════════
-- ✅ FIM DA VERIFICAÇÃO
-- ═══════════════════════════════════════════════════════════════════════════


