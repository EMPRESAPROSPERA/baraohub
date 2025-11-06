-- ════════════════════════════════════════════════════════════════════════════
-- SCRIPT 4: LIMPEZA FINAL - REMOVER TABELAS ANTIGAS
-- ════════════════════════════════════════════════════════════════════════════
--
-- ⚠️  ATENÇÃO: EXECUTE APENAS APÓS:
--     1. Migração completa (SCRIPT_2)
--     2. Validação bem-sucedida (SCRIPT_3)
--     3. Testes completos em produção (1-2 semanas)
--     4. Backup do banco completo
--
-- ⚠️  ESTE SCRIPT É DESTRUTIVO E IRREVERSÍVEL!
--     As tabelas antigas serão REMOVIDAS permanentemente!
--
-- ════════════════════════════════════════════════════════════════════════════

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 1: CRIAR BACKUP FINAL DAS TABELAS ANTIGAS
-- ────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '     CRIANDO BACKUP DAS TABELAS ANTIGAS';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Criar tabelas de backup com timestamp
CREATE TABLE IF NOT EXISTS backup_profiles_20251026 AS SELECT * FROM profiles;
CREATE TABLE IF NOT EXISTS backup_settings_20251026 AS SELECT * FROM settings;
CREATE TABLE IF NOT EXISTS backup_module_access_rules_20251026 AS SELECT * FROM module_access_rules WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'module_access_rules');
CREATE TABLE IF NOT EXISTS backup_access_levels_20251026 AS SELECT * FROM access_levels WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'access_levels');
CREATE TABLE IF NOT EXISTS backup_user_roles_20251026 AS SELECT * FROM user_roles WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles');
CREATE TABLE IF NOT EXISTS backup_audit_logs_20251026 AS SELECT * FROM audit_logs WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'audit_logs');

-- Hub tables (se existirem)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_org_groups') THEN
    EXECUTE 'CREATE TABLE backup_hub_org_groups_20251026 AS SELECT * FROM hub_org_groups';
    RAISE NOTICE '  ✅ Backup: hub_org_groups';
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_companies') THEN
    EXECUTE 'CREATE TABLE backup_hub_companies_20251026 AS SELECT * FROM hub_companies';
    RAISE NOTICE '  ✅ Backup: hub_companies';
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_business_units') THEN
    EXECUTE 'CREATE TABLE backup_hub_business_units_20251026 AS SELECT * FROM hub_business_units';
    RAISE NOTICE '  ✅ Backup: hub_business_units';
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 2: ÚLTIMA VALIDAÇÃO ANTES DE REMOVER
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  pode_remover BOOLEAN := true;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '      VALIDAÇÃO FINAL ANTES DE REMOVER';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  -- Verificar core_profiles
  IF (SELECT COUNT(*) FROM core_profiles) = 0 THEN
    RAISE NOTICE '  ❌ core_profiles está VAZIA! NÃO pode remover antigas!';
    pode_remover := false;
  ELSE
    RAISE NOTICE '  ✅ core_profiles tem % registros', (SELECT COUNT(*) FROM core_profiles);
  END IF;
  
  -- Verificar core_settings
  IF (SELECT COUNT(*) FROM core_settings) = 0 THEN
    RAISE NOTICE '  ❌ core_settings está VAZIA! NÃO pode remover antigas!';
    pode_remover := false;
  ELSE
    RAISE NOTICE '  ✅ core_settings tem % registros', (SELECT COUNT(*) FROM core_settings);
  END IF;
  
  -- Verificar Super Admin
  IF NOT EXISTS (SELECT 1 FROM core_profiles WHERE email = 'gabriel@cazula.com.br' AND role = 'superadmin') THEN
    RAISE NOTICE '  ❌ Super Admin Gabriel Cazula NÃO ENCONTRADO!';
    pode_remover := false;
  ELSE
    RAISE NOTICE '  ✅ Super Admin Gabriel Cazula encontrado';
  END IF;
  
  RAISE NOTICE '';
  
  IF pode_remover THEN
    RAISE NOTICE '  ✅ VALIDAÇÃO OK - Pode prosseguir com limpeza';
  ELSE
    RAISE NOTICE '  ❌ VALIDAÇÃO FALHOU - NÃO execute a limpeza!';
    RAISE NOTICE '     → Corrija os problemas acima primeiro';
    RAISE EXCEPTION 'Validação falhou - abortando limpeza';
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 3: REMOVER TRIGGERS ANTIGOS
-- ────────────────────────────────────────────────────────────────────────────

DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
DROP TRIGGER IF EXISTS settings_updated_at ON settings;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users; -- Será recriado

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 4: REMOVER POLÍTICAS ANTIGAS
-- ────────────────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can manage settings" ON settings;
DROP POLICY IF EXISTS "Public settings are readable" ON settings;

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 5: REMOVER TABELAS ANTIGAS (IRREVERSÍVEL!)
-- ────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '       REMOVENDO TABELAS ANTIGAS';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '  ⚠️  ATENÇÃO: Esta operação é IRREVERSÍVEL!';
  RAISE NOTICE '  ⚠️  Backup criado em backup_*_20251026';
  RAISE NOTICE '';
END $$;

-- Remover tabelas Core antigas
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS settings CASCADE;
DROP TABLE IF EXISTS module_access_rules CASCADE;
DROP TABLE IF EXISTS access_levels CASCADE;
DROP TABLE IF EXISTS user_roles CASCADE;
DROP TABLE IF EXISTS audit_logs CASCADE;

-- Remover tabelas Hub antigas (se existirem)
DROP TABLE IF EXISTS hub_module_resource_scopes CASCADE;
DROP TABLE IF EXISTS hub_module_tenant_configs CASCADE;
DROP TABLE IF EXISTS hub_scope_set_members CASCADE;
DROP TABLE IF EXISTS hub_scope_sets CASCADE;
DROP TABLE IF EXISTS hub_business_units CASCADE;
DROP TABLE IF EXISTS hub_companies CASCADE;
DROP TABLE IF EXISTS hub_org_groups CASCADE;

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 6: REMOVER FUNÇÕES ANTIGAS
-- ────────────────────────────────────────────────────────────────────────────

DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS is_admin() CASCADE;
DROP FUNCTION IF EXISTS has_permission(TEXT) CASCADE;
DROP FUNCTION IF EXISTS get_user_role() CASCADE;
DROP FUNCTION IF EXISTS hub_is_admin() CASCADE;

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 7: REMOVER ENUMs/TYPES ANTIGOS
-- ────────────────────────────────────────────────────────────────────────────

DROP TYPE IF EXISTS user_role CASCADE; -- sem core_
DROP TYPE IF EXISTS hub_status CASCADE; -- sem core_
DROP TYPE IF EXISTS hub_company_type CASCADE;
DROP TYPE IF EXISTS hub_scope_kind CASCADE;
DROP TYPE IF EXISTS hub_tenant_scope CASCADE;
DROP TYPE IF EXISTS hub_inherit_mode CASCADE;

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 8: REMOVER ÍNDICES ÓRFÃOS (se houver)
-- ────────────────────────────────────────────────────────────────────────────

-- Índices serão removidos automaticamente com CASCADE nas tabelas

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 9: RESUMO FINAL
-- ────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '           LIMPEZA CONCLUÍDA';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '  ✅ Tabelas antigas removidas';
  RAISE NOTICE '  ✅ Funções antigas removidas';
  RAISE NOTICE '  ✅ ENUMs antigos removidos';
  RAISE NOTICE '  ✅ Backups criados (backup_*_20251026)';
  RAISE NOTICE '';
  RAISE NOTICE '  📊 Sistema agora usa APENAS tabelas core_*';
  RAISE NOTICE '';
  RAISE NOTICE '  📝 RECOMENDAÇÕES:';
  RAISE NOTICE '     1. Teste TODAS as funcionalidades';
  RAISE NOTICE '     2. Monitore por alguns dias';
  RAISE NOTICE '     3. Se tudo OK, pode remover os backups:';
  RAISE NOTICE '        DROP TABLE backup_*_20251026;';
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- FIM DO SCRIPT 4
-- ════════════════════════════════════════════════════════════════════════════
--
-- ✅ LIMPEZA CONCLUÍDA!
--
-- O sistema agora usa apenas:
--   - core_profiles (não profiles)
--   - core_settings (não settings)
--   - core_hub_* (não hub_*)
--   - Funções core_* (não sem prefixo)
--   - ENUMs core_* (não sem prefixo)
--
-- ════════════════════════════════════════════════════════════════════════════

-- SCRIPT 4: LIMPEZA FINAL - REMOVER TABELAS ANTIGAS
-- ════════════════════════════════════════════════════════════════════════════
--
-- ⚠️  ATENÇÃO: EXECUTE APENAS APÓS:
--     1. Migração completa (SCRIPT_2)
--     2. Validação bem-sucedida (SCRIPT_3)
--     3. Testes completos em produção (1-2 semanas)
--     4. Backup do banco completo
--
-- ⚠️  ESTE SCRIPT É DESTRUTIVO E IRREVERSÍVEL!
--     As tabelas antigas serão REMOVIDAS permanentemente!
--
-- ════════════════════════════════════════════════════════════════════════════

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 1: CRIAR BACKUP FINAL DAS TABELAS ANTIGAS
-- ────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '     CRIANDO BACKUP DAS TABELAS ANTIGAS';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

-- Criar tabelas de backup com timestamp
CREATE TABLE IF NOT EXISTS backup_profiles_20251026 AS SELECT * FROM profiles;
CREATE TABLE IF NOT EXISTS backup_settings_20251026 AS SELECT * FROM settings;
CREATE TABLE IF NOT EXISTS backup_module_access_rules_20251026 AS SELECT * FROM module_access_rules WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'module_access_rules');
CREATE TABLE IF NOT EXISTS backup_access_levels_20251026 AS SELECT * FROM access_levels WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'access_levels');
CREATE TABLE IF NOT EXISTS backup_user_roles_20251026 AS SELECT * FROM user_roles WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles');
CREATE TABLE IF NOT EXISTS backup_audit_logs_20251026 AS SELECT * FROM audit_logs WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'audit_logs');

-- Hub tables (se existirem)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_org_groups') THEN
    EXECUTE 'CREATE TABLE backup_hub_org_groups_20251026 AS SELECT * FROM hub_org_groups';
    RAISE NOTICE '  ✅ Backup: hub_org_groups';
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_companies') THEN
    EXECUTE 'CREATE TABLE backup_hub_companies_20251026 AS SELECT * FROM hub_companies';
    RAISE NOTICE '  ✅ Backup: hub_companies';
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_business_units') THEN
    EXECUTE 'CREATE TABLE backup_hub_business_units_20251026 AS SELECT * FROM hub_business_units';
    RAISE NOTICE '  ✅ Backup: hub_business_units';
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 2: ÚLTIMA VALIDAÇÃO ANTES DE REMOVER
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  pode_remover BOOLEAN := true;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '      VALIDAÇÃO FINAL ANTES DE REMOVER';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  -- Verificar core_profiles
  IF (SELECT COUNT(*) FROM core_profiles) = 0 THEN
    RAISE NOTICE '  ❌ core_profiles está VAZIA! NÃO pode remover antigas!';
    pode_remover := false;
  ELSE
    RAISE NOTICE '  ✅ core_profiles tem % registros', (SELECT COUNT(*) FROM core_profiles);
  END IF;
  
  -- Verificar core_settings
  IF (SELECT COUNT(*) FROM core_settings) = 0 THEN
    RAISE NOTICE '  ❌ core_settings está VAZIA! NÃO pode remover antigas!';
    pode_remover := false;
  ELSE
    RAISE NOTICE '  ✅ core_settings tem % registros', (SELECT COUNT(*) FROM core_settings);
  END IF;
  
  -- Verificar Super Admin
  IF NOT EXISTS (SELECT 1 FROM core_profiles WHERE email = 'gabriel@cazula.com.br' AND role = 'superadmin') THEN
    RAISE NOTICE '  ❌ Super Admin Gabriel Cazula NÃO ENCONTRADO!';
    pode_remover := false;
  ELSE
    RAISE NOTICE '  ✅ Super Admin Gabriel Cazula encontrado';
  END IF;
  
  RAISE NOTICE '';
  
  IF pode_remover THEN
    RAISE NOTICE '  ✅ VALIDAÇÃO OK - Pode prosseguir com limpeza';
  ELSE
    RAISE NOTICE '  ❌ VALIDAÇÃO FALHOU - NÃO execute a limpeza!';
    RAISE NOTICE '     → Corrija os problemas acima primeiro';
    RAISE EXCEPTION 'Validação falhou - abortando limpeza';
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 3: REMOVER TRIGGERS ANTIGOS
-- ────────────────────────────────────────────────────────────────────────────

DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
DROP TRIGGER IF EXISTS settings_updated_at ON settings;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users; -- Será recriado

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 4: REMOVER POLÍTICAS ANTIGAS
-- ────────────────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can manage settings" ON settings;
DROP POLICY IF EXISTS "Public settings are readable" ON settings;

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 5: REMOVER TABELAS ANTIGAS (IRREVERSÍVEL!)
-- ────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '       REMOVENDO TABELAS ANTIGAS';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '  ⚠️  ATENÇÃO: Esta operação é IRREVERSÍVEL!';
  RAISE NOTICE '  ⚠️  Backup criado em backup_*_20251026';
  RAISE NOTICE '';
END $$;

-- Remover tabelas Core antigas
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS settings CASCADE;
DROP TABLE IF EXISTS module_access_rules CASCADE;
DROP TABLE IF EXISTS access_levels CASCADE;
DROP TABLE IF EXISTS user_roles CASCADE;
DROP TABLE IF EXISTS audit_logs CASCADE;

-- Remover tabelas Hub antigas (se existirem)
DROP TABLE IF EXISTS hub_module_resource_scopes CASCADE;
DROP TABLE IF EXISTS hub_module_tenant_configs CASCADE;
DROP TABLE IF EXISTS hub_scope_set_members CASCADE;
DROP TABLE IF EXISTS hub_scope_sets CASCADE;
DROP TABLE IF EXISTS hub_business_units CASCADE;
DROP TABLE IF EXISTS hub_companies CASCADE;
DROP TABLE IF EXISTS hub_org_groups CASCADE;

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 6: REMOVER FUNÇÕES ANTIGAS
-- ────────────────────────────────────────────────────────────────────────────

DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS is_admin() CASCADE;
DROP FUNCTION IF EXISTS has_permission(TEXT) CASCADE;
DROP FUNCTION IF EXISTS get_user_role() CASCADE;
DROP FUNCTION IF EXISTS hub_is_admin() CASCADE;

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 7: REMOVER ENUMs/TYPES ANTIGOS
-- ────────────────────────────────────────────────────────────────────────────

DROP TYPE IF EXISTS user_role CASCADE; -- sem core_
DROP TYPE IF EXISTS hub_status CASCADE; -- sem core_
DROP TYPE IF EXISTS hub_company_type CASCADE;
DROP TYPE IF EXISTS hub_scope_kind CASCADE;
DROP TYPE IF EXISTS hub_tenant_scope CASCADE;
DROP TYPE IF EXISTS hub_inherit_mode CASCADE;

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 8: REMOVER ÍNDICES ÓRFÃOS (se houver)
-- ────────────────────────────────────────────────────────────────────────────

-- Índices serão removidos automaticamente com CASCADE nas tabelas

-- ────────────────────────────────────────────────────────────────────────────
-- PASSO 9: RESUMO FINAL
-- ────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '           LIMPEZA CONCLUÍDA';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '  ✅ Tabelas antigas removidas';
  RAISE NOTICE '  ✅ Funções antigas removidas';
  RAISE NOTICE '  ✅ ENUMs antigos removidos';
  RAISE NOTICE '  ✅ Backups criados (backup_*_20251026)';
  RAISE NOTICE '';
  RAISE NOTICE '  📊 Sistema agora usa APENAS tabelas core_*';
  RAISE NOTICE '';
  RAISE NOTICE '  📝 RECOMENDAÇÕES:';
  RAISE NOTICE '     1. Teste TODAS as funcionalidades';
  RAISE NOTICE '     2. Monitore por alguns dias';
  RAISE NOTICE '     3. Se tudo OK, pode remover os backups:';
  RAISE NOTICE '        DROP TABLE backup_*_20251026;';
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- FIM DO SCRIPT 4
-- ════════════════════════════════════════════════════════════════════════════
--
-- ✅ LIMPEZA CONCLUÍDA!
--
-- O sistema agora usa apenas:
--   - core_profiles (não profiles)
--   - core_settings (não settings)
--   - core_hub_* (não hub_*)
--   - Funções core_* (não sem prefixo)
--   - ENUMs core_* (não sem prefixo)
--
-- ════════════════════════════════════════════════════════════════════════════



































