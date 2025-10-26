# 🆘 Troubleshooting: Verificação mostra "Instalado" mas tabelas não existem

## 🔍 Problema

Ao clicar em "Verificar", o sistema mostra:
```
✅ hub_org_groups - OK
✅ hub_companies - OK
...
✅ Multi-Tenancy (Empresas) INSTALADO! 7/7 tabelas.
```

Porém, ao executar no Supabase SQL Editor:
```sql
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name LIKE 'hub_%';
```

Retorna: **0 linhas** (tabelas não existem!)

---

## 🎯 Solução em 3 Passos

### **Passo 1: Limpar Cache do Navegador** 🗑️

1. Clique no botão **"🗑️ Limpar Cache e Recarregar"** (aparece no alerta laranja)
2. **OU** Execute no Console do navegador (F12):
   ```javascript
   localStorage.clear();
   location.reload();
   ```

### **Passo 2: Instalar Função `exec_sql` (Recomendado)** 🔧

Esta função permite verificação 100% confiável via `information_schema`.

1. **Abra o Supabase Dashboard** → **SQL Editor**
2. **Copie e execute** o SQL abaixo:

```sql
-- ============================================================================
-- FUNÇÃO EXEC_SQL - Verificação Rigorosa de Tabelas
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
  BEGIN
    EXECUTE sql;
    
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
```

3. **Clique em "Run"** (▶️)
4. **Volte ao Baron Hub** e clique em **"Verificar"** novamente

### **Passo 3: Verificar Logs no Console** 📊

1. **Abra DevTools** (F12) → Aba **Console**
2. **Observe os logs** durante a verificação:

#### ✅ **CORRETO** (Verificação funcionando):
```javascript
[VERIFY] 🔍 Iniciando verificação REAL do banco para Multi-Tenancy
[VERIFY] 🔬 Usando information_schema para verificação rigorosa...
[VERIFY] 📊 Resultado BRUTO do information_schema: {...}
[VERIFY] 📋 Tabelas extraídas do information_schema: []
[VERIFY] 📊 Total encontrado: 0/7
[VERIFY] ❌ Tabela hub_org_groups - NÃO EXISTE no information_schema
⚠️ NENHUMA tabela Multi-Tenancy (Empresas) encontrada no banco!
```

#### ❌ **INCORRETO** (Cache antigo):
```javascript
[CACHE] ✅ Cache válido para multi-tenancy (idade: 120s)
// ... nenhuma consulta real ao banco acontece
```

---

## 🔍 Diagnóstico Avançado

### **Verificar TODAS as tabelas no banco**

Execute no Supabase SQL Editor:

```sql
-- Ver TODAS as tabelas no schema public
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
```

### **Verificar se tabelas hub_* existem mesmo**

```sql
-- Buscar especificamente tabelas hub_*
SELECT 
  table_name,
  (SELECT COUNT(*) FROM information_schema.columns 
   WHERE table_name = t.table_name AND table_schema = 'public') as column_count
FROM information_schema.tables t
WHERE table_schema = 'public' 
  AND table_name LIKE 'hub_%'
ORDER BY table_name;
```

### **Verificar permissões do usuário**

```sql
-- Ver permissões nas tabelas hub_*
SELECT 
  grantee,
  table_name,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name LIKE 'hub_%'
ORDER BY table_name, privilege_type;
```

---

## 📋 Se Tabelas REALMENTE Não Existem

### **Instalar Migration 007 Manualmente**

1. **Navegue até**: `Multi-Tenancy (Empresas)` → Aba **"Manual"**
2. **Localize**: Migration **007** - "Hub Multi-Tenancy"
3. **Clique em** "Copiar SQL"
4. **Abra o Supabase SQL Editor**
5. **Cole o SQL completo** e clique em **"Run"** (▶️)
6. **Aguarde confirmação**: "Success. No rows returned" (normal para DDL)
7. **Volte ao Baron Hub**
8. **Clique em "🗑️ Limpar Cache e Recarregar"**
9. **Clique em "Verificar"**

Agora deve mostrar:
```
✅ hub_org_groups - OK
✅ hub_companies - OK
...
✅ Multi-Tenancy (Empresas) INSTALADO! 7/7 tabelas.
```

E no Supabase SQL Editor:
```sql
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name LIKE 'hub_%';
```

Deve retornar **7 linhas**! 🎉

---

## 🐛 Problema Persiste?

### **Verifique RLS (Row Level Security)**

```sql
-- Ver status do RLS nas tabelas hub_*
SELECT 
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename LIKE 'hub_%'
ORDER BY tablename;
```

### **Testar acesso direto a uma tabela**

```sql
-- Tentar SELECT direto
SELECT COUNT(*) FROM hub_org_groups;

-- Se der erro "permission denied", verificar policies:
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename LIKE 'hub_%'
ORDER BY tablename, policyname;
```

---

## 📚 Arquivos de Referência

- **Migration SQL**: `supabase/migrations/007_hub_multi_tenancy.sql`
- **Função exec_sql**: `supabase/migrations/000_exec_sql_function.sql`
- **Documentação Completa**: `src/core/database/installer/INSTALLATION_SYSTEM.md`
- **Config do Módulo**: `src/core/database/config/coreModules.config.ts`

---

## ✅ Checklist Final

- [ ] Cache limpo (localStorage.clear() executado)
- [ ] Função `exec_sql` instalada no Supabase
- [ ] Logs do console mostram "[VERIFY] 📋 Tabelas extraídas..."
- [ ] Query SQL manual retorna 7 tabelas hub_*
- [ ] Migration 007 executada com sucesso
- [ ] Verificação mostra "✅ INSTALADO"

---

**Última Atualização**: 26/01/2025  
**Desenvolvido por**: Baron Hub Team

