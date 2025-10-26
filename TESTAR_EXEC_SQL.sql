-- ============================================================================
-- TESTAR FUNÇÃO exec_sql
-- ============================================================================
-- Execute no Supabase SQL Editor e me envie o resultado
-- ============================================================================

-- 1. Verificar se função exec_sql existe
SELECT 
  proname as "Nome da Função",
  pg_get_functiondef(oid) as "Definição"
FROM pg_proc
WHERE proname = 'exec_sql';

-- 2. Testar exec_sql com query simples
SELECT exec_sql('SELECT table_name FROM information_schema.tables WHERE table_schema = ''public'' AND table_name IN (''profiles'', ''settings'') ORDER BY table_name;');

-- 3. Se a função não existe, criar ela agora:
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
  BEGIN
    EXECUTE sql;
    
    -- Se for SELECT, capturar resultado
    IF sql ILIKE 'SELECT%' THEN
      EXECUTE format('SELECT json_agg(row_to_json(t)) FROM (%s) t', sql) INTO result_data;
      result := json_build_object('success', true, 'data', result_data);
    ELSE
      result := json_build_object('success', true);
    END IF;
    
    RETURN result;
    
  EXCEPTION WHEN OTHERS THEN
    result := json_build_object(
      'success', false, 
      'error', SQLERRM,
      'detail', SQLSTATE
    );
    RETURN result;
  END;
END;
$$;

GRANT EXECUTE ON FUNCTION exec_sql(text) TO authenticated;

-- 4. Testar novamente após criar
SELECT exec_sql('SELECT table_name FROM information_schema.tables WHERE table_schema = ''public'' AND table_name IN (''profiles'', ''settings'') ORDER BY table_name;');

