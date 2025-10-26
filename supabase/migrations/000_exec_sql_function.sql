-- ============================================================================
-- FUNÇÃO EXEC_SQL - Permite execução de SQL dinâmico
-- ============================================================================
-- 
-- Esta função é NECESSÁRIA para:
-- 1. Verificação rigorosa de tabelas via information_schema
-- 2. Correções automáticas de colunas faltantes
-- 3. Migrações automáticas (futuro)
--
-- IMPORTANTE: Execute este SQL PRIMEIRO, antes de qualquer outra migration
-- ============================================================================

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
  -- Tentar executar o SQL
  BEGIN
    EXECUTE sql;
    
    -- Se for um SELECT, tentar capturar resultado
    IF sql ILIKE 'SELECT%' THEN
      EXECUTE format('SELECT json_agg(row_to_json(t)) FROM (%s) t', sql) INTO result_data;
      result := json_build_object('success', true, 'data', result_data);
    ELSE
      result := json_build_object('success', true);
    END IF;
    
    RETURN result;
    
  EXCEPTION WHEN OTHERS THEN
    -- Em caso de erro, retornar detalhes
    result := json_build_object(
      'success', false, 
      'error', SQLERRM,
      'detail', SQLSTATE
    );
    RETURN result;
  END;
END;
$$;

-- Permitir que usuários autenticados executem a função
GRANT EXECUTE ON FUNCTION exec_sql(text) TO authenticated;

-- Comentário para documentação
COMMENT ON FUNCTION exec_sql(text) IS 
  'Executa SQL dinâmico e retorna resultado em JSON. Usado para verificações e correções automáticas.';

-- ============================================================================
-- TESTE DA FUNÇÃO
-- ============================================================================
-- 
-- Para testar, execute:
--
-- SELECT exec_sql('SELECT table_name FROM information_schema.tables WHERE table_schema = ''public'' LIMIT 5');
--
-- Deve retornar: {"success": true, "data": [...]}
-- ============================================================================

