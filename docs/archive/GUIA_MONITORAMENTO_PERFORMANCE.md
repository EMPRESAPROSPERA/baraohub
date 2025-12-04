# Guia de Monitoramento de Performance - Baron Uni Nexus

## 🎯 Objetivo

Este guia fornece queries SQL prontas para monitorar a saúde e performance do banco de dados.

---

## 📊 Dashboards Rápidos

### 1. Health Check Diário (Execute Todo Dia)

```sql
-- Dashboard completo de saúde do sistema
SELECT * FROM v_security_audit;
```

**O que verificar:**
- ✅ Todas as métricas devem estar "OK"
- ❌ Se algum item mostrar problema, investigar imediatamente

---

### 2. Performance de Índices

```sql
-- Ver índices mais usados (deve estar nos primeiros)
SELECT 
  tablename,
  indexname,
  index_scans,
  pg_size_pretty(index_size::bigint) as size
FROM v_performance_index_usage 
WHERE index_scans > 0
ORDER BY index_scans DESC 
LIMIT 20;

-- Índices não utilizados (candidatos a remoção)
SELECT 
  tablename,
  indexname,
  pg_size_pretty(index_size::bigint) as wasted_space
FROM v_performance_index_usage 
WHERE index_scans = 0
AND indexname NOT LIKE '%pkey%'
ORDER BY index_size DESC;
```

**Ação necessária:**
- Se índices importantes estão com 0 scans, pode haver problema nas queries
- Índices não usados > 10MB podem ser removidos para economizar espaço

---

### 3. Cache Hit Ratio

```sql
-- Tabelas com baixo cache hit (I/O alto)
SELECT 
  tablename,
  cache_hit_ratio,
  disk_reads,
  cache_hits,
  table_size
FROM v_performance_table_cache_hit 
WHERE cache_hit_ratio < 95
ORDER BY disk_reads DESC;
```

**Ideal:** > 95%  
**Ação se < 95%:**
1. Verificar se há queries fazendo full table scan
2. Considerar adicionar índices
3. Aumentar `shared_buffers` se persistir

---

### 4. Crescimento de Tabelas

```sql
-- Tabelas crescendo rapidamente
SELECT 
  tablename,
  live_tuples,
  dead_tuples,
  dead_tuple_ratio,
  last_autovacuum,
  total_size
FROM v_performance_table_growth 
WHERE dead_tuple_ratio > 10
ORDER BY dead_tuple_ratio DESC
LIMIT 10;
```

**Ação se dead_tuple_ratio > 10%:**
```sql
-- Executar VACUUM manual na tabela
VACUUM ANALYZE <tablename>;
```

---

### 5. Políticas RLS por Tabela

```sql
-- Ver complexidade de RLS
SELECT 
  tablename,
  policy_count
FROM v_performance_rls_policies 
WHERE policy_count > 3
ORDER BY policy_count DESC;
```

**Ideal:** ≤ 3 políticas por tabela  
**Ação se > 5:** Considerar consolidar políticas

---

## 🔍 Queries de Diagnóstico

### Queries Lentas (Requer pg_stat_statements)

```sql
-- Top 10 queries mais lentas
SELECT 
  LEFT(query, 100) as query_preview,
  calls,
  ROUND(mean_exec_time::numeric, 2) as avg_ms,
  ROUND(total_exec_time::numeric, 2) as total_ms,
  ROUND((100 * total_exec_time / SUM(total_exec_time) OVER ())::numeric, 2) as pct_total
FROM pg_stat_statements
WHERE mean_exec_time > 100
ORDER BY mean_exec_time DESC
LIMIT 10;
```

---

### Conexões Ativas

```sql
-- Ver conexões por estado
SELECT 
  state,
  COUNT(*) as count,
  MAX(now() - query_start) as max_duration
FROM pg_stat_activity
WHERE datname = current_database()
GROUP BY state;

-- Conexões que estão rodando há muito tempo
SELECT 
  pid,
  usename,
  LEFT(query, 100) as query,
  now() - query_start as duration
FROM pg_stat_activity
WHERE state = 'active'
  AND query_start < now() - interval '1 minute'
ORDER BY duration DESC;
```

**Ação se duration > 5 min:**
- Investigar a query
- Considerar kill se necessário: `SELECT pg_terminate_backend(pid);`

---

### Bloqueios (Locks)

```sql
-- Ver bloqueios ativos
SELECT 
  l.locktype,
  l.mode,
  l.granted,
  c.relname as table_name,
  a.query,
  a.pid
FROM pg_locks l
LEFT JOIN pg_class c ON l.relation = c.oid
LEFT JOIN pg_stat_activity a ON l.pid = a.pid
WHERE NOT l.granted
ORDER BY c.relname;
```

---

### Espaço em Disco

```sql
-- Top 15 maiores tabelas
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as total_size,
  pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) as table_size,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename) - 
                 pg_relation_size(schemaname||'.'||tablename)) as indexes_size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
LIMIT 15;

-- Crescimento diário (executar todo dia e comparar)
SELECT 
  pg_size_pretty(pg_database_size(current_database())) as db_size,
  current_date as check_date;
```

---

## 🚨 Alertas Automáticos

### Criar Monitoramento Automático

```sql
-- Query que retorna problemas que precisam atenção
SELECT 
  'ALERTA' as tipo,
  'Cache Hit Ratio Baixo' as problema,
  tablename as detalhes
FROM v_performance_table_cache_hit 
WHERE cache_hit_ratio < 95

UNION ALL

SELECT 
  'ALERTA',
  'Dead Tuples Alto',
  tablename
FROM v_performance_table_growth 
WHERE dead_tuple_ratio > 20

UNION ALL

SELECT 
  'ALERTA',
  'Tabela > 100MB sem índice em FK',
  table_name
FROM (
  SELECT 
    tc.table_name,
    pg_total_relation_size('public.' || tc.table_name) as size
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
  WHERE tc.constraint_type = 'FOREIGN KEY'
    AND NOT EXISTS (
      SELECT 1 FROM pg_indexes i 
      WHERE i.tablename = tc.table_name 
      AND i.indexdef LIKE '%' || kcu.column_name || '%'
    )
) t
WHERE size > 104857600; -- 100MB
```

**Configure esta query para rodar:**
- Via cron job
- Via Supabase Edge Function
- Via ferramenta de monitoring (Datadog, New Relic, etc)

---

## 📈 Métricas de Baseline

### Registrar Baseline Inicial (Execute 1x)

```sql
-- Salvar snapshot do estado atual
CREATE TABLE IF NOT EXISTS performance_baseline (
  id SERIAL PRIMARY KEY,
  check_date DATE DEFAULT CURRENT_DATE,
  metric_name TEXT,
  metric_value TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO performance_baseline (metric_name, metric_value)
VALUES 
  ('db_size', pg_size_pretty(pg_database_size(current_database()))),
  ('table_count', (SELECT COUNT(*)::text FROM pg_tables WHERE schemaname = 'public')),
  ('index_count', (SELECT COUNT(*)::text FROM pg_indexes WHERE schemaname = 'public')),
  ('rls_policy_count', (SELECT COUNT(*)::text FROM pg_policies WHERE schemaname = 'public')),
  ('cache_hit_ratio', (
    SELECT ROUND(100.0 * SUM(blks_hit) / NULLIF(SUM(blks_hit + blks_read), 0), 2)::text
    FROM pg_stat_database WHERE datname = current_database()
  ));

-- Ver histórico
SELECT * FROM performance_baseline ORDER BY created_at DESC;
```

---

## 🔧 Comandos de Manutenção

### VACUUM e ANALYZE

```sql
-- VACUUM em tabela específica
VACUUM ANALYZE mod_comercial_atendimento_chat_conversations_messages;

-- VACUUM em todas as tabelas modulares (cuidado em produção!)
DO $$
DECLARE
  tbl RECORD;
BEGIN
  FOR tbl IN 
    SELECT tablename 
    FROM pg_tables 
    WHERE schemaname = 'public' 
    AND tablename LIKE 'mod_%'
  LOOP
    EXECUTE 'VACUUM ANALYZE ' || tbl.tablename;
    RAISE NOTICE 'VACUUM em: %', tbl.tablename;
  END LOOP;
END $$;
```

### Rebuild Índices

```sql
-- Rebuild índice específico (se corrompido)
REINDEX INDEX idx_mod_comercial_clientes_hub_company_id;

-- Rebuild todos os índices de uma tabela
REINDEX TABLE mod_comercial_clientes;
```

### Atualizar Estatísticas

```sql
-- Forçar atualização de estatísticas
ANALYZE mod_comercial_atendimento_chat_conversations_messages;

-- Atualizar estatísticas de todas as tabelas
ANALYZE;
```

---

## 📅 Rotina de Monitoramento Recomendada

### Diariamente (5 min)
```sql
-- 1. Health check
SELECT * FROM v_security_audit;

-- 2. Cache hit ratio
SELECT AVG(cache_hit_ratio) as avg_cache_hit 
FROM v_performance_table_cache_hit;

-- 3. Conexões
SELECT COUNT(*) as active_connections 
FROM pg_stat_activity 
WHERE datname = current_database();
```

### Semanalmente (15 min)
```sql
-- 1. Revisar queries lentas
SELECT * FROM pg_stat_statements 
WHERE mean_exec_time > 100 
ORDER BY mean_exec_time DESC 
LIMIT 20;

-- 2. Verificar crescimento
SELECT * FROM v_performance_table_growth 
ORDER BY live_tuples DESC 
LIMIT 10;

-- 3. Índices não usados
SELECT * FROM v_performance_index_usage 
WHERE index_scans = 0 
AND indexname NOT LIKE '%pkey%';
```

### Mensalmente (30 min)
```sql
-- 1. Auditoria completa
SELECT * FROM v_security_audit;

-- 2. Planejar capacidade
SELECT 
  pg_size_pretty(pg_database_size(current_database())) as current_size,
  -- Comparar com mês anterior
  (SELECT metric_value FROM performance_baseline 
   WHERE metric_name = 'db_size' 
   ORDER BY created_at DESC LIMIT 1 OFFSET 1) as last_month;

-- 3. Atualizar baseline
INSERT INTO performance_baseline (metric_name, metric_value)
VALUES ('monthly_checkpoint', NOW()::text);
```

---

## 🆘 Troubleshooting Rápido

### Banco Lento?

1. **Verificar cache hit:**
   ```sql
   SELECT * FROM v_performance_table_cache_hit WHERE cache_hit_ratio < 95;
   ```

2. **Verificar queries ativas:**
   ```sql
   SELECT * FROM pg_stat_activity WHERE state = 'active';
   ```

3. **Verificar bloqueios:**
   ```sql
   SELECT * FROM pg_locks WHERE NOT granted;
   ```

### Tabela Grande Crescendo?

1. **Verificar dead tuples:**
   ```sql
   SELECT * FROM v_performance_table_growth WHERE tablename = 'sua_tabela';
   ```

2. **Executar VACUUM:**
   ```sql
   VACUUM ANALYZE sua_tabela;
   ```

3. **Considerar particionamento** se > 10M registros

### Query Específica Lenta?

1. **Usar EXPLAIN ANALYZE:**
   ```sql
   EXPLAIN (ANALYZE, BUFFERS) 
   SELECT * FROM sua_tabela WHERE ...;
   ```

2. **Verificar índices:**
   ```sql
   SELECT * FROM v_performance_index_usage WHERE tablename = 'sua_tabela';
   ```

3. **Verificar RLS:**
   ```sql
   SELECT * FROM v_performance_rls_policies WHERE tablename = 'sua_tabela';
   ```

---

**Documento criado em:** 03/12/2025  
**Última atualização:** 03/12/2025  
**Próxima revisão:** 03/03/2026

