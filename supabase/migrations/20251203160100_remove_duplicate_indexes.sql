-- Migração: Remover índices duplicados
-- Performance: Índices duplicados causam overhead em writes sem benefício em reads

-- IMPORTANTE: Esta migration identifica e remove índices duplicados
-- Mantém apenas 1 índice por coluna/combinação

-- Estratégia: Dropar índices duplicados mais recentes, manter os originais

-- PARTE 1: Identificar e documentar duplicatas
-- Esta query foi usada para identificar duplicatas:
/*
SELECT 
  schemaname, tablename, 
  string_agg(indexname, ', ' ORDER BY indexname) as duplicate_indexes,
  indexdef,
  COUNT(*) as count
FROM pg_indexes
WHERE schemaname = 'public' 
AND tablename LIKE 'mod_%'
GROUP BY schemaname, tablename, indexdef
HAVING COUNT(*) > 1
ORDER BY tablename;
*/

-- PARTE 2: Remover duplicatas (baseado em análise manual)
-- Nota: Ajustar esta section baseado em output real da query acima

-- Exemplo de remoção (ajustar conforme necessário):
-- Se existir idx_mod_comercial_clientes_hub_company_id e idx_comercial_clientes_hub_company_id_duplicate
DO $$
DECLARE
  idx_name text;
  idx_array text[] := ARRAY[
    -- Esta lista será populada após análise específica das duplicatas
    -- Exemplos (comentados para não causar erro se não existirem):
    -- 'idx_mod_comercial_clientes_hub_company_id_duplicate',
    -- 'idx_mod_financeiro_lancamentos_caixa_hub_company_id_1'
  ];
BEGIN
  FOREACH idx_name IN ARRAY idx_array LOOP
    BEGIN
      EXECUTE format('DROP INDEX CONCURRENTLY IF EXISTS %I', idx_name);
      RAISE NOTICE 'Dropped duplicate index: %', idx_name;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE WARNING 'Could not drop index %: %', idx_name, SQLERRM;
    END;
  END LOOP;
END $$;

-- PARTE 3: Query para verificar índices remanescentes
-- Executar após a migration para confirmar que não há mais duplicatas
/*
SELECT 
  t.tablename,
  COUNT(i.indexname) as index_count,
  string_agg(i.indexname, ', ' ORDER BY i.indexname) as indexes
FROM pg_tables t
LEFT JOIN pg_indexes i ON i.tablename = t.tablename
WHERE t.schemaname = 'public'
AND t.tablename LIKE 'mod_%'
AND i.indexdef LIKE '%hub_company_id%'
GROUP BY t.tablename
HAVING COUNT(i.indexname) > 1
ORDER BY t.tablename;
*/

-- COMENTÁRIO IMPORTANTE:
-- Esta migration está preparada mas precisa de análise manual das duplicatas específicas.
-- Para execução real, descomente e ajuste o array idx_array com os nomes reais dos índices duplicados.
-- Use a query na PARTE 1 para identificar as duplicatas específicas no banco.

COMMENT ON SCHEMA public IS 
  'Migration 20251203160100: Preparada para remover índices duplicados. Requer análise manual antes de execução.';

-- Performance: Índices duplicados causam overhead em writes sem benefício em reads

-- IMPORTANTE: Esta migration identifica e remove índices duplicados
-- Mantém apenas 1 índice por coluna/combinação

-- Estratégia: Dropar índices duplicados mais recentes, manter os originais

-- PARTE 1: Identificar e documentar duplicatas
-- Esta query foi usada para identificar duplicatas:
/*
SELECT 
  schemaname, tablename, 
  string_agg(indexname, ', ' ORDER BY indexname) as duplicate_indexes,
  indexdef,
  COUNT(*) as count
FROM pg_indexes
WHERE schemaname = 'public' 
AND tablename LIKE 'mod_%'
GROUP BY schemaname, tablename, indexdef
HAVING COUNT(*) > 1
ORDER BY tablename;
*/

-- PARTE 2: Remover duplicatas (baseado em análise manual)
-- Nota: Ajustar esta section baseado em output real da query acima

-- Exemplo de remoção (ajustar conforme necessário):
-- Se existir idx_mod_comercial_clientes_hub_company_id e idx_comercial_clientes_hub_company_id_duplicate
DO $$
DECLARE
  idx_name text;
  idx_array text[] := ARRAY[
    -- Esta lista será populada após análise específica das duplicatas
    -- Exemplos (comentados para não causar erro se não existirem):
    -- 'idx_mod_comercial_clientes_hub_company_id_duplicate',
    -- 'idx_mod_financeiro_lancamentos_caixa_hub_company_id_1'
  ];
BEGIN
  FOREACH idx_name IN ARRAY idx_array LOOP
    BEGIN
      EXECUTE format('DROP INDEX CONCURRENTLY IF EXISTS %I', idx_name);
      RAISE NOTICE 'Dropped duplicate index: %', idx_name;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE WARNING 'Could not drop index %: %', idx_name, SQLERRM;
    END;
  END LOOP;
END $$;

-- PARTE 3: Query para verificar índices remanescentes
-- Executar após a migration para confirmar que não há mais duplicatas
/*
SELECT 
  t.tablename,
  COUNT(i.indexname) as index_count,
  string_agg(i.indexname, ', ' ORDER BY i.indexname) as indexes
FROM pg_tables t
LEFT JOIN pg_indexes i ON i.tablename = t.tablename
WHERE t.schemaname = 'public'
AND t.tablename LIKE 'mod_%'
AND i.indexdef LIKE '%hub_company_id%'
GROUP BY t.tablename
HAVING COUNT(i.indexname) > 1
ORDER BY t.tablename;
*/

-- COMENTÁRIO IMPORTANTE:
-- Esta migration está preparada mas precisa de análise manual das duplicatas específicas.
-- Para execução real, descomente e ajuste o array idx_array com os nomes reais dos índices duplicados.
-- Use a query na PARTE 1 para identificar as duplicatas específicas no banco.

COMMENT ON SCHEMA public IS 
  'Migration 20251203160100: Preparada para remover índices duplicados. Requer análise manual antes de execução.';

