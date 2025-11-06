-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRATION: RENOMEAR TABELAS CORE COM PREFIXO core_
-- ═══════════════════════════════════════════════════════════════════════════
-- 
-- ⚠️ IMPORTANTE: Execute este script APENAS se você JÁ TEM as tabelas antigas instaladas
-- 
-- Este script renomeia todas as tabelas do Core Database para incluir o prefixo core_
-- permitindo distinguir claramente tabelas do core vs módulos externos.
-- 
-- ANTES DE EXECUTAR:
-- 1. Faça backup do seu banco de dados
-- 2. Verifique que as tabelas antigas existem
-- 3. Execute no Supabase SQL Editor
-- 
-- APÓS EXECUTAR:
-- 1. Limpe o cache do localStorage (F12 → Console → localStorage.clear())
-- 2. Recarregue a aplicação (F5)
-- 3. Faça uma nova verificação do Core Database
-- 
-- ═══════════════════════════════════════════════════════════════════════════

BEGIN;

-- ═══════════════════════════════════════════════════════════════════════════
-- 1. SISTEMA BASE
-- ═══════════════════════════════════════════════════════════════════════════

-- Renomear tabelas
ALTER TABLE IF EXISTS public.profiles RENAME TO core_profiles;
ALTER TABLE IF EXISTS public.settings RENAME TO core_settings;

-- Renomear índices
ALTER INDEX IF EXISTS idx_profiles_email RENAME TO idx_core_profiles_email;
ALTER INDEX IF EXISTS idx_profiles_access_level RENAME TO idx_core_profiles_access_level;
ALTER INDEX IF EXISTS idx_profiles_role RENAME TO idx_core_profiles_role;
ALTER INDEX IF EXISTS idx_profiles_status RENAME TO idx_core_profiles_status;
ALTER INDEX IF EXISTS idx_settings_key RENAME TO idx_core_settings_key;
ALTER INDEX IF EXISTS idx_settings_category RENAME TO idx_core_settings_category;
ALTER INDEX IF EXISTS idx_settings_user_id RENAME TO idx_core_settings_user_id;

-- Atualizar triggers (DROP + CREATE com novos nomes de tabela)
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.core_profiles;
DROP TRIGGER IF EXISTS update_settings_updated_at ON public.core_settings;

-- Recriar triggers se a função update_updated_at_column existir
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_updated_at_column') THEN
    CREATE TRIGGER update_profiles_updated_at
      BEFORE UPDATE ON public.core_profiles
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
      
    CREATE TRIGGER update_settings_updated_at
      BEFORE UPDATE ON public.core_settings
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- ═══════════════════════════════════════════════════════════════════════════
-- 2. CONTROLE DE ACESSO
-- ═══════════════════════════════════════════════════════════════════════════

-- Renomear tabelas
ALTER TABLE IF EXISTS public.module_access_rules RENAME TO core_module_access_rules;
ALTER TABLE IF EXISTS public.access_levels RENAME TO core_access_levels;
ALTER TABLE IF EXISTS public.user_roles RENAME TO core_user_roles;
ALTER TABLE IF EXISTS public.audit_logs RENAME TO core_audit_logs;

-- Renomear índices
ALTER INDEX IF EXISTS idx_module_access_rules_module_id RENAME TO idx_core_module_access_rules_module_id;
ALTER INDEX IF EXISTS idx_module_access_rules_access_level RENAME TO idx_core_module_access_rules_access_level;
ALTER INDEX IF EXISTS idx_audit_logs_user_id RENAME TO idx_core_audit_logs_user_id;
ALTER INDEX IF EXISTS idx_audit_logs_action RENAME TO idx_core_audit_logs_action;
ALTER INDEX IF EXISTS idx_audit_logs_created_at RENAME TO idx_core_audit_logs_created_at;

-- ═══════════════════════════════════════════════════════════════════════════
-- 3. MULTI-TENANCY (HUB)
-- ═══════════════════════════════════════════════════════════════════════════

-- Renomear tabelas
ALTER TABLE IF EXISTS public.hub_org_groups RENAME TO core_hub_org_groups;
ALTER TABLE IF EXISTS public.hub_companies RENAME TO core_hub_companies;
ALTER TABLE IF EXISTS public.hub_business_units RENAME TO core_hub_business_units;
ALTER TABLE IF EXISTS public.hub_scope_sets RENAME TO core_hub_scope_sets;
ALTER TABLE IF EXISTS public.hub_scope_set_members RENAME TO core_hub_scope_set_members;
ALTER TABLE IF EXISTS public.hub_module_tenant_configs RENAME TO core_hub_module_tenant_configs;
ALTER TABLE IF EXISTS public.hub_module_resource_scopes RENAME TO core_hub_module_resource_scopes;

-- Renomear índices únicos compostos
ALTER INDEX IF EXISTS hub_companies_id_group_idx RENAME TO core_hub_companies_id_group_idx;
ALTER INDEX IF EXISTS hub_companies_cnpj_unique RENAME TO core_hub_companies_cnpj_unique;
ALTER INDEX IF EXISTS hub_companies_code_unique RENAME TO core_hub_companies_code_unique;
ALTER INDEX IF EXISTS hub_business_units_code_unique RENAME TO core_hub_business_units_code_unique;
ALTER INDEX IF EXISTS hub_scope_sets_code_idx RENAME TO core_hub_scope_sets_code_idx;
ALTER INDEX IF EXISTS hub_scope_sets_id_group_idx RENAME TO core_hub_scope_sets_id_group_idx;
ALTER INDEX IF EXISTS hub_scope_set_members_org_group_idx RENAME TO core_hub_scope_set_members_org_group_idx;
ALTER INDEX IF EXISTS hub_scope_set_members_company_idx RENAME TO core_hub_scope_set_members_company_idx;
ALTER INDEX IF EXISTS hub_scope_set_members_unit_idx RENAME TO core_hub_scope_set_members_unit_idx;
ALTER INDEX IF EXISTS hub_module_tenant_configs_group_idx RENAME TO core_hub_module_tenant_configs_group_idx;
ALTER INDEX IF EXISTS hub_module_tenant_configs_company_idx RENAME TO core_hub_module_tenant_configs_company_idx;
ALTER INDEX IF EXISTS hub_module_tenant_configs_unit_idx RENAME TO core_hub_module_tenant_configs_unit_idx;
ALTER INDEX IF EXISTS hub_module_tenant_configs_scope_set_idx RENAME TO core_hub_module_tenant_configs_scope_set_idx;
ALTER INDEX IF EXISTS hub_module_tenant_configs_org_group_idx RENAME TO core_hub_module_tenant_configs_org_group_idx;
ALTER INDEX IF EXISTS hub_module_resource_scopes_module_idx RENAME TO core_hub_module_resource_scopes_module_idx;
ALTER INDEX IF EXISTS hub_module_resource_scopes_scope_set_idx RENAME TO core_hub_module_resource_scopes_scope_set_idx;

-- Renomear triggers
DROP TRIGGER IF EXISTS hub_org_groups_updated_at ON public.core_hub_org_groups;
DROP TRIGGER IF EXISTS hub_companies_updated_at ON public.core_hub_companies;
DROP TRIGGER IF EXISTS hub_business_units_updated_at ON public.core_hub_business_units;
DROP TRIGGER IF EXISTS hub_scope_sets_updated_at ON public.core_hub_scope_sets;
DROP TRIGGER IF EXISTS hub_scope_set_members_updated_at ON public.core_hub_scope_set_members;
DROP TRIGGER IF EXISTS hub_module_tenant_configs_updated_at ON public.core_hub_module_tenant_configs;
DROP TRIGGER IF EXISTS hub_module_resource_scopes_updated_at ON public.core_hub_module_resource_scopes;

-- Recriar triggers se a função update_updated_at_column existir
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_updated_at_column') THEN
    CREATE TRIGGER hub_org_groups_updated_at
      BEFORE UPDATE ON public.core_hub_org_groups
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
      
    CREATE TRIGGER hub_companies_updated_at
      BEFORE UPDATE ON public.core_hub_companies
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
      
    CREATE TRIGGER hub_business_units_updated_at
      BEFORE UPDATE ON public.core_hub_business_units
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
      
    CREATE TRIGGER hub_scope_sets_updated_at
      BEFORE UPDATE ON public.core_hub_scope_sets
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
      
    CREATE TRIGGER hub_scope_set_members_updated_at
      BEFORE UPDATE ON public.core_hub_scope_set_members
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
      
    CREATE TRIGGER hub_module_tenant_configs_updated_at
      BEFORE UPDATE ON public.core_hub_module_tenant_configs
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
      
    CREATE TRIGGER hub_module_resource_scopes_updated_at
      BEFORE UPDATE ON public.core_hub_module_resource_scopes
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

-- Renomear constraints (se existirem)
DO $$
BEGIN
  -- hub_companies
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_companies_cnpj_unique') THEN
    ALTER TABLE public.core_hub_companies RENAME CONSTRAINT hub_companies_cnpj_unique TO core_hub_companies_cnpj_unique;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_companies_code_unique') THEN
    ALTER TABLE public.core_hub_companies RENAME CONSTRAINT hub_companies_code_unique TO core_hub_companies_code_unique;
  END IF;
  
  -- hub_business_units
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_business_units_code_unique') THEN
    ALTER TABLE public.core_hub_business_units RENAME CONSTRAINT hub_business_units_code_unique TO core_hub_business_units_code_unique;
  END IF;
  
  -- hub_scope_set_members
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_scope_set_members_single_reference') THEN
    ALTER TABLE public.core_hub_scope_set_members RENAME CONSTRAINT hub_scope_set_members_single_reference TO core_hub_scope_set_members_single_reference;
  END IF;
  
  -- hub_module_tenant_configs
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_module_tenant_configs_company_required') THEN
    ALTER TABLE public.core_hub_module_tenant_configs RENAME CONSTRAINT hub_module_tenant_configs_company_required TO core_hub_module_tenant_configs_company_required;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_module_tenant_configs_scope_fk') THEN
    ALTER TABLE public.core_hub_module_tenant_configs RENAME CONSTRAINT hub_module_tenant_configs_scope_fk TO core_hub_module_tenant_configs_scope_fk;
  END IF;
  
  -- hub_module_resource_scopes
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_module_resource_scopes_unique_resource') THEN
    ALTER TABLE public.core_hub_module_resource_scopes RENAME CONSTRAINT hub_module_resource_scopes_unique_resource TO core_hub_module_resource_scopes_unique_resource;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_module_resource_scopes_scope_fk') THEN
    ALTER TABLE public.core_hub_module_resource_scopes RENAME CONSTRAINT hub_module_resource_scopes_scope_fk TO core_hub_module_resource_scopes_scope_fk;
  END IF;
END $$;

COMMIT;

-- ═══════════════════════════════════════════════════════════════════════════
-- VERIFICAÇÃO PÓS-MIGRAÇÃO
-- ═══════════════════════════════════════════════════════════════════════════

-- Execute para verificar que as tabelas foram renomeadas corretamente:

SELECT 
  table_schema,
  table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name LIKE 'core_%'
ORDER BY table_name;

-- Deve retornar:
-- core_access_levels
-- core_audit_logs
-- core_hub_business_units
-- core_hub_companies
-- core_hub_module_resource_scopes
-- core_hub_module_tenant_configs
-- core_hub_org_groups
-- core_hub_scope_set_members
-- core_hub_scope_sets
-- core_hub_user_scope_assignments (se existir)
-- core_module_access_rules
-- core_profiles
-- core_settings
-- core_user_roles

-- ═══════════════════════════════════════════════════════════════════════════
-- PRÓXIMOS PASSOS
-- ═══════════════════════════════════════════════════════════════════════════
-- 
-- 1. Limpar cache do navegador:
--    - Abra Console (F12)
--    - Execute: localStorage.clear()
--    - Recarregue (F5)
-- 
-- 2. Testar instalação:
--    - Ir em /configuracoes/instalacao
--    - Selecionar Core → Sistema Base
--    - Clicar em "Verificar"
--    - Deve mostrar todas as tabelas como instaladas
-- 
-- 3. Se houver problemas:
--    - Verifique os logs do console (F12)
--    - Execute a query de verificação acima
--    - Contate o suporte técnico
-- 
-- ═══════════════════════════════════════════════════════════════════════════



-- ═══════════════════════════════════════════════════════════════════════════
-- 
-- ⚠️ IMPORTANTE: Execute este script APENAS se você JÁ TEM as tabelas antigas instaladas
-- 
-- Este script renomeia todas as tabelas do Core Database para incluir o prefixo core_
-- permitindo distinguir claramente tabelas do core vs módulos externos.
-- 
-- ANTES DE EXECUTAR:
-- 1. Faça backup do seu banco de dados
-- 2. Verifique que as tabelas antigas existem
-- 3. Execute no Supabase SQL Editor
-- 
-- APÓS EXECUTAR:
-- 1. Limpe o cache do localStorage (F12 → Console → localStorage.clear())
-- 2. Recarregue a aplicação (F5)
-- 3. Faça uma nova verificação do Core Database
-- 
-- ═══════════════════════════════════════════════════════════════════════════

BEGIN;

-- ═══════════════════════════════════════════════════════════════════════════
-- 1. SISTEMA BASE
-- ═══════════════════════════════════════════════════════════════════════════

-- Renomear tabelas
ALTER TABLE IF EXISTS public.profiles RENAME TO core_profiles;
ALTER TABLE IF EXISTS public.settings RENAME TO core_settings;

-- Renomear índices
ALTER INDEX IF EXISTS idx_profiles_email RENAME TO idx_core_profiles_email;
ALTER INDEX IF EXISTS idx_profiles_access_level RENAME TO idx_core_profiles_access_level;
ALTER INDEX IF EXISTS idx_profiles_role RENAME TO idx_core_profiles_role;
ALTER INDEX IF EXISTS idx_profiles_status RENAME TO idx_core_profiles_status;
ALTER INDEX IF EXISTS idx_settings_key RENAME TO idx_core_settings_key;
ALTER INDEX IF EXISTS idx_settings_category RENAME TO idx_core_settings_category;
ALTER INDEX IF EXISTS idx_settings_user_id RENAME TO idx_core_settings_user_id;

-- Atualizar triggers (DROP + CREATE com novos nomes de tabela)
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.core_profiles;
DROP TRIGGER IF EXISTS update_settings_updated_at ON public.core_settings;

-- Recriar triggers se a função update_updated_at_column existir
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_updated_at_column') THEN
    CREATE TRIGGER update_profiles_updated_at
      BEFORE UPDATE ON public.core_profiles
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
      
    CREATE TRIGGER update_settings_updated_at
      BEFORE UPDATE ON public.core_settings
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- ═══════════════════════════════════════════════════════════════════════════
-- 2. CONTROLE DE ACESSO
-- ═══════════════════════════════════════════════════════════════════════════

-- Renomear tabelas
ALTER TABLE IF EXISTS public.module_access_rules RENAME TO core_module_access_rules;
ALTER TABLE IF EXISTS public.access_levels RENAME TO core_access_levels;
ALTER TABLE IF EXISTS public.user_roles RENAME TO core_user_roles;
ALTER TABLE IF EXISTS public.audit_logs RENAME TO core_audit_logs;

-- Renomear índices
ALTER INDEX IF EXISTS idx_module_access_rules_module_id RENAME TO idx_core_module_access_rules_module_id;
ALTER INDEX IF EXISTS idx_module_access_rules_access_level RENAME TO idx_core_module_access_rules_access_level;
ALTER INDEX IF EXISTS idx_audit_logs_user_id RENAME TO idx_core_audit_logs_user_id;
ALTER INDEX IF EXISTS idx_audit_logs_action RENAME TO idx_core_audit_logs_action;
ALTER INDEX IF EXISTS idx_audit_logs_created_at RENAME TO idx_core_audit_logs_created_at;

-- ═══════════════════════════════════════════════════════════════════════════
-- 3. MULTI-TENANCY (HUB)
-- ═══════════════════════════════════════════════════════════════════════════

-- Renomear tabelas
ALTER TABLE IF EXISTS public.hub_org_groups RENAME TO core_hub_org_groups;
ALTER TABLE IF EXISTS public.hub_companies RENAME TO core_hub_companies;
ALTER TABLE IF EXISTS public.hub_business_units RENAME TO core_hub_business_units;
ALTER TABLE IF EXISTS public.hub_scope_sets RENAME TO core_hub_scope_sets;
ALTER TABLE IF EXISTS public.hub_scope_set_members RENAME TO core_hub_scope_set_members;
ALTER TABLE IF EXISTS public.hub_module_tenant_configs RENAME TO core_hub_module_tenant_configs;
ALTER TABLE IF EXISTS public.hub_module_resource_scopes RENAME TO core_hub_module_resource_scopes;

-- Renomear índices únicos compostos
ALTER INDEX IF EXISTS hub_companies_id_group_idx RENAME TO core_hub_companies_id_group_idx;
ALTER INDEX IF EXISTS hub_companies_cnpj_unique RENAME TO core_hub_companies_cnpj_unique;
ALTER INDEX IF EXISTS hub_companies_code_unique RENAME TO core_hub_companies_code_unique;
ALTER INDEX IF EXISTS hub_business_units_code_unique RENAME TO core_hub_business_units_code_unique;
ALTER INDEX IF EXISTS hub_scope_sets_code_idx RENAME TO core_hub_scope_sets_code_idx;
ALTER INDEX IF EXISTS hub_scope_sets_id_group_idx RENAME TO core_hub_scope_sets_id_group_idx;
ALTER INDEX IF EXISTS hub_scope_set_members_org_group_idx RENAME TO core_hub_scope_set_members_org_group_idx;
ALTER INDEX IF EXISTS hub_scope_set_members_company_idx RENAME TO core_hub_scope_set_members_company_idx;
ALTER INDEX IF EXISTS hub_scope_set_members_unit_idx RENAME TO core_hub_scope_set_members_unit_idx;
ALTER INDEX IF EXISTS hub_module_tenant_configs_group_idx RENAME TO core_hub_module_tenant_configs_group_idx;
ALTER INDEX IF EXISTS hub_module_tenant_configs_company_idx RENAME TO core_hub_module_tenant_configs_company_idx;
ALTER INDEX IF EXISTS hub_module_tenant_configs_unit_idx RENAME TO core_hub_module_tenant_configs_unit_idx;
ALTER INDEX IF EXISTS hub_module_tenant_configs_scope_set_idx RENAME TO core_hub_module_tenant_configs_scope_set_idx;
ALTER INDEX IF EXISTS hub_module_tenant_configs_org_group_idx RENAME TO core_hub_module_tenant_configs_org_group_idx;
ALTER INDEX IF EXISTS hub_module_resource_scopes_module_idx RENAME TO core_hub_module_resource_scopes_module_idx;
ALTER INDEX IF EXISTS hub_module_resource_scopes_scope_set_idx RENAME TO core_hub_module_resource_scopes_scope_set_idx;

-- Renomear triggers
DROP TRIGGER IF EXISTS hub_org_groups_updated_at ON public.core_hub_org_groups;
DROP TRIGGER IF EXISTS hub_companies_updated_at ON public.core_hub_companies;
DROP TRIGGER IF EXISTS hub_business_units_updated_at ON public.core_hub_business_units;
DROP TRIGGER IF EXISTS hub_scope_sets_updated_at ON public.core_hub_scope_sets;
DROP TRIGGER IF EXISTS hub_scope_set_members_updated_at ON public.core_hub_scope_set_members;
DROP TRIGGER IF EXISTS hub_module_tenant_configs_updated_at ON public.core_hub_module_tenant_configs;
DROP TRIGGER IF EXISTS hub_module_resource_scopes_updated_at ON public.core_hub_module_resource_scopes;

-- Recriar triggers se a função update_updated_at_column existir
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_updated_at_column') THEN
    CREATE TRIGGER hub_org_groups_updated_at
      BEFORE UPDATE ON public.core_hub_org_groups
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
      
    CREATE TRIGGER hub_companies_updated_at
      BEFORE UPDATE ON public.core_hub_companies
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
      
    CREATE TRIGGER hub_business_units_updated_at
      BEFORE UPDATE ON public.core_hub_business_units
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
      
    CREATE TRIGGER hub_scope_sets_updated_at
      BEFORE UPDATE ON public.core_hub_scope_sets
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
      
    CREATE TRIGGER hub_scope_set_members_updated_at
      BEFORE UPDATE ON public.core_hub_scope_set_members
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
      
    CREATE TRIGGER hub_module_tenant_configs_updated_at
      BEFORE UPDATE ON public.core_hub_module_tenant_configs
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
      
    CREATE TRIGGER hub_module_resource_scopes_updated_at
      BEFORE UPDATE ON public.core_hub_module_resource_scopes
      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

-- Renomear constraints (se existirem)
DO $$
BEGIN
  -- hub_companies
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_companies_cnpj_unique') THEN
    ALTER TABLE public.core_hub_companies RENAME CONSTRAINT hub_companies_cnpj_unique TO core_hub_companies_cnpj_unique;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_companies_code_unique') THEN
    ALTER TABLE public.core_hub_companies RENAME CONSTRAINT hub_companies_code_unique TO core_hub_companies_code_unique;
  END IF;
  
  -- hub_business_units
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_business_units_code_unique') THEN
    ALTER TABLE public.core_hub_business_units RENAME CONSTRAINT hub_business_units_code_unique TO core_hub_business_units_code_unique;
  END IF;
  
  -- hub_scope_set_members
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_scope_set_members_single_reference') THEN
    ALTER TABLE public.core_hub_scope_set_members RENAME CONSTRAINT hub_scope_set_members_single_reference TO core_hub_scope_set_members_single_reference;
  END IF;
  
  -- hub_module_tenant_configs
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_module_tenant_configs_company_required') THEN
    ALTER TABLE public.core_hub_module_tenant_configs RENAME CONSTRAINT hub_module_tenant_configs_company_required TO core_hub_module_tenant_configs_company_required;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_module_tenant_configs_scope_fk') THEN
    ALTER TABLE public.core_hub_module_tenant_configs RENAME CONSTRAINT hub_module_tenant_configs_scope_fk TO core_hub_module_tenant_configs_scope_fk;
  END IF;
  
  -- hub_module_resource_scopes
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_module_resource_scopes_unique_resource') THEN
    ALTER TABLE public.core_hub_module_resource_scopes RENAME CONSTRAINT hub_module_resource_scopes_unique_resource TO core_hub_module_resource_scopes_unique_resource;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hub_module_resource_scopes_scope_fk') THEN
    ALTER TABLE public.core_hub_module_resource_scopes RENAME CONSTRAINT hub_module_resource_scopes_scope_fk TO core_hub_module_resource_scopes_scope_fk;
  END IF;
END $$;

COMMIT;

-- ═══════════════════════════════════════════════════════════════════════════
-- VERIFICAÇÃO PÓS-MIGRAÇÃO
-- ═══════════════════════════════════════════════════════════════════════════

-- Execute para verificar que as tabelas foram renomeadas corretamente:

SELECT 
  table_schema,
  table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name LIKE 'core_%'
ORDER BY table_name;

-- Deve retornar:
-- core_access_levels
-- core_audit_logs
-- core_hub_business_units
-- core_hub_companies
-- core_hub_module_resource_scopes
-- core_hub_module_tenant_configs
-- core_hub_org_groups
-- core_hub_scope_set_members
-- core_hub_scope_sets
-- core_hub_user_scope_assignments (se existir)
-- core_module_access_rules
-- core_profiles
-- core_settings
-- core_user_roles

-- ═══════════════════════════════════════════════════════════════════════════
-- PRÓXIMOS PASSOS
-- ═══════════════════════════════════════════════════════════════════════════
-- 
-- 1. Limpar cache do navegador:
--    - Abra Console (F12)
--    - Execute: localStorage.clear()
--    - Recarregue (F5)
-- 
-- 2. Testar instalação:
--    - Ir em /configuracoes/instalacao
--    - Selecionar Core → Sistema Base
--    - Clicar em "Verificar"
--    - Deve mostrar todas as tabelas como instaladas
-- 
-- 3. Se houver problemas:
--    - Verifique os logs do console (F12)
--    - Execute a query de verificação acima
--    - Contate o suporte técnico
-- 
-- ═══════════════════════════════════════════════════════════════════════════


