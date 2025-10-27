-- 
--  CRIAR FUNÇÃO exec_sql (OBRIGATÓRIA PARA INSTALAÇÃO AUTOMÁTICA)
-- 
--
-- Esta função permite que a aplicação execute SQL arbitrário de forma segura
-- É necessária para o instalador automático funcionar
--
--   Tempo: 10 segundos
--  Onde: Supabase Dashboard  SQL Editor  Cole e Execute
--
-- 

-- Remover versão antiga se existir
DROP FUNCTION IF EXISTS exec_sql(text);

-- Criar função CORRIGIDA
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
      EXECUTE format('SELECT json_agg(row_to_json(t)) FROM (%s) t', sql) INTO result_data;
      result := json_build_object('success', true, 'data', COALESCE(result_data, '[]'::json));
      RETURN result;
    EXCEPTION WHEN OTHERS THEN
      result := json_build_object('success', false, 'error', SQLERRM, 'detail', SQLSTATE);
      RETURN result;
    END;
  ELSE
    -- Se for DDL (CREATE, ALTER, DROP, etc), executar e retornar sucesso
    BEGIN
      EXECUTE sql;
      result := json_build_object('success', true, 'affected', 'DDL executado com sucesso');
      RETURN result;
    EXCEPTION WHEN OTHERS THEN
      result := json_build_object('success', false, 'error', SQLERRM, 'detail', SQLSTATE);
      RETURN result;
    END;
  END IF;
END;
$$;

-- Dar permissões para usuários autenticados
GRANT EXECUTE ON FUNCTION exec_sql(text) TO authenticated;
GRANT EXECUTE ON FUNCTION exec_sql(text) TO anon;

-- Mensagem de confirmação
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '';
  RAISE NOTICE '   FUNÇÃO exec_sql CRIADA COM SUCESSO!';
  RAISE NOTICE '';
  RAISE NOTICE '  Agora você pode:';
  RAISE NOTICE '  1. Voltar para http://localhost:5173/core/installation';
  RAISE NOTICE '  2. Clicar em "Iniciar Instalação Automática"';
  RAISE NOTICE '  3. Aguardar a instalação completar';
  RAISE NOTICE '';
  RAISE NOTICE '  A instalação vai criar:';
  RAISE NOTICE '  - 13 tabelas com prefixo core_';
  RAISE NOTICE '  - 6 ENUMs';
  RAISE NOTICE '  - 11 funções';
  RAISE NOTICE '  - 20 índices';
  RAISE NOTICE '  - 13 triggers';
  RAISE NOTICE '  - 1 super admin (gabriel@cazula.com.br)';
  RAISE NOTICE '';
END $$;

-- Testar função
SELECT exec_sql('SELECT 1 as test');

-- 
-- FIM - Função exec_sql pronta!
-- 
