-- 
--  DIAGNÓSTICO: Verificar se exec_sql existe
-- 

-- 1. Verificar se a função existe
SELECT 
  n.nspname as schema_name,
  p.proname as function_name,
  pg_get_function_arguments(p.oid) as arguments,
  pg_get_function_result(p.oid) as return_type
FROM pg_proc p
LEFT JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE p.proname = 'exec_sql'
ORDER BY n.nspname;

-- 2. Verificar permissões da função
SELECT 
  n.nspname as schema,
  p.proname as function,
  array_agg(DISTINCT a.rolname) as granted_to
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
LEFT JOIN pg_proc_acl acl ON acl.prooid = p.oid
LEFT JOIN pg_authid a ON a.oid = acl.grantee
WHERE p.proname = 'exec_sql'
GROUP BY n.nspname, p.proname;

-- 3. Listar TODAS as funções que começam com 'exec'
SELECT 
  n.nspname || '.' || p.proname as full_name,
  pg_get_function_arguments(p.oid) as args
FROM pg_proc p
LEFT JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE p.proname LIKE 'exec%'
ORDER BY n.nspname, p.proname;

-- 
-- Se retornar VAZIO = função NÃO foi criada
-- Se retornar dados = função existe
-- 
