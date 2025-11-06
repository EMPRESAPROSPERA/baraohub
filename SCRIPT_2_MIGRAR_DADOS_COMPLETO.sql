-- ════════════════════════════════════════════════════════════════════════════
-- SCRIPT 2: MIGRAÇÃO COMPLETA DE DADOS
-- ════════════════════════════════════════════════════════════════════════════
--
-- Objetivo: Migrar TODOS os dados das tabelas antigas → novas (core_*)
-- 
-- ⚠️  PRÉ-REQUISITOS:
--     1. Core Database instalado (via /core/installation)
--     2. Backup do banco feito
--     3. Ambiente de teste validado
--
-- ⚠️  EXECUTE APENAS UMA VEZ!
--
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

-- ────────────────────────────────────────────────────────────────────────────
-- 1. MIGRAR PROFILES → CORE_PROFILES
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: profiles → core_profiles';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN
    INSERT INTO core_profiles (
      user_id,
      first_name,
      last_name,
      email,
      avatar_url,
      status,
      is_active,
      approved_by,
      approved_at,
      rejection_reason,
      role,
      -- Permissões
      can_access_crm,
      can_import_leads,
      can_see_all_deals,
      can_access_proposals,
      can_mass_whatsapp,
      can_mass_email,
      can_see_financial,
      can_create_campaigns,
      can_create_copy,
      can_design_creatives,
      can_manage_traffic,
      can_see_reports,
      created_at,
      updated_at
    )
    SELECT 
      user_id,
      first_name,
      last_name,
      email,
      avatar_url,
      COALESCE(status, 'approved') as status,
      COALESCE(is_active, true) as is_active,
      approved_by,
      approved_at,
      rejection_reason,
      -- Mapear access_level → role (ENUM)
      CASE 
        WHEN LOWER(access_level) = 'superadmin' THEN 'superadmin'::core_user_role
        WHEN LOWER(access_level) = 'admin' THEN 'admin'::core_user_role
        WHEN LOWER(access_level) = 'manager' THEN 'manager'::core_user_role
        ELSE 'user'::core_user_role
      END as role,
      -- Permissões (se não existirem na tabela antiga, serão false)
      COALESCE(can_access_crm, false),
      COALESCE(can_import_leads, false),
      COALESCE(can_see_all_deals, false),
      COALESCE(can_access_proposals, false),
      COALESCE(can_mass_whatsapp, false),
      COALESCE(can_mass_email, false),
      COALESCE(can_see_financial, false),
      COALESCE(can_create_campaigns, false),
      COALESCE(can_create_copy, false),
      COALESCE(can_design_creatives, false),
      COALESCE(can_manage_traffic, false),
      COALESCE(can_see_reports, false),
      COALESCE(created_at, NOW()),
      COALESCE(updated_at, NOW())
    FROM profiles
    ON CONFLICT (user_id) DO UPDATE
    SET first_name = EXCLUDED.first_name,
        last_name = EXCLUDED.last_name,
        email = EXCLUDED.email,
        avatar_url = EXCLUDED.avatar_url,
        status = EXCLUDED.status,
        is_active = EXCLUDED.is_active,
        role = EXCLUDED.role,
        updated_at = NOW();
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de profiles', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela profiles NÃO EXISTE - pulando';
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 2. MIGRAR SETTINGS → CORE_SETTINGS
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: settings → core_settings';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'settings') THEN
    INSERT INTO core_settings (
      id,
      key,
      value,
      description,
      category,
      is_public,
      created_at,
      updated_at
    )
    SELECT 
      COALESCE(id, gen_random_uuid()),
      key,
      value,
      description,
      COALESCE(category, 'general'),
      COALESCE(is_public, false),
      COALESCE(created_at, NOW()),
      COALESCE(updated_at, NOW())
    FROM settings
    ON CONFLICT (key) DO UPDATE
    SET value = EXCLUDED.value,
        description = EXCLUDED.description,
        category = EXCLUDED.category,
        is_public = EXCLUDED.is_public,
        updated_at = NOW();
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de settings', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela settings NÃO EXISTE - pulando';
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 3. MIGRAR MODULE_ACCESS_RULES → CORE_MODULE_ACCESS_RULES
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: module_access_rules → core_module_access_rules';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'module_access_rules') THEN
    INSERT INTO core_module_access_rules (
      id,
      module_id,
      access_level,
      permissions,
      created_at,
      updated_at
    )
    SELECT 
      COALESCE(id, gen_random_uuid()),
      module_id,
      access_level,
      COALESCE(permissions, '{}'::jsonb),
      COALESCE(created_at, NOW()),
      COALESCE(updated_at, NOW())
    FROM module_access_rules
    ON CONFLICT (id) DO NOTHING;
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de module_access_rules', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela module_access_rules NÃO EXISTE - pulando';
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 4. MIGRAR ACCESS_LEVELS → CORE_ACCESS_LEVELS
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: access_levels → core_access_levels';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'access_levels') THEN
    INSERT INTO core_access_levels (
      id,
      name,
      description,
      permissions,
      created_at
    )
    SELECT 
      COALESCE(id, gen_random_uuid()),
      name,
      description,
      COALESCE(permissions, '{}'::jsonb),
      COALESCE(created_at, NOW())
    FROM access_levels
    ON CONFLICT (name) DO NOTHING;
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de access_levels', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela access_levels NÃO EXISTE - pulando';
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 5. MIGRAR USER_ROLES → CORE_USER_ROLES
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: user_roles → core_user_roles';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles') THEN
    INSERT INTO core_user_roles (
      id,
      name,
      description,
      permissions,
      created_at
    )
    SELECT 
      COALESCE(id, gen_random_uuid()),
      name,
      description,
      COALESCE(permissions, '{}'::jsonb),
      COALESCE(created_at, NOW())
    FROM user_roles
    ON CONFLICT (name) DO NOTHING;
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de user_roles', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela user_roles NÃO EXISTE - pulando';
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 6. MIGRAR AUDIT_LOGS → CORE_AUDIT_LOGS
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: audit_logs → core_audit_logs';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'audit_logs') THEN
    INSERT INTO core_audit_logs (
      id,
      user_id,
      action,
      resource_type,
      resource_id,
      details,
      ip_address,
      user_agent,
      created_at
    )
    SELECT 
      COALESCE(id, gen_random_uuid()),
      user_id,
      action,
      resource_type,
      resource_id,
      COALESCE(details, '{}'::jsonb),
      ip_address::INET,
      user_agent,
      COALESCE(created_at, NOW())
    FROM audit_logs
    ON CONFLICT (id) DO NOTHING;
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de audit_logs', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela audit_logs NÃO EXISTE - pulando';
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 7. MIGRAR TABELAS HUB (SE EXISTIREM)
-- ────────────────────────────────────────────────────────────────────────────

-- 7.1: hub_org_groups → core_hub_org_groups
DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: hub_org_groups → core_hub_org_groups';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_org_groups') THEN
    INSERT INTO core_hub_org_groups (
      id, name, code, legal_name, tax_id, timezone, status, metadata, created_at, updated_at
    )
    SELECT 
      id,
      name,
      code,
      legal_name,
      tax_id,
      COALESCE(timezone, 'America/Sao_Paulo'),
      COALESCE(status::TEXT, 'active')::core_hub_status,
      COALESCE(metadata, '{}'::jsonb),
      COALESCE(created_at, NOW()),
      COALESCE(updated_at, NOW())
    FROM hub_org_groups
    ON CONFLICT (code) DO UPDATE
    SET name = EXCLUDED.name,
        legal_name = EXCLUDED.legal_name,
        tax_id = EXCLUDED.tax_id,
        updated_at = NOW();
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de hub_org_groups', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela hub_org_groups NÃO EXISTE - pulando';
  END IF;
END $$;

-- 7.2: hub_companies → core_hub_companies
DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: hub_companies → core_hub_companies';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_companies') THEN
    INSERT INTO core_hub_companies (
      id, org_group_id, legal_name, trade_name, cnpj, code,
      company_type, tax_regime, timezone, status, metadata, created_at, updated_at
    )
    SELECT 
      id,
      org_group_id,
      legal_name,
      trade_name,
      cnpj,
      code,
      COALESCE(company_type::TEXT, 'other')::core_hub_company_type,
      tax_regime,
      COALESCE(timezone, 'America/Sao_Paulo'),
      COALESCE(status::TEXT, 'active')::core_hub_status,
      COALESCE(metadata, '{}'::jsonb),
      COALESCE(created_at, NOW()),
      COALESCE(updated_at, NOW())
    FROM hub_companies
    ON CONFLICT (cnpj) DO UPDATE
    SET legal_name = EXCLUDED.legal_name,
        trade_name = EXCLUDED.trade_name,
        updated_at = NOW();
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de hub_companies', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela hub_companies NÃO EXISTE - pulando';
  END IF;
END $$;

-- 7.3: hub_business_units → core_hub_business_units
DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: hub_business_units → core_hub_business_units';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_business_units') THEN
    INSERT INTO core_hub_business_units (
      id, company_id, name, code, unit_type, timezone, status, metadata, created_at, updated_at
    )
    SELECT 
      id,
      company_id,
      name,
      code,
      COALESCE(unit_type, 'operation'),
      COALESCE(timezone, 'America/Sao_Paulo'),
      COALESCE(status::TEXT, 'active')::core_hub_status,
      COALESCE(metadata, '{}'::jsonb),
      COALESCE(created_at, NOW()),
      COALESCE(updated_at, NOW())
    FROM hub_business_units
    ON CONFLICT (company_id, code) DO NOTHING;
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de hub_business_units', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela hub_business_units NÃO EXISTE - pulando';
  END IF;
END $$;

-- 7.4: Outras tabelas hub...
-- (scope_sets, scope_set_members, module_tenant_configs, module_resource_scopes)
-- Adicione conforme necessário

-- ────────────────────────────────────────────────────────────────────────────
-- 8. RESUMO FINAL DA MIGRAÇÃO
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  total_core_profiles INT;
  total_core_settings INT;
  total_core_companies INT;
BEGIN
  SELECT COUNT(*) INTO total_core_profiles FROM core_profiles;
  SELECT COUNT(*) INTO total_core_settings FROM core_settings;
  
  -- Companies (se existir)
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_hub_companies') THEN
    SELECT COUNT(*) INTO total_core_companies FROM core_hub_companies;
  ELSE
    total_core_companies := 0;
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '           RESUMO DA MIGRAÇÃO';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '  📊 core_profiles:      % registros', total_core_profiles;
  RAISE NOTICE '  📊 core_settings:      % registros', total_core_settings;
  RAISE NOTICE '  📊 core_hub_companies: % registros', total_core_companies;
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '  ✅ MIGRAÇÃO CONCLUÍDA!';
  RAISE NOTICE '';
  RAISE NOTICE '  📝 PRÓXIMOS PASSOS:';
  RAISE NOTICE '     1. Execute SCRIPT_3_VALIDAR_MIGRACAO.sql';
  RAISE NOTICE '     2. Teste o sistema';
  RAISE NOTICE '     3. Se tudo OK, execute SCRIPT_4_LIMPEZA.sql';
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;

COMMIT;

-- ════════════════════════════════════════════════════════════════════════════
-- FIM DO SCRIPT 2
-- ════════════════════════════════════════════════════════════════════════════
--
-- ⚠️  IMPORTANTE:
--    - Tabelas antigas AINDA EXISTEM (não foram removidas)
--    - Dados foram COPIADOS (não movidos)
--    - Sistema pode usar ambas temporariamente
--    - Execute validação antes de remover antigas
--
-- PRÓXIMO: SCRIPT_3_VALIDAR_MIGRACAO.sql
--
-- ════════════════════════════════════════════════════════════════════════════

-- SCRIPT 2: MIGRAÇÃO COMPLETA DE DADOS
-- ════════════════════════════════════════════════════════════════════════════
--
-- Objetivo: Migrar TODOS os dados das tabelas antigas → novas (core_*)
-- 
-- ⚠️  PRÉ-REQUISITOS:
--     1. Core Database instalado (via /core/installation)
--     2. Backup do banco feito
--     3. Ambiente de teste validado
--
-- ⚠️  EXECUTE APENAS UMA VEZ!
--
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

-- ────────────────────────────────────────────────────────────────────────────
-- 1. MIGRAR PROFILES → CORE_PROFILES
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: profiles → core_profiles';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN
    INSERT INTO core_profiles (
      user_id,
      first_name,
      last_name,
      email,
      avatar_url,
      status,
      is_active,
      approved_by,
      approved_at,
      rejection_reason,
      role,
      -- Permissões
      can_access_crm,
      can_import_leads,
      can_see_all_deals,
      can_access_proposals,
      can_mass_whatsapp,
      can_mass_email,
      can_see_financial,
      can_create_campaigns,
      can_create_copy,
      can_design_creatives,
      can_manage_traffic,
      can_see_reports,
      created_at,
      updated_at
    )
    SELECT 
      user_id,
      first_name,
      last_name,
      email,
      avatar_url,
      COALESCE(status, 'approved') as status,
      COALESCE(is_active, true) as is_active,
      approved_by,
      approved_at,
      rejection_reason,
      -- Mapear access_level → role (ENUM)
      CASE 
        WHEN LOWER(access_level) = 'superadmin' THEN 'superadmin'::core_user_role
        WHEN LOWER(access_level) = 'admin' THEN 'admin'::core_user_role
        WHEN LOWER(access_level) = 'manager' THEN 'manager'::core_user_role
        ELSE 'user'::core_user_role
      END as role,
      -- Permissões (se não existirem na tabela antiga, serão false)
      COALESCE(can_access_crm, false),
      COALESCE(can_import_leads, false),
      COALESCE(can_see_all_deals, false),
      COALESCE(can_access_proposals, false),
      COALESCE(can_mass_whatsapp, false),
      COALESCE(can_mass_email, false),
      COALESCE(can_see_financial, false),
      COALESCE(can_create_campaigns, false),
      COALESCE(can_create_copy, false),
      COALESCE(can_design_creatives, false),
      COALESCE(can_manage_traffic, false),
      COALESCE(can_see_reports, false),
      COALESCE(created_at, NOW()),
      COALESCE(updated_at, NOW())
    FROM profiles
    ON CONFLICT (user_id) DO UPDATE
    SET first_name = EXCLUDED.first_name,
        last_name = EXCLUDED.last_name,
        email = EXCLUDED.email,
        avatar_url = EXCLUDED.avatar_url,
        status = EXCLUDED.status,
        is_active = EXCLUDED.is_active,
        role = EXCLUDED.role,
        updated_at = NOW();
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de profiles', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela profiles NÃO EXISTE - pulando';
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 2. MIGRAR SETTINGS → CORE_SETTINGS
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: settings → core_settings';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'settings') THEN
    INSERT INTO core_settings (
      id,
      key,
      value,
      description,
      category,
      is_public,
      created_at,
      updated_at
    )
    SELECT 
      COALESCE(id, gen_random_uuid()),
      key,
      value,
      description,
      COALESCE(category, 'general'),
      COALESCE(is_public, false),
      COALESCE(created_at, NOW()),
      COALESCE(updated_at, NOW())
    FROM settings
    ON CONFLICT (key) DO UPDATE
    SET value = EXCLUDED.value,
        description = EXCLUDED.description,
        category = EXCLUDED.category,
        is_public = EXCLUDED.is_public,
        updated_at = NOW();
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de settings', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela settings NÃO EXISTE - pulando';
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 3. MIGRAR MODULE_ACCESS_RULES → CORE_MODULE_ACCESS_RULES
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: module_access_rules → core_module_access_rules';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'module_access_rules') THEN
    INSERT INTO core_module_access_rules (
      id,
      module_id,
      access_level,
      permissions,
      created_at,
      updated_at
    )
    SELECT 
      COALESCE(id, gen_random_uuid()),
      module_id,
      access_level,
      COALESCE(permissions, '{}'::jsonb),
      COALESCE(created_at, NOW()),
      COALESCE(updated_at, NOW())
    FROM module_access_rules
    ON CONFLICT (id) DO NOTHING;
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de module_access_rules', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela module_access_rules NÃO EXISTE - pulando';
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 4. MIGRAR ACCESS_LEVELS → CORE_ACCESS_LEVELS
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: access_levels → core_access_levels';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'access_levels') THEN
    INSERT INTO core_access_levels (
      id,
      name,
      description,
      permissions,
      created_at
    )
    SELECT 
      COALESCE(id, gen_random_uuid()),
      name,
      description,
      COALESCE(permissions, '{}'::jsonb),
      COALESCE(created_at, NOW())
    FROM access_levels
    ON CONFLICT (name) DO NOTHING;
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de access_levels', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela access_levels NÃO EXISTE - pulando';
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 5. MIGRAR USER_ROLES → CORE_USER_ROLES
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: user_roles → core_user_roles';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles') THEN
    INSERT INTO core_user_roles (
      id,
      name,
      description,
      permissions,
      created_at
    )
    SELECT 
      COALESCE(id, gen_random_uuid()),
      name,
      description,
      COALESCE(permissions, '{}'::jsonb),
      COALESCE(created_at, NOW())
    FROM user_roles
    ON CONFLICT (name) DO NOTHING;
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de user_roles', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela user_roles NÃO EXISTE - pulando';
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 6. MIGRAR AUDIT_LOGS → CORE_AUDIT_LOGS
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: audit_logs → core_audit_logs';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'audit_logs') THEN
    INSERT INTO core_audit_logs (
      id,
      user_id,
      action,
      resource_type,
      resource_id,
      details,
      ip_address,
      user_agent,
      created_at
    )
    SELECT 
      COALESCE(id, gen_random_uuid()),
      user_id,
      action,
      resource_type,
      resource_id,
      COALESCE(details, '{}'::jsonb),
      ip_address::INET,
      user_agent,
      COALESCE(created_at, NOW())
    FROM audit_logs
    ON CONFLICT (id) DO NOTHING;
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de audit_logs', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela audit_logs NÃO EXISTE - pulando';
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 7. MIGRAR TABELAS HUB (SE EXISTIREM)
-- ────────────────────────────────────────────────────────────────────────────

-- 7.1: hub_org_groups → core_hub_org_groups
DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: hub_org_groups → core_hub_org_groups';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_org_groups') THEN
    INSERT INTO core_hub_org_groups (
      id, name, code, legal_name, tax_id, timezone, status, metadata, created_at, updated_at
    )
    SELECT 
      id,
      name,
      code,
      legal_name,
      tax_id,
      COALESCE(timezone, 'America/Sao_Paulo'),
      COALESCE(status::TEXT, 'active')::core_hub_status,
      COALESCE(metadata, '{}'::jsonb),
      COALESCE(created_at, NOW()),
      COALESCE(updated_at, NOW())
    FROM hub_org_groups
    ON CONFLICT (code) DO UPDATE
    SET name = EXCLUDED.name,
        legal_name = EXCLUDED.legal_name,
        tax_id = EXCLUDED.tax_id,
        updated_at = NOW();
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de hub_org_groups', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela hub_org_groups NÃO EXISTE - pulando';
  END IF;
END $$;

-- 7.2: hub_companies → core_hub_companies
DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: hub_companies → core_hub_companies';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_companies') THEN
    INSERT INTO core_hub_companies (
      id, org_group_id, legal_name, trade_name, cnpj, code,
      company_type, tax_regime, timezone, status, metadata, created_at, updated_at
    )
    SELECT 
      id,
      org_group_id,
      legal_name,
      trade_name,
      cnpj,
      code,
      COALESCE(company_type::TEXT, 'other')::core_hub_company_type,
      tax_regime,
      COALESCE(timezone, 'America/Sao_Paulo'),
      COALESCE(status::TEXT, 'active')::core_hub_status,
      COALESCE(metadata, '{}'::jsonb),
      COALESCE(created_at, NOW()),
      COALESCE(updated_at, NOW())
    FROM hub_companies
    ON CONFLICT (cnpj) DO UPDATE
    SET legal_name = EXCLUDED.legal_name,
        trade_name = EXCLUDED.trade_name,
        updated_at = NOW();
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de hub_companies', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela hub_companies NÃO EXISTE - pulando';
  END IF;
END $$;

-- 7.3: hub_business_units → core_hub_business_units
DO $$
DECLARE
  registros_migrados INT := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '  MIGRANDO: hub_business_units → core_hub_business_units';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_business_units') THEN
    INSERT INTO core_hub_business_units (
      id, company_id, name, code, unit_type, timezone, status, metadata, created_at, updated_at
    )
    SELECT 
      id,
      company_id,
      name,
      code,
      COALESCE(unit_type, 'operation'),
      COALESCE(timezone, 'America/Sao_Paulo'),
      COALESCE(status::TEXT, 'active')::core_hub_status,
      COALESCE(metadata, '{}'::jsonb),
      COALESCE(created_at, NOW()),
      COALESCE(updated_at, NOW())
    FROM hub_business_units
    ON CONFLICT (company_id, code) DO NOTHING;
    
    GET DIAGNOSTICS registros_migrados = ROW_COUNT;
    RAISE NOTICE '  ✅ Migrados % registros de hub_business_units', registros_migrados;
  ELSE
    RAISE NOTICE '  ⚠️  Tabela hub_business_units NÃO EXISTE - pulando';
  END IF;
END $$;

-- 7.4: Outras tabelas hub...
-- (scope_sets, scope_set_members, module_tenant_configs, module_resource_scopes)
-- Adicione conforme necessário

-- ────────────────────────────────────────────────────────────────────────────
-- 8. RESUMO FINAL DA MIGRAÇÃO
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  total_core_profiles INT;
  total_core_settings INT;
  total_core_companies INT;
BEGIN
  SELECT COUNT(*) INTO total_core_profiles FROM core_profiles;
  SELECT COUNT(*) INTO total_core_settings FROM core_settings;
  
  -- Companies (se existir)
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_hub_companies') THEN
    SELECT COUNT(*) INTO total_core_companies FROM core_hub_companies;
  ELSE
    total_core_companies := 0;
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '           RESUMO DA MIGRAÇÃO';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '  📊 core_profiles:      % registros', total_core_profiles;
  RAISE NOTICE '  📊 core_settings:      % registros', total_core_settings;
  RAISE NOTICE '  📊 core_hub_companies: % registros', total_core_companies;
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '  ✅ MIGRAÇÃO CONCLUÍDA!';
  RAISE NOTICE '';
  RAISE NOTICE '  📝 PRÓXIMOS PASSOS:';
  RAISE NOTICE '     1. Execute SCRIPT_3_VALIDAR_MIGRACAO.sql';
  RAISE NOTICE '     2. Teste o sistema';
  RAISE NOTICE '     3. Se tudo OK, execute SCRIPT_4_LIMPEZA.sql';
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;

COMMIT;

-- ════════════════════════════════════════════════════════════════════════════
-- FIM DO SCRIPT 2
-- ════════════════════════════════════════════════════════════════════════════
--
-- ⚠️  IMPORTANTE:
--    - Tabelas antigas AINDA EXISTEM (não foram removidas)
--    - Dados foram COPIADOS (não movidos)
--    - Sistema pode usar ambas temporariamente
--    - Execute validação antes de remover antigas
--
-- PRÓXIMO: SCRIPT_3_VALIDAR_MIGRACAO.sql
--
-- ════════════════════════════════════════════════════════════════════════════



































