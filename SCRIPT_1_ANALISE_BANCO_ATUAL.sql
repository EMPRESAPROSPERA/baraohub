-- ════════════════════════════════════════════════════════════════════════════
-- SCRIPT 1: ANÁLISE DO BANCO ATUAL
-- ════════════════════════════════════════════════════════════════════════════
-- 
-- Objetivo: Analisar a estrutura atual do banco de dados antes da migração
-- Execute este script no Supabase SQL Editor
-- Copie e salve os resultados para referência
--
-- ════════════════════════════════════════════════════════════════════════════

-- ────────────────────────────────────────────────────────────────────────────
-- 1. LISTAR TODAS AS TABELAS PÚBLICAS
-- ────────────────────────────────────────────────────────────────────────────

SELECT 
  table_name,
  (SELECT COUNT(*) 
   FROM information_schema.columns 
   WHERE table_name = t.table_name 
   AND table_schema = 'public') as total_colunas,
  (SELECT reltuples::BIGINT 
   FROM pg_class 
   WHERE relname = t.table_name 
   AND relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
  ) as aprox_registros
FROM information_schema.tables t
WHERE table_schema = 'public'
AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- RESULTADO ESPERADO: Lista de todas as tabelas com suas contagens
-- ANOTE: Quais tabelas existem e quantos registros têm

-- ────────────────────────────────────────────────────────────────────────────
-- 2. ESTRUTURA DA TABELA PROFILES (SE EXISTIR)
-- ────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN
    RAISE NOTICE '✅ Tabela profiles EXISTE - analisando estrutura...';
  ELSE
    RAISE NOTICE '❌ Tabela profiles NÃO EXISTE';
  END IF;
END $$;

SELECT 
  column_name,
  data_type,
  udt_name,
  character_maximum_length,
  column_default,
  is_nullable,
  ordinal_position
FROM information_schema.columns
WHERE table_name = 'profiles'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- ANOTE: Nomes exatos das colunas (precisamos para mapear!)

-- ────────────────────────────────────────────────────────────────────────────
-- 3. CONTAR REGISTROS EM CADA TABELA
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  tabela RECORD;
  total_registros BIGINT;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '    CONTAGEM DE REGISTROS ATUAIS';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '';
  
  FOR tabela IN 
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_type = 'BASE TABLE'
    AND table_name NOT LIKE 'core_%' -- Apenas tabelas antigas
    ORDER BY table_name
  LOOP
    EXECUTE format('SELECT COUNT(*) FROM %I', tabela.table_name) INTO total_registros;
    RAISE NOTICE '  📊 % : % registros', RPAD(tabela.table_name, 30), total_registros;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════';
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 4. VERIFICAR FOREIGN KEYS EXISTENTES
-- ────────────────────────────────────────────────────────────────────────────

SELECT
  tc.table_name AS tabela_origem,
  kcu.column_name AS coluna,
  ccu.table_name AS tabela_referenciada,
  ccu.column_name AS coluna_referenciada,
  rc.delete_rule AS regra_delete
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
JOIN information_schema.referential_constraints rc
  ON rc.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_schema = 'public'
AND tc.table_name NOT LIKE 'core_%' -- Apenas antigas
ORDER BY tc.table_name, kcu.column_name;

-- ANOTE: Relacionamentos importantes que precisamos preservar

-- ────────────────────────────────────────────────────────────────────────────
-- 5. VERIFICAR USUÁRIOS NO AUTH.USERS
-- ────────────────────────────────────────────────────────────────────────────

SELECT 
  id,
  email,
  email_confirmed_at IS NOT NULL as email_confirmado,
  created_at,
  last_sign_in_at,
  (SELECT role::TEXT FROM profiles WHERE user_id = auth.users.id) as role_atual
FROM auth.users
ORDER BY created_at DESC
LIMIT 10;

-- ANOTE: Quantos usuários você tem e se todos têm email confirmado

-- ────────────────────────────────────────────────────────────────────────────
-- 6. VERIFICAR SE JÁ EXISTEM TABELAS CORE_
-- ────────────────────────────────────────────────────────────────────────────

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name LIKE 'core_%'
ORDER BY table_name;

-- RESULTADO ESPERADO:
-- - Se retornar 0 linhas: Pode instalar normalmente
-- - Se retornar tabelas: Já tem core_ instalado parcialmente

-- ────────────────────────────────────────────────────────────────────────────
-- 7. RESUMO FINAL
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  total_tabelas_antigas INT;
  total_tabelas_core INT;
  total_usuarios INT;
BEGIN
  SELECT COUNT(*) INTO total_tabelas_antigas
  FROM information_schema.tables
  WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
  AND table_name NOT LIKE 'core_%';
  
  SELECT COUNT(*) INTO total_tabelas_core
  FROM information_schema.tables
  WHERE table_schema = 'public'
  AND table_name LIKE 'core_%';
  
  SELECT COUNT(*) INTO total_usuarios
  FROM auth.users;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '              RESUMO DA ANÁLISE';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '  📊 Tabelas Antigas (sem core_): %', total_tabelas_antigas;
  RAISE NOTICE '  📦 Tabelas Core (com core_):   %', total_tabelas_core;
  RAISE NOTICE '  👥 Usuários em auth.users:     %', total_usuarios;
  RAISE NOTICE '';
  
  IF total_tabelas_core = 0 THEN
    RAISE NOTICE '  ✅ PRONTO PARA INSTALAÇÃO';
    RAISE NOTICE '     → Acesse /core/installation';
    RAISE NOTICE '     → Instale Sistema Base';
    RAISE NOTICE '     → Execute SCRIPT_2_MIGRAR_DADOS.sql';
  ELSIF total_tabelas_core > 0 AND total_tabelas_core < 13 THEN
    RAISE NOTICE '  ⚠️  INSTALAÇÃO PARCIAL';
    RAISE NOTICE '     → Complete a instalação primeiro';
  ELSE
    RAISE NOTICE '  ✅ CORE DATABASE JÁ INSTALADO';
    RAISE NOTICE '     → Pode executar migração de dados';
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- FIM DO SCRIPT 1
-- ════════════════════════════════════════════════════════════════════════════
-- 
-- PRÓXIMO PASSO:
-- 1. Copie e salve todos os resultados acima
-- 2. Instale o Core Database via /core/installation
-- 3. Execute SCRIPT_2_MIGRAR_DADOS.sql
--
-- ════════════════════════════════════════════════════════════════════════════

-- SCRIPT 1: ANÁLISE DO BANCO ATUAL
-- ════════════════════════════════════════════════════════════════════════════
-- 
-- Objetivo: Analisar a estrutura atual do banco de dados antes da migração
-- Execute este script no Supabase SQL Editor
-- Copie e salve os resultados para referência
--
-- ════════════════════════════════════════════════════════════════════════════

-- ────────────────────────────────────────────────────────────────────────────
-- 1. LISTAR TODAS AS TABELAS PÚBLICAS
-- ────────────────────────────────────────────────────────────────────────────

SELECT 
  table_name,
  (SELECT COUNT(*) 
   FROM information_schema.columns 
   WHERE table_name = t.table_name 
   AND table_schema = 'public') as total_colunas,
  (SELECT reltuples::BIGINT 
   FROM pg_class 
   WHERE relname = t.table_name 
   AND relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
  ) as aprox_registros
FROM information_schema.tables t
WHERE table_schema = 'public'
AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- RESULTADO ESPERADO: Lista de todas as tabelas com suas contagens
-- ANOTE: Quais tabelas existem e quantos registros têm

-- ────────────────────────────────────────────────────────────────────────────
-- 2. ESTRUTURA DA TABELA PROFILES (SE EXISTIR)
-- ────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN
    RAISE NOTICE '✅ Tabela profiles EXISTE - analisando estrutura...';
  ELSE
    RAISE NOTICE '❌ Tabela profiles NÃO EXISTE';
  END IF;
END $$;

SELECT 
  column_name,
  data_type,
  udt_name,
  character_maximum_length,
  column_default,
  is_nullable,
  ordinal_position
FROM information_schema.columns
WHERE table_name = 'profiles'
AND table_schema = 'public'
ORDER BY ordinal_position;

-- ANOTE: Nomes exatos das colunas (precisamos para mapear!)

-- ────────────────────────────────────────────────────────────────────────────
-- 3. CONTAR REGISTROS EM CADA TABELA
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  tabela RECORD;
  total_registros BIGINT;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '    CONTAGEM DE REGISTROS ATUAIS';
  RAISE NOTICE '═══════════════════════════════════════';
  RAISE NOTICE '';
  
  FOR tabela IN 
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_type = 'BASE TABLE'
    AND table_name NOT LIKE 'core_%' -- Apenas tabelas antigas
    ORDER BY table_name
  LOOP
    EXECUTE format('SELECT COUNT(*) FROM %I', tabela.table_name) INTO total_registros;
    RAISE NOTICE '  📊 % : % registros', RPAD(tabela.table_name, 30), total_registros;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════';
END $$;

-- ────────────────────────────────────────────────────────────────────────────
-- 4. VERIFICAR FOREIGN KEYS EXISTENTES
-- ────────────────────────────────────────────────────────────────────────────

SELECT
  tc.table_name AS tabela_origem,
  kcu.column_name AS coluna,
  ccu.table_name AS tabela_referenciada,
  ccu.column_name AS coluna_referenciada,
  rc.delete_rule AS regra_delete
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
JOIN information_schema.referential_constraints rc
  ON rc.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_schema = 'public'
AND tc.table_name NOT LIKE 'core_%' -- Apenas antigas
ORDER BY tc.table_name, kcu.column_name;

-- ANOTE: Relacionamentos importantes que precisamos preservar

-- ────────────────────────────────────────────────────────────────────────────
-- 5. VERIFICAR USUÁRIOS NO AUTH.USERS
-- ────────────────────────────────────────────────────────────────────────────

SELECT 
  id,
  email,
  email_confirmed_at IS NOT NULL as email_confirmado,
  created_at,
  last_sign_in_at,
  (SELECT role::TEXT FROM profiles WHERE user_id = auth.users.id) as role_atual
FROM auth.users
ORDER BY created_at DESC
LIMIT 10;

-- ANOTE: Quantos usuários você tem e se todos têm email confirmado

-- ────────────────────────────────────────────────────────────────────────────
-- 6. VERIFICAR SE JÁ EXISTEM TABELAS CORE_
-- ────────────────────────────────────────────────────────────────────────────

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name LIKE 'core_%'
ORDER BY table_name;

-- RESULTADO ESPERADO:
-- - Se retornar 0 linhas: Pode instalar normalmente
-- - Se retornar tabelas: Já tem core_ instalado parcialmente

-- ────────────────────────────────────────────────────────────────────────────
-- 7. RESUMO FINAL
-- ────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  total_tabelas_antigas INT;
  total_tabelas_core INT;
  total_usuarios INT;
BEGIN
  SELECT COUNT(*) INTO total_tabelas_antigas
  FROM information_schema.tables
  WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
  AND table_name NOT LIKE 'core_%';
  
  SELECT COUNT(*) INTO total_tabelas_core
  FROM information_schema.tables
  WHERE table_schema = 'public'
  AND table_name LIKE 'core_%';
  
  SELECT COUNT(*) INTO total_usuarios
  FROM auth.users;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '              RESUMO DA ANÁLISE';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '  📊 Tabelas Antigas (sem core_): %', total_tabelas_antigas;
  RAISE NOTICE '  📦 Tabelas Core (com core_):   %', total_tabelas_core;
  RAISE NOTICE '  👥 Usuários em auth.users:     %', total_usuarios;
  RAISE NOTICE '';
  
  IF total_tabelas_core = 0 THEN
    RAISE NOTICE '  ✅ PRONTO PARA INSTALAÇÃO';
    RAISE NOTICE '     → Acesse /core/installation';
    RAISE NOTICE '     → Instale Sistema Base';
    RAISE NOTICE '     → Execute SCRIPT_2_MIGRAR_DADOS.sql';
  ELSIF total_tabelas_core > 0 AND total_tabelas_core < 13 THEN
    RAISE NOTICE '  ⚠️  INSTALAÇÃO PARCIAL';
    RAISE NOTICE '     → Complete a instalação primeiro';
  ELSE
    RAISE NOTICE '  ✅ CORE DATABASE JÁ INSTALADO';
    RAISE NOTICE '     → Pode executar migração de dados';
  END IF;
  
  RAISE NOTICE '';
  RAISE NOTICE '═══════════════════════════════════════════════════════';
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- FIM DO SCRIPT 1
-- ════════════════════════════════════════════════════════════════════════════
-- 
-- PRÓXIMO PASSO:
-- 1. Copie e salve todos os resultados acima
-- 2. Instale o Core Database via /core/installation
-- 3. Execute SCRIPT_2_MIGRAR_DADOS.sql
--
-- ════════════════════════════════════════════════════════════════════════════



































