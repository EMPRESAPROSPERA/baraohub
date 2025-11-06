-- ════════════════════════════════════════════════════════════════════════════
-- SCRIPT 3: VALIDAÇÃO DA MIGRAÇÃO
-- ════════════════════════════════════════════════════════════════════════════
--
-- Objetivo: Validar que todos os dados foram migrados corretamente
-- Execute APÓS rodar SCRIPT_2_MIGRAR_DADOS_COMPLETO.sql
--
-- ════════════════════════════════════════════════════════════════════════════

-- ────────────────────────────────────────────────────────────────────────────
-- 1. COMPARAR CONTAGENS
-- ────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '        VALIDAÇÃO: COMPARAR CONTAGENS';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

SELECT 
  'profiles' as tabela_antiga,
  (SELECT COUNT(*) FROM profiles WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles')) as registros_antigos,
  'core_profiles' as tabela_nova,
  (SELECT COUNT(*) FROM core_profiles) as registros_novos,
  CASE 
    WHEN NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN 'Tabela antiga não existe'
    WHEN (SELECT COUNT(*) FROM profiles) = (SELECT COUNT(*) FROM core_profiles) THEN '✅ OK'
    ELSE '❌ DIFERENÇA!'
  END as status
UNION ALL
SELECT 
  'settings',
  (SELECT COUNT(*) FROM settings WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'settings')),
  'core_settings',
  (SELECT COUNT(*) FROM core_settings),
  CASE 
    WHEN NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'settings') THEN 'Tabela antiga não existe'
    WHEN (SELECT COUNT(*) FROM settings) <= (SELECT COUNT(*) FROM core_settings) THEN '✅ OK'
    ELSE '❌ DIFERENÇA!'
  END
UNION ALL
SELECT 
  'hub_companies',
  (SELECT COUNT(*) FROM hub_companies WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_companies')),
  'core_hub_companies',
  (SELECT COUNT(*) FROM core_hub_companies WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_hub_companies')),
  CASE 
    WHEN NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_companies') THEN 'Tabela antiga não existe'
    WHEN NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_hub_companies') THEN 'Tabela nova não existe'
    WHEN (SELECT COUNT(*) FROM hub_companies) = (SELECT COUNT(*) FROM core_hub_companies) THEN '✅ OK'
    ELSE '❌ DIFERENÇA!'
  END;

-- ────────────────────────────────────────────────────────────────────────────
-- 2. VALIDAR DADOS ESPECÍFICOS
-- ────────────────────────────────────────────────────────────────────────────

-- Verificar que o Super Admin Gabriel Cazula existe
SELECT 
  '👤 Super Admin Gabriel Cazula' as verificacao,
  CASE 
    WHEN EXISTS (SELECT 1 FROM core_profiles WHERE email = 'gabriel@cazula.com.br' AND role = 'superadmin') 
    THEN '✅ OK - Super Admin criado'
    ELSE '❌ FALTANDO - Super Admin não encontrado'
  END as status;

-- Verificar que admin_grupo existe em core_profiles.role
SELECT 
  '🔐 Roles dos Usuários' as verificacao,
  role::TEXT,
  COUNT(*) as total
FROM core_profiles
GROUP BY role
ORDER BY role;

-- ────────────────────────────────────────────────────────────────────────────
-- 3. VALIDAR FOREIGN KEYS
-- ────────────────────────────────────────────────────────────────────────────

-- Verificar se todos os user_id em core_profiles existem em auth.users
SELECT 
  '🔗 core_profiles → auth.users' as verificacao,
  CASE 
    WHEN NOT EXISTS (
      SELECT 1 FROM core_profiles p
      WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p.user_id)
    ) THEN '✅ OK - Todos os user_id existem em auth.users'
    ELSE '❌ PROBLEMA - Há user_id órfãos'
  END as status;

-- Contar quantos user_id órfãos (se houver)
SELECT 
  COUNT(*) as user_id_orfaos
FROM core_profiles p
WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p.user_id);

-- ────────────────────────────────────────────────────────────────────────────
-- 4. VALIDAR EMPRESAS E RELAÇÕES HUB
-- ────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_hub_companies') THEN
    -- Verificar que todas as empresas têm org_group válido
    PERFORM 1
    FROM core_hub_companies c
    WHERE NOT EXISTS (SELECT 1 FROM core_hub_org_groups g WHERE g.id = c.org_group_id);
    
    IF FOUND THEN
      RAISE NOTICE '  ❌ PROBLEMA: Há empresas com org_group_id inválido!';
    ELSE
      RAISE NOTICE '  ✅ OK: Todas as empresas têm org_group válido';
    END IF;
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 5. LISTAR PRIMEIROS 10 REGISTROS MIGRADOS
-- ────────────────────────────────────────────────────────────────────────────

SELECT 
  '📋 Primeiros 10 Perfis Migrados' as info;

SELECT 
  first_name,
  last_name,
  email,
  role::TEXT,
  status,
  is_active,
  created_at
FROM core_profiles
ORDER BY created_at DESC
LIMIT 10;

-- ────────────────────────────────────────────────────────────────────────────
-- 6. VERIFICAR CONFIGURAÇÕES IMPORTANTES
-- ────────────────────────────────────────────────────────────────────────────

SELECT 
  '⚙️  Configurações do Sistema' as info;

SELECT 
  key,
  value,
  category,
  is_public
FROM core_settings
WHERE key IN ('app_name', 'app_version', 'maintenance_mode', 'max_file_size')
ORDER BY key;

-- ────────────────────────────────────────────────────────────────────────────
-- 7. RESUMO FINAL COM DIAGNÓSTICO
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  total_profiles INT;
  total_core_profiles INT;
  total_settings INT;
  total_core_settings INT;
  tem_problemas BOOLEAN := false;
BEGIN
  -- Contar registros
  SELECT COUNT(*) INTO total_profiles 
  FROM profiles 
  WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles');
  
  SELECT COUNT(*) INTO total_core_profiles FROM core_profiles;
  
  SELECT COUNT(*) INTO total_settings 
  FROM settings 
  WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'settings');
  
  SELECT COUNT(*) INTO total_core_settings FROM core_settings;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '           RESUMO DA VALIDAÇÃO';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  -- Profiles
  IF total_profiles > 0 AND total_profiles != total_core_profiles THEN
    RAISE NOTICE '  ❌ profiles: % antigas vs % novas - DIFERENÇA!', total_profiles, total_core_profiles;
    tem_problemas := true;
  ELSE
    RAISE NOTICE '  ✅ profiles: % registros migrados', total_core_profiles;
  END IF;
  
  -- Settings
  IF total_settings > 0 AND total_settings > total_core_settings THEN
    RAISE NOTICE '  ❌ settings: % antigas vs % novas - DIFERENÇA!', total_settings, total_core_settings;
    tem_problemas := true;
  ELSE
    RAISE NOTICE '  ✅ settings: % registros migrados', total_core_settings;
  END IF;
  
  RAISE NOTICE '';
  
  IF tem_problemas THEN
    RAISE NOTICE '  ⚠️  ATENÇÃO: Há diferenças nos dados!';
    RAISE NOTICE '     → Revise os logs acima';
    RAISE NOTICE '     → Execute SCRIPT_2 novamente se necessário';
  ELSE
    RAISE NOTICE '  ✅ MIGRAÇÃO VALIDADA COM SUCESSO!';
    RAISE NOTICE '';
    RAISE NOTICE '  📝 PRÓXIMOS PASSOS:';
    RAISE NOTICE '     1. Teste o sistema completamente';
    RAISE NOTICE '     2. Faça login e valide funcionalidades';
    RAISE NOTICE '     3. Aguarde 1-2 semanas testando';
    RAISE NOTICE '     4. Execute SCRIPT_4_LIMPEZA.sql para remover antigas';
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- FIM DO SCRIPT 3
-- ════════════════════════════════════════════════════════════════════════════

-- SCRIPT 3: VALIDAÇÃO DA MIGRAÇÃO
-- ════════════════════════════════════════════════════════════════════════════
--
-- Objetivo: Validar que todos os dados foram migrados corretamente
-- Execute APÓS rodar SCRIPT_2_MIGRAR_DADOS_COMPLETO.sql
--
-- ════════════════════════════════════════════════════════════════════════════

-- ────────────────────────────────────────────────────────────────────────────
-- 1. COMPARAR CONTAGENS
-- ────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '        VALIDAÇÃO: COMPARAR CONTAGENS';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
END $$;

SELECT 
  'profiles' as tabela_antiga,
  (SELECT COUNT(*) FROM profiles WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles')) as registros_antigos,
  'core_profiles' as tabela_nova,
  (SELECT COUNT(*) FROM core_profiles) as registros_novos,
  CASE 
    WHEN NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN 'Tabela antiga não existe'
    WHEN (SELECT COUNT(*) FROM profiles) = (SELECT COUNT(*) FROM core_profiles) THEN '✅ OK'
    ELSE '❌ DIFERENÇA!'
  END as status
UNION ALL
SELECT 
  'settings',
  (SELECT COUNT(*) FROM settings WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'settings')),
  'core_settings',
  (SELECT COUNT(*) FROM core_settings),
  CASE 
    WHEN NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'settings') THEN 'Tabela antiga não existe'
    WHEN (SELECT COUNT(*) FROM settings) <= (SELECT COUNT(*) FROM core_settings) THEN '✅ OK'
    ELSE '❌ DIFERENÇA!'
  END
UNION ALL
SELECT 
  'hub_companies',
  (SELECT COUNT(*) FROM hub_companies WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_companies')),
  'core_hub_companies',
  (SELECT COUNT(*) FROM core_hub_companies WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_hub_companies')),
  CASE 
    WHEN NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hub_companies') THEN 'Tabela antiga não existe'
    WHEN NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_hub_companies') THEN 'Tabela nova não existe'
    WHEN (SELECT COUNT(*) FROM hub_companies) = (SELECT COUNT(*) FROM core_hub_companies) THEN '✅ OK'
    ELSE '❌ DIFERENÇA!'
  END;

-- ────────────────────────────────────────────────────────────────────────────
-- 2. VALIDAR DADOS ESPECÍFICOS
-- ────────────────────────────────────────────────────────────────────────────

-- Verificar que o Super Admin Gabriel Cazula existe
SELECT 
  '👤 Super Admin Gabriel Cazula' as verificacao,
  CASE 
    WHEN EXISTS (SELECT 1 FROM core_profiles WHERE email = 'gabriel@cazula.com.br' AND role = 'superadmin') 
    THEN '✅ OK - Super Admin criado'
    ELSE '❌ FALTANDO - Super Admin não encontrado'
  END as status;

-- Verificar que admin_grupo existe em core_profiles.role
SELECT 
  '🔐 Roles dos Usuários' as verificacao,
  role::TEXT,
  COUNT(*) as total
FROM core_profiles
GROUP BY role
ORDER BY role;

-- ────────────────────────────────────────────────────────────────────────────
-- 3. VALIDAR FOREIGN KEYS
-- ────────────────────────────────────────────────────────────────────────────

-- Verificar se todos os user_id em core_profiles existem em auth.users
SELECT 
  '🔗 core_profiles → auth.users' as verificacao,
  CASE 
    WHEN NOT EXISTS (
      SELECT 1 FROM core_profiles p
      WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p.user_id)
    ) THEN '✅ OK - Todos os user_id existem em auth.users'
    ELSE '❌ PROBLEMA - Há user_id órfãos'
  END as status;

-- Contar quantos user_id órfãos (se houver)
SELECT 
  COUNT(*) as user_id_orfaos
FROM core_profiles p
WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = p.user_id);

-- ────────────────────────────────────────────────────────────────────────────
-- 4. VALIDAR EMPRESAS E RELAÇÕES HUB
-- ────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'core_hub_companies') THEN
    -- Verificar que todas as empresas têm org_group válido
    PERFORM 1
    FROM core_hub_companies c
    WHERE NOT EXISTS (SELECT 1 FROM core_hub_org_groups g WHERE g.id = c.org_group_id);
    
    IF FOUND THEN
      RAISE NOTICE '  ❌ PROBLEMA: Há empresas com org_group_id inválido!';
    ELSE
      RAISE NOTICE '  ✅ OK: Todas as empresas têm org_group válido';
    END IF;
  END IF;
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 5. LISTAR PRIMEIROS 10 REGISTROS MIGRADOS
-- ────────────────────────────────────────────────────────────────────────────

SELECT 
  '📋 Primeiros 10 Perfis Migrados' as info;

SELECT 
  first_name,
  last_name,
  email,
  role::TEXT,
  status,
  is_active,
  created_at
FROM core_profiles
ORDER BY created_at DESC
LIMIT 10;

-- ────────────────────────────────────────────────────────────────────────────
-- 6. VERIFICAR CONFIGURAÇÕES IMPORTANTES
-- ────────────────────────────────────────────────────────────────────────────

SELECT 
  '⚙️  Configurações do Sistema' as info;

SELECT 
  key,
  value,
  category,
  is_public
FROM core_settings
WHERE key IN ('app_name', 'app_version', 'maintenance_mode', 'max_file_size')
ORDER BY key;

-- ────────────────────────────────────────────────────────────────────────────
-- 7. RESUMO FINAL COM DIAGNÓSTICO
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  total_profiles INT;
  total_core_profiles INT;
  total_settings INT;
  total_core_settings INT;
  tem_problemas BOOLEAN := false;
BEGIN
  -- Contar registros
  SELECT COUNT(*) INTO total_profiles 
  FROM profiles 
  WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles');
  
  SELECT COUNT(*) INTO total_core_profiles FROM core_profiles;
  
  SELECT COUNT(*) INTO total_settings 
  FROM settings 
  WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'settings');
  
  SELECT COUNT(*) INTO total_core_settings FROM core_settings;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '           RESUMO DA VALIDAÇÃO';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
  
  -- Profiles
  IF total_profiles > 0 AND total_profiles != total_core_profiles THEN
    RAISE NOTICE '  ❌ profiles: % antigas vs % novas - DIFERENÇA!', total_profiles, total_core_profiles;
    tem_problemas := true;
  ELSE
    RAISE NOTICE '  ✅ profiles: % registros migrados', total_core_profiles;
  END IF;
  
  -- Settings
  IF total_settings > 0 AND total_settings > total_core_settings THEN
    RAISE NOTICE '  ❌ settings: % antigas vs % novas - DIFERENÇA!', total_settings, total_core_settings;
    tem_problemas := true;
  ELSE
    RAISE NOTICE '  ✅ settings: % registros migrados', total_core_settings;
  END IF;
  
  RAISE NOTICE '';
  
  IF tem_problemas THEN
    RAISE NOTICE '  ⚠️  ATENÇÃO: Há diferenças nos dados!';
    RAISE NOTICE '     → Revise os logs acima';
    RAISE NOTICE '     → Execute SCRIPT_2 novamente se necessário';
  ELSE
    RAISE NOTICE '  ✅ MIGRAÇÃO VALIDADA COM SUCESSO!';
    RAISE NOTICE '';
    RAISE NOTICE '  📝 PRÓXIMOS PASSOS:';
    RAISE NOTICE '     1. Teste o sistema completamente';
    RAISE NOTICE '     2. Faça login e valide funcionalidades';
    RAISE NOTICE '     3. Aguarde 1-2 semanas testando';
    RAISE NOTICE '     4. Execute SCRIPT_4_LIMPEZA.sql para remover antigas';
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- FIM DO SCRIPT 3
-- ════════════════════════════════════════════════════════════════════════════



































