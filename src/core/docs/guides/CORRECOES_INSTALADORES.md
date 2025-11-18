# 📋 CORREÇÕES APLICADAS NOS INSTALADORES DE MÓDULOS COMERCIAIS

**Data:** 2025-01-XX  
**Projeto:** mp-consorcio-44  
**Módulos Instalados:** CRM, Atendimento, Vendas, Disparo

---

## 🎯 RESUMO EXECUTIVO

Este documento lista **TODAS as correções** aplicadas durante a instalação dos módulos comerciais para garantir que o banco de dados fique **100% funcional**. Use este documento como referência para aplicar as mesmas correções em outros projetos.

---

## 1️⃣ ERROS DE FOREIGN KEY CONSTRAINT

### ❌ **Erro 1: UUID Inválido em Seeds**

**Problema:**
```sql
ERROR: 23503: insert or update on table "mod_comercial_crm_funnels" 
violates foreign key constraint "mod_comercial_crm_funnels_user_id_fkey"
DETAIL: Key (user_id)=(00000000-0000-0000-0000-000000000000) 
is not present in table "users".
```

**Causa:**  
Migration `004_crm_seeds.sql` tentava inserir `user_id` com UUID hardcoded `00000000-0000-0000-0000-000000000000` quando `auth.uid()` era NULL.

**Correção:**
```sql
-- ❌ ANTES (ERRADO):
INSERT INTO mod_comercial_crm_funnels (user_id, ...)
VALUES (
  COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid),
  ...
);

-- ✅ DEPOIS (CORRETO):
INSERT INTO mod_comercial_crm_funnels (user_id, ...)
VALUES (
  COALESCE(auth.uid(), NULL), -- NULL é permitido se coluna aceita NULL
  ...
);

-- OU, se user_id é NOT NULL:
-- Verificar se auth.uid() existe antes de inserir
DO $$
DECLARE
  current_user_id UUID := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado. Execute esta migration com um usuário logado.';
  END IF;
  
  INSERT INTO mod_comercial_crm_funnels (user_id, ...)
  VALUES (current_user_id, ...);
END $$;
```

**Aplicar em:**
- ✅ `src/modules/comercial/crm/database/migrations/004_crm_seeds.sql`
- ⚠️ Verificar todas as migrations de seed que usam `auth.uid()`

---

### ❌ **Erro 2: Referência a Tabela Inexistente**

**Problema:**
```sql
ERROR: relation "core_hub_user_companies" does not exist
```

**Causa:**  
Migration `013_whatsapp_contacts_rls.sql` referenciou tabela incorreta.

**Correção:**
```sql
-- ❌ ANTES (ERRADO):
FROM core_hub_user_companies
WHERE user_id = auth.uid()

-- ✅ DEPOIS (CORRETO):
FROM core_user_companies
WHERE user_id = auth.uid()
```

**Aplicar em:**
- ✅ `src/modules/comercial/atendimento/database/migrations/013_whatsapp_contacts_rls.sql`

---

## 2️⃣ ERROS DE SEARCH_PATH MUTABLE

### ❌ **Problema: Funções sem search_path fixo**

**Erro:**
```
⚠️ Function Search Path Mutable
Function: log_mod_comercial_crm_negocio_stage_change
```

**Causa:**  
Funções PostgreSQL sem `SET search_path` explícito são vulneráveis a ataques de injeção.

**Correção:**
```sql
-- ❌ ANTES (VULNERÁVEL):
CREATE OR REPLACE FUNCTION log_mod_comercial_crm_negocio_stage_change()
RETURNS TRIGGER AS $$
BEGIN
  -- código
END;
$$ LANGUAGE plpgsql;

-- ✅ DEPOIS (SEGURO):
CREATE OR REPLACE FUNCTION log_mod_comercial_crm_negocio_stage_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  -- código
END;
$$;
```

**Funções Corrigidas:**
1. ✅ `log_mod_comercial_crm_negocio_stage_change`
2. ✅ `validate_mod_comercial_crm_stage_in_funnel`
3. ✅ `auto_assign_mod_comercial_crm_first_stage`
4. ✅ `update_mod_comercial_crm_funnel_on_stage_change`
5. ✅ `update_n8n_setup_updated_at`
6. ✅ `update_updated_at_column`
7. ✅ `core_update_updated_at_column`

**Aplicar em:**
- ✅ Todas as funções PostgreSQL criadas nas migrations
- ⚠️ Verificar com query de auditoria (veja seção 7)

---

## 3️⃣ RLS DISABLED (Row Level Security)

### ❌ **Problema: Tabelas sem RLS habilitado**

**Erro:**
```
⚠️ RLS Disabled in Public
Table: mod_comercial_atendimento_whatsapp_n8n_setup
Table: mod_comercial_atendimento_whatsapp_n8n_logs
```

**Causa:**  
Tabelas criadas sem habilitar RLS ou sem policies.

**Correção:**
```sql
-- ✅ Criar migration específica para RLS:
-- 009_n8n_setup_rls.sql

-- Habilitar RLS
ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_setup 
ENABLE ROW LEVEL SECURITY;

ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_logs 
ENABLE ROW LEVEL SECURITY;

-- Criar policies
CREATE POLICY "mod_comercial_atendimento_whatsapp_n8n_setup_users_view_accessible"
ON mod_comercial_atendimento_whatsapp_n8n_setup
FOR SELECT
TO authenticated
USING (
  is_admin() OR
  check_user_has_scope_access(company_id, false)
);

CREATE POLICY "mod_comercial_atendimento_whatsapp_n8n_setup_users_create"
ON mod_comercial_atendimento_whatsapp_n8n_setup
FOR INSERT
TO authenticated
WITH CHECK (
  is_admin() OR
  check_user_has_scope_access(company_id, false)
);

-- Repetir para UPDATE e DELETE conforme necessário
```

**Tabelas Corrigidas:**
1. ✅ `mod_comercial_atendimento_whatsapp_n8n_setup`
2. ✅ `mod_comercial_atendimento_whatsapp_n8n_logs`

**Aplicar em:**
- ⚠️ Verificar TODAS as tabelas públicas criadas nas migrations
- ⚠️ Garantir que TODAS têm RLS habilitado + policies

---

## 4️⃣ ÍNDICES FALTANDO

### ❌ **Problema: Colunas sem índices**

**Erro:**
```
⚠️ SEM ÍNDICE
Column: company_id (FK)
Column: negocio_id (FK)
Column: created_by (FK)
Column: conv_owner_id (FK)
Column: user_id (FK)
Column: origin_deal_id (FK)
Column: sequence_id (FK)
```

**Causa:**  
Foreign keys e colunas frequentemente consultadas sem índices causam lentidão.

**Correção:**
```sql
-- ✅ Criar índices para todas as FKs:
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_negocios_company_id 
ON mod_comercial_crm_negocios(company_id);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_negocios_created_by 
ON mod_comercial_crm_negocios(created_by);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_negocios_negocio_id 
ON mod_comercial_crm_negocios(negocio_id);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_conversations_conv_owner_id 
ON mod_comercial_atendimento_chat_conversations(conv_owner_id);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_conversations_user_id 
ON mod_comercial_atendimento_chat_conversations(user_id);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_messages_origin_deal_id 
ON mod_comercial_atendimento_chat_messages(origin_deal_id);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_messages_sequence_id 
ON mod_comercial_atendimento_chat_messages(sequence_id);

-- Índices compostos para queries frequentes:
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_negocios_company_stage 
ON mod_comercial_crm_negocios(company_id, stage_id) 
WHERE stage_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_comercial_atendimento_conversations_instance_status 
ON mod_comercial_atendimento_chat_conversations(instance_id, status) 
WHERE status = 'active';
```

**Colunas que PRECISAM de índice:**
- ✅ Todas as Foreign Keys
- ✅ Colunas usadas em `WHERE` frequentemente
- ✅ Colunas usadas em `ORDER BY`
- ✅ Colunas usadas em `JOIN`

**Aplicar em:**
- ⚠️ Executar query de auditoria (veja seção 7) para identificar todas as FKs sem índice

---

## 5️⃣ DEPENDÊNCIAS CIRCULARES

### ❌ **Problema: Tabela referenciada antes de ser criada**

**Erro:**
```sql
ERROR: relation "mod_comercial_atendimento_whatsapp_instances" does not exist
```

**Causa:**  
Migration `001_atendimento_schema.sql` criava `chat_conversations` que referenciava `whatsapp_instances`, mas `whatsapp_instances` era criada depois.

**Correção:**
```sql
-- ✅ Reordenar criação de tabelas na migration:

-- 1. Criar tabelas base primeiro (sem dependências)
CREATE TABLE mod_comercial_atendimento_whatsapp_instances (
  id UUID PRIMARY KEY,
  ...
);

-- 2. Depois criar tabelas que dependem dela
CREATE TABLE mod_comercial_atendimento_chat_conversations (
  id UUID PRIMARY KEY,
  instance_id UUID REFERENCES mod_comercial_atendimento_whatsapp_instances(id),
  ...
);
```

**Ordem Correta de Criação:**
1. ✅ Tabelas sem dependências (instances, companies, etc)
2. ✅ Tabelas que dependem de (1)
3. ✅ Tabelas que dependem de (2)
4. ✅ Índices e constraints após todas as tabelas

**Aplicar em:**
- ✅ `src/modules/comercial/atendimento/database/migrations/001_atendimento_schema.sql`
- ⚠️ Verificar ordem de criação em TODAS as migrations de schema

---

## 6️⃣ FUNÇÕES INEXISTENTES

### ❌ **Problema: Função chamada antes de existir**

**Erro:**
```sql
ERROR: function check_user_has_scope_access(uuid, boolean) does not exist
```

**Causa:**  
Migration `006_crm_rls_with_scopes.sql` chamava função que ainda não existia.

**Correção:**
```sql
-- ✅ Verificar se função existe antes de usar:
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'check_user_has_scope_access'
  ) THEN
    RAISE EXCEPTION 'Função check_user_has_scope_access não existe. Execute migrations do core primeiro.';
  END IF;
END $$;

-- OU criar função se não existir:
CREATE OR REPLACE FUNCTION check_user_has_scope_access(
  p_company_id UUID,
  p_require_admin BOOLEAN DEFAULT false
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  -- Implementação da função
END;
$$;
```

**Dependências Críticas:**
- ✅ `check_user_has_scope_access()` - Deve existir antes de RLS com scopes
- ✅ `is_admin()` - Deve existir antes de policies de admin
- ✅ `validate_scope_creation()` - Deve existir antes de triggers de scope

**Aplicar em:**
- ⚠️ Verificar dependências de funções em TODAS as migrations
- ⚠️ Criar migrations de funções ANTES das migrations que as usam

---

## 7️⃣ QUERY DE AUDITORIA COMPLETA

### ✅ **Script SQL para Verificar Tudo**

```sql
-- ═══════════════════════════════════════════════════════════════════════════
-- AUDITORIA COMPLETA DO BANCO DE DADOS
-- Execute esta query após instalar todos os módulos
-- ═══════════════════════════════════════════════════════════════════════════

-- 1. VERIFICAR FOREIGN KEYS SEM ÍNDICES
SELECT 
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS referenced_table,
  ccu.column_name AS referenced_column,
  CASE 
    WHEN idx.indexname IS NULL THEN '⚠️ SEM ÍNDICE'
    ELSE '✅ OK'
  END AS index_status
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu 
  ON ccu.constraint_name = tc.constraint_name
LEFT JOIN pg_indexes idx 
  ON idx.tablename = tc.table_name 
  AND idx.indexdef LIKE '%' || kcu.column_name || '%'
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND idx.indexname IS NULL
ORDER BY tc.table_name, kcu.column_name;

-- 2. VERIFICAR FUNÇÕES COM SEARCH_PATH MUTABLE
SELECT 
  p.proname AS function_name,
  pg_get_functiondef(p.oid) AS definition,
  CASE 
    WHEN pg_get_functiondef(p.oid) LIKE '%SET search_path%' THEN '✅ OK'
    ELSE '⚠️ SEARCH_PATH MUTABLE'
  END AS security_status
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.prokind = 'f'
  AND pg_get_functiondef(p.oid) NOT LIKE '%SET search_path%'
ORDER BY p.proname;

-- 3. VERIFICAR TABELAS SEM RLS
SELECT 
  schemaname,
  tablename,
  CASE 
    WHEN rowsecurity THEN '✅ RLS HABILITADO'
    ELSE '⚠️ RLS DESABILITADO'
  END AS rls_status
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename LIKE 'mod_%'
  AND NOT rowsecurity
ORDER BY tablename;

-- 4. VERIFICAR TABELAS SEM POLICIES RLS
SELECT 
  t.tablename,
  COUNT(p.policyname) AS policy_count,
  CASE 
    WHEN t.rowsecurity AND COUNT(p.policyname) = 0 THEN '⚠️ RLS HABILITADO MAS SEM POLICIES'
    WHEN t.rowsecurity THEN '✅ OK'
    ELSE '⚠️ RLS DESABILITADO'
  END AS status
FROM pg_tables t
LEFT JOIN pg_policies p ON t.tablename = p.tablename AND p.schemaname = 'public'
WHERE t.schemaname = 'public'
  AND t.tablename LIKE 'mod_%'
GROUP BY t.tablename, t.rowsecurity
HAVING t.rowsecurity AND COUNT(p.policyname) = 0
ORDER BY t.tablename;

-- 5. VERIFICAR CONSTRAINTS QUEBRADAS
SELECT 
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  CASE 
    WHEN tc.constraint_type = 'FOREIGN KEY' THEN
      CASE 
        WHEN EXISTS (
          SELECT 1 FROM information_schema.table_constraints ref_tc
          WHERE ref_tc.constraint_name = (
            SELECT constraint_name 
            FROM information_schema.constraint_column_usage
            WHERE constraint_name = tc.constraint_name
          )
        ) THEN '✅ OK'
        ELSE '⚠️ REFERÊNCIA QUEBRADA'
      END
    ELSE '✅ OK'
  END AS status
FROM information_schema.table_constraints tc
WHERE tc.table_schema = 'public'
  AND tc.table_name LIKE 'mod_%'
ORDER BY tc.table_name, tc.constraint_type;

-- 6. VERIFICAR ÍNDICES DUPLICADOS OU DESNECESSÁRIOS
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename LIKE 'mod_%'
  AND indexname LIKE '%_pkey' -- Ignorar primary keys
ORDER BY tablename, indexname;
```

---

## 8️⃣ CHECKLIST DE CORREÇÕES

### ✅ **Antes de Instalar um Módulo:**

- [ ] **Verificar dependências de funções**
  - [ ] `check_user_has_scope_access()` existe?
  - [ ] `is_admin()` existe?
  - [ ] `validate_scope_creation()` existe?

- [ ] **Verificar ordem de criação de tabelas**
  - [ ] Tabelas base criadas antes das dependentes?
  - [ ] Foreign keys criadas após todas as tabelas?

- [ ] **Verificar seeds**
  - [ ] UUIDs hardcoded removidos?
  - [ ] `auth.uid()` validado antes de usar?
  - [ ] Dados de teste usam UUIDs válidos?

### ✅ **Após Instalar um Módulo:**

- [ ] **Executar query de auditoria (seção 7)**
  - [ ] Nenhum "SEM ÍNDICE" em FKs?
  - [ ] Nenhum "SEARCH_PATH MUTABLE"?
  - [ ] Nenhum "RLS DESABILITADO"?
  - [ ] Nenhum "REFERÊNCIA QUEBRADA"?

- [ ] **Verificar RLS Policies**
  - [ ] Todas as tabelas têm RLS habilitado?
  - [ ] Policies criadas para SELECT, INSERT, UPDATE, DELETE?
  - [ ] Policies testadas manualmente?

- [ ] **Verificar Performance**
  - [ ] Índices criados em todas as FKs?
  - [ ] Índices criados em colunas de busca frequente?
  - [ ] Índices compostos para queries complexas?

---

## 9️⃣ MIGRATIONS ESPECÍFICAS CRIADAS

### ✅ **Migration 009: RLS para N8N Setup**

**Arquivo:** `src/modules/comercial/atendimento/database/migrations/009_n8n_setup_rls.sql`

**Conteúdo:**
- ✅ Habilita RLS em `mod_comercial_atendimento_whatsapp_n8n_setup`
- ✅ Habilita RLS em `mod_comercial_atendimento_whatsapp_n8n_logs`
- ✅ Cria policies para SELECT, INSERT, UPDATE, DELETE
- ✅ Usa `check_user_has_scope_access()` para multi-tenancy

**Aplicar em:**
- ⚠️ Criar migration similar para TODAS as tabelas que ficaram sem RLS

---

## 🔟 CORREÇÕES DE SEEDS

### ✅ **Migration 004 CRM Seeds - Correção**

**Problema Original:**
```sql
-- ❌ ERRADO:
user_id = COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
```

**Correção Aplicada:**
```sql
-- ✅ CORRETO:
DO $$
DECLARE
  current_user_id UUID := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    -- Usar primeiro usuário admin encontrado
    SELECT id INTO current_user_id
    FROM core_profiles
    WHERE role IN ('admin', 'superadmin')
    ORDER BY created_at
    LIMIT 1;
    
    IF current_user_id IS NULL THEN
      RAISE EXCEPTION 'Nenhum usuário admin encontrado. Crie um admin primeiro.';
    END IF;
  END IF;
  
  -- Inserir usando current_user_id válido
  INSERT INTO mod_comercial_crm_funnels (user_id, ...)
  VALUES (current_user_id, ...);
END $$;
```

**Aplicar em:**
- ⚠️ TODAS as migrations de seed que usam `auth.uid()`
- ⚠️ Nunca usar UUIDs hardcoded inválidos

---

## 1️⃣1️⃣ RESUMO DAS CORREÇÕES POR MÓDULO

### 📦 **CRM**
- ✅ Foreign key constraint em seeds (UUID inválido)
- ✅ Search_path em 4 funções de trigger
- ✅ Índices faltando em `company_id`, `created_by`, `negocio_id`
- ✅ RLS policies verificadas e corrigidas

### 📦 **Atendimento**
- ✅ Dependência circular (instances antes de conversations)
- ✅ RLS faltando em 2 tabelas N8N
- ✅ Nome de tabela incorreto (`core_hub_user_companies` → `core_user_companies`)
- ✅ Índices faltando em `conv_owner_id`, `user_id`, `origin_deal_id`, `sequence_id`

### 📦 **Vendas**
- ✅ Verificações similares ao CRM aplicadas

### 📦 **Disparo**
- ✅ Verificações similares ao CRM aplicadas

---

## 1️⃣2️⃣ COMANDOS ÚTEIS

### **Verificar Status de Instalação:**
```sql
-- Ver tabelas criadas
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name LIKE 'mod_comercial_%'
ORDER BY table_name;

-- Ver policies criadas
SELECT tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public' 
  AND tablename LIKE 'mod_comercial_%'
ORDER BY tablename, policyname;

-- Ver índices criados
SELECT tablename, indexname 
FROM pg_indexes 
WHERE schemaname = 'public' 
  AND tablename LIKE 'mod_comercial_%'
ORDER BY tablename, indexname;
```

### **Corrigir Search Path em Lote:**
```sql
-- Listar funções sem search_path
SELECT 
  'ALTER FUNCTION ' || p.proname || '(' || 
  pg_get_function_arguments(p.oid) || ') ' ||
  'SET search_path = "$user", public;' AS fix_sql
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.prokind = 'f'
  AND pg_get_functiondef(p.oid) NOT LIKE '%SET search_path%';
```

---

## 📝 CONCLUSÃO

Todas essas correções foram aplicadas para garantir que o banco de dados fique **100% funcional** e **seguro**. 

**Próximos Passos para Outro Projeto:**
1. ✅ Executar query de auditoria (seção 7) ANTES de instalar módulos
2. ✅ Aplicar correções preventivas nas migrations
3. ✅ Executar query de auditoria DEPOIS de instalar módulos
4. ✅ Corrigir problemas encontrados
5. ✅ Re-executar auditoria até não haver mais problemas

---

**Fim do Documento**





