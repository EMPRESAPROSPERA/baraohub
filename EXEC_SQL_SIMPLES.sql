-- 
-- VERSÃO ULTRA SIMPLES - exec_sql
-- 
-- Cole e execute ISTO no Supabase SQL Editor:

DROP FUNCTION IF EXISTS exec_sql(text);

CREATE FUNCTION exec_sql(sql text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result_data json;
BEGIN
  IF sql ILIKE 'SELECT%' THEN
    EXECUTE format('SELECT json_agg(row_to_json(t)) FROM (%s) t', sql) INTO result_data;
    RETURN json_build_object('success', true, 'data', COALESCE(result_data, '[]'::json));
  ELSE
    EXECUTE sql;
    RETURN json_build_object('success', true);
  END IF;
EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$$;

GRANT EXECUTE ON FUNCTION exec_sql(text) TO authenticated;
GRANT EXECUTE ON FUNCTION exec_sql(text) TO anon;

-- Testar
SELECT exec_sql('SELECT 1 as teste');
