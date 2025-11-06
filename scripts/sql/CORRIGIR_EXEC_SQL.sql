-- ============================================================================
-- CORRIGIR FUNÇÃO exec_sql (VERSÃO CORRIGIDA)
-- ============================================================================

-- Remover versão antiga
DROP FUNCTION IF EXISTS exec_sql(text);

-- Criar versão CORRIGIDA
CREATE OR REPLACE FUNCTION exec_sql(sql text)
RETURNS json 
LANGUAGE plpgsql
SECURITY DEFINER 
SET search_path = public
AS $$
DECLARE 
  result json;
  result_data json;
BEGIN
  -- Se for SELECT, executar e retornar dados
  IF sql ILIKE 'SELECT%' THEN
    BEGIN
      -- Executar SELECT e capturar resultado em JSON
      EXECUTE format('SELECT json_agg(row_to_json(t)) FROM (%s) t', sql) INTO result_data;
      
      -- Retornar com success e data
      result := json_build_object('success', true, 'data', COALESCE(result_data, '[]'::json));
      RETURN result;
      
    EXCEPTION WHEN OTHERS THEN
      result := json_build_object(
        'success', false, 
        'error', SQLERRM,
        'detail', SQLSTATE
      );
      RETURN result;
    END;
  ELSE
    -- Para DDL (CREATE, ALTER, DROP, etc)
    BEGIN
      EXECUTE sql;
      result := json_build_object('success', true, 'affected', 'DDL executado');
      RETURN result;
      
    EXCEPTION WHEN OTHERS THEN
      result := json_build_object(
        'success', false, 
        'error', SQLERRM,
        'detail', SQLSTATE
      );
      RETURN result;
    END;
  END IF;
END;
$$;

-- Grant para authenticated
GRANT EXECUTE ON FUNCTION exec_sql(text) TO authenticated;

-- Comentário
COMMENT ON FUNCTION exec_sql(text) IS 
  'Executa SQL dinâmico. Para SELECT retorna {success:true, data:[...]}, para DDL retorna {success:true}';

-- ============================================================================
-- TESTE DA FUNÇÃO CORRIGIDA
-- ============================================================================

-- Teste 1: SELECT simples
SELECT exec_sql('SELECT 1 as numero, ''teste'' as texto');
-- Esperado: {"success": true, "data": [{"numero": 1, "texto": "teste"}]}

-- Teste 2: Verificar profiles e settings
SELECT exec_sql('SELECT table_name FROM information_schema.tables WHERE table_schema = ''public'' AND table_name IN (''profiles'', ''settings'') ORDER BY table_name');
-- Esperado: {"success": true, "data": [{"table_name": "profiles"}]} ou [{"table_name": "profiles"}, {"table_name": "settings"}]

-- Teste 3: SELECT sem resultados
SELECT exec_sql('SELECT table_name FROM information_schema.tables WHERE table_name = ''tabela_inexistente''');
-- Esperado: {"success": true, "data": []}

-- ============================================================================
-- EXECUTE TUDO ACIMA E ME ENVIE OS RESULTADOS DOS 3 TESTES!
-- ============================================================================

