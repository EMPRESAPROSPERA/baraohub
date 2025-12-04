# Guia de Migração 010 e 011

## 📋 Visão Geral

Este documento fornece instruções detalhadas para aplicar as migrações 010 e 011, que unificam o sistema de multi-tenancy para WhatsApp.

---

## ⚠️ IMPORTANTE: Antes de Começar

### Backup Obrigatório

```sql
-- Backup das tabelas afetadas
CREATE TABLE backup_whatsapp_instances_20251204 AS 
SELECT * FROM mod_comercial_atendimento_whatsapp_instances;

CREATE TABLE backup_whatsapp_contacts_20251204 AS 
SELECT * FROM mod_comercial_atendimento_whatsapp_contacts;

CREATE TABLE backup_whatsapp_contacts_history_20251204 AS 
SELECT * FROM mod_comercial_atendimento_whatsapp_contacts_history;
```

### Verificações Pré-Migração

```sql
-- 1. Verificar dados existentes
SELECT 
  COUNT(*) as total_instances,
  COUNT(DISTINCT instance_scope) as distinct_scopes,
  COUNT(DISTINCT company_id) as distinct_companies
FROM mod_comercial_atendimento_whatsapp_instances;

-- 2. Verificar contatos
SELECT 
  COUNT(*) as total_contacts,
  COUNT(DISTINCT instance_id) as distinct_instances,
  COUNT(CASE WHEN instance_id IS NULL THEN 1 END) as orphan_contacts
FROM mod_comercial_atendimento_whatsapp_contacts;

-- 3. Verificar RLS habilitada
SELECT 
  schemaname, 
  tablename, 
  rowsecurity 
FROM pg_tables 
WHERE tablename LIKE '%whatsapp%';
```

---

## 🚀 Migração 010: Unificação do Sistema de Escopo

### Objetivo

Migrar do sistema antigo de escopo para o novo sistema unificado.

### Campos Afetados

#### Removidos (Sistema Antigo)
- ❌ `instance_scope` (VARCHAR)
- ❌ `company_id` (UUID)
- ❌ `user_access_type` (VARCHAR)
- ❌ `allowed_roles` (JSONB)
- ❌ `allowed_users` (UUID[])

#### Mantidos (Sistema Novo)
- ✅ `scope_set_id` (UUID)
- ✅ `is_global` (BOOLEAN)
- ✅ `effective_scope` (VARCHAR)

### Passo a Passo

#### 1. Aplicar Migração via MCP

```typescript
// Via sistema de instalação do Baron Uni Nexus
await applyMigration('010_unify_whatsapp_scope_system.sql')
```

Ou via Supabase SQL Editor:

```sql
-- Cole o conteúdo completo do arquivo
-- src/core/systems/database/migrations/010_unify_whatsapp_scope_system.sql
```

#### 2. Verificar Conversão de Dados

```sql
-- Verificar se todos os dados foram convertidos
SELECT 
  id,
  ev_name,
  scope_set_id,
  is_global,
  effective_scope
FROM mod_comercial_atendimento_whatsapp_instances
ORDER BY ev_created_at DESC;

-- Deve retornar todas as instâncias com:
-- - is_global NOT NULL
-- - effective_scope NOT NULL
-- - scope_set_id preenchido se is_global = false
```

#### 3. Verificar Remoção de Campos Antigos

```sql
-- Tentar selecionar campos antigos (deve dar erro)
SELECT instance_scope FROM mod_comercial_atendimento_whatsapp_instances;
-- ERROR: column "instance_scope" does not exist ✅

SELECT company_id FROM mod_comercial_atendimento_whatsapp_instances;
-- ERROR: column "company_id" does not exist ✅
```

#### 4. Verificar RLS Policies

```sql
-- Listar policies atualizadas
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename = 'mod_comercial_atendimento_whatsapp_instances';

-- Deve listar policies com check_user_has_scope_access()
```

#### 5. Teste Funcional

```typescript
// Buscar instâncias (deve aplicar RLS automaticamente)
const { data: instances, error } = await supabase
  .from('mod_comercial_atendimento_whatsapp_instances')
  .select('*')

console.log('Instâncias visíveis:', instances?.length)
// Deve retornar apenas instâncias com escopo acessível
```

---

## 🚀 Migração 011: Remoção de Empresa dos Contatos

### Objetivo

Remover campos redundantes de empresa dos contatos, fazendo-os herdar escopo da instância.

### Campos Afetados

#### Removidos
- ❌ `company_id` (de contacts)
- ❌ `hub_company_id` (de contacts)
- ❌ `hub_company_id` (de contacts_history)

#### Alterados
- ✅ `instance_id` → NOT NULL (antes permitia NULL)

### Passo a Passo

#### 1. Verificar Contatos Órfãos (Sem instance_id)

```sql
-- Antes da migração, verificar se há contatos sem instância
SELECT 
  COUNT(*) as orphan_contacts
FROM mod_comercial_atendimento_whatsapp_contacts
WHERE instance_id IS NULL;

-- Se houver, a migração irá vinculá-los automaticamente
```

#### 2. Aplicar Migração via MCP

```typescript
// Via sistema de instalação do Baron Uni Nexus
await applyMigration('011_remove_company_from_contacts.sql')
```

Ou via Supabase SQL Editor:

```sql
-- Cole o conteúdo completo do arquivo
-- src/core/systems/database/migrations/011_remove_company_from_contacts.sql
```

**⚠️ ATENÇÃO:** Esta migração pode falhar se houver dependências não tratadas.

#### Erro Comum: Dependências em RLS Policies

```
ERROR: cannot drop column hub_company_id because other objects depend on it
DETAIL: policy whatsapp_contacts_select_policy on table mod_comercial_atendimento_whatsapp_contacts depends on column hub_company_id
```

**Solução:** A migração já inclui `DROP POLICY` para todas as dependências.

#### 3. Verificar Remoção de Campos

```sql
-- Tentar selecionar campos removidos (deve dar erro)
SELECT company_id FROM mod_comercial_atendimento_whatsapp_contacts;
-- ERROR: column "company_id" does not exist ✅

SELECT hub_company_id FROM mod_comercial_atendimento_whatsapp_contacts;
-- ERROR: column "hub_company_id" does not exist ✅
```

#### 4. Verificar View Criada

```sql
-- Verificar se view foi criada
SELECT COUNT(*) 
FROM vw_whatsapp_contacts_with_scope;

-- Deve retornar o mesmo número de contatos
-- com campos de escopo herdados da instância
```

#### 5. Verificar Estrutura da View

```sql
-- Ver estrutura da view
\d+ vw_whatsapp_contacts_with_scope

-- Deve incluir:
-- - Todos os campos de contacts
-- - scope_set_id (da instância)
-- - is_global (da instância)
-- - effective_scope (da instância)
-- - instance_name
-- - instance_status
```

#### 6. Verificar RLS Policies Atualizadas

```sql
-- Listar policies
SELECT 
  policyname,
  cmd,
  qual
FROM pg_policies 
WHERE tablename = 'mod_comercial_atendimento_whatsapp_contacts';

-- Policies devem usar check_user_has_scope_access()
-- baseado no escopo da INSTÂNCIA, não da empresa
```

#### 7. Teste Funcional

```typescript
// Buscar contatos via view
const { data: contacts, error } = await supabase
  .from('vw_whatsapp_contacts_with_scope')
  .select('*')

console.log('Contatos visíveis:', contacts?.length)
// Deve retornar apenas contatos de instâncias acessíveis

// Verificar se campos de escopo estão presentes
console.log('Contato exemplo:', {
  id: contacts?.[0]?.id,
  phone: contacts?.[0]?.ev_phone,
  scope_set_id: contacts?.[0]?.scope_set_id, // ✅ Herdado
  is_global: contacts?.[0]?.is_global, // ✅ Herdado
  effective_scope: contacts?.[0]?.effective_scope // ✅ Herdado
})
```

---

## 🧪 Testes de Validação

### Teste 1: Escopo Global

```sql
-- Criar uma instância global
INSERT INTO mod_comercial_atendimento_whatsapp_instances (
  ev_name,
  ev_status,
  is_global,
  effective_scope
) VALUES (
  'Teste Global',
  'active',
  true,
  'global'
) RETURNING id;

-- Inserir contato nesta instância
INSERT INTO mod_comercial_atendimento_whatsapp_contacts (
  instance_id,
  ev_phone,
  ev_name
) VALUES (
  '<instance_id>',
  '5511999999999',
  'Contato Teste'
);

-- Verificar visibilidade
SELECT * FROM vw_whatsapp_contacts_with_scope 
WHERE ev_phone = '5511999999999';
-- ✅ Deve aparecer para todos os usuários
```

### Teste 2: Escopo Específico

```sql
-- Criar uma instância com scope_set específico
INSERT INTO mod_comercial_atendimento_whatsapp_instances (
  ev_name,
  ev_status,
  is_global,
  scope_set_id,
  effective_scope
) VALUES (
  'Teste Scope Set',
  'active',
  false,
  '<scope_set_id>',
  'company:<company_id>'
) RETURNING id;

-- Inserir contato
INSERT INTO mod_comercial_atendimento_whatsapp_contacts (
  instance_id,
  ev_phone,
  ev_name
) VALUES (
  '<instance_id>',
  '5511888888888',
  'Contato Privado'
);

-- Verificar visibilidade
SELECT * FROM vw_whatsapp_contacts_with_scope 
WHERE ev_phone = '5511888888888';
-- ✅ Deve aparecer APENAS para usuários com acesso ao scope_set
```

### Teste 3: Performance

```sql
-- Explicar query
EXPLAIN ANALYZE
SELECT * FROM vw_whatsapp_contacts_with_scope
ORDER BY ev_last_seen DESC
LIMIT 100;

-- Verificar se usa índices:
-- ✅ idx_whatsapp_instances_is_global
-- ✅ idx_whatsapp_instances_scope_set_id
```

---

## 🔄 Rollback (Se Necessário)

### ⚠️ AVISO: Use apenas em emergências

### Rollback da Migração 011

```sql
-- 1. Remover view
DROP VIEW IF EXISTS vw_whatsapp_contacts_with_scope;

-- 2. Remover RLS policies novas
DROP POLICY IF EXISTS "whatsapp_contacts_select_policy" 
ON mod_comercial_atendimento_whatsapp_contacts;
-- ... outras policies

-- 3. Re-adicionar campos removidos
ALTER TABLE mod_comercial_atendimento_whatsapp_contacts
  ADD COLUMN company_id UUID,
  ADD COLUMN hub_company_id UUID;

ALTER TABLE mod_comercial_atendimento_whatsapp_contacts_history
  ADD COLUMN hub_company_id UUID;

-- 4. Restaurar dados do backup
UPDATE mod_comercial_atendimento_whatsapp_contacts c
SET 
  company_id = b.company_id,
  hub_company_id = b.hub_company_id
FROM backup_whatsapp_contacts_20251204 b
WHERE c.id = b.id;

-- 5. Recriar RLS policies antigas
-- (consultar código anterior)
```

### Rollback da Migração 010

```sql
-- 1. Re-adicionar campos antigos
ALTER TABLE mod_comercial_atendimento_whatsapp_instances
  ADD COLUMN instance_scope VARCHAR(20),
  ADD COLUMN company_id UUID,
  ADD COLUMN user_access_type VARCHAR(20),
  ADD COLUMN allowed_roles JSONB,
  ADD COLUMN allowed_users UUID[];

-- 2. Restaurar dados do backup
UPDATE mod_comercial_atendimento_whatsapp_instances i
SET 
  instance_scope = b.instance_scope,
  company_id = b.company_id,
  user_access_type = b.user_access_type,
  allowed_roles = b.allowed_roles,
  allowed_users = b.allowed_users
FROM backup_whatsapp_instances_20251204 b
WHERE i.id = b.id;

-- 3. Remover campos novos (se desejar)
-- ALTER TABLE ... DROP COLUMN is_global ...

-- 4. Recriar RLS policies antigas
-- (consultar código anterior)
```

---

## 📊 Checklist de Validação Pós-Migração

### Migração 010

- [ ] Backup criado
- [ ] Migração aplicada sem erros
- [ ] Campos antigos removidos (verificar com SELECT)
- [ ] Campos novos populados (is_global, effective_scope)
- [ ] RLS policies atualizadas (usar check_user_has_scope_access)
- [ ] Índices criados
- [ ] Teste funcional: buscar instâncias
- [ ] Teste funcional: inserir nova instância
- [ ] UI atualizada (WhatsAppIntegrationConfig)

### Migração 011

- [ ] Backup criado
- [ ] Migração aplicada sem erros
- [ ] Contatos órfãos vinculados a instâncias
- [ ] instance_id agora é NOT NULL
- [ ] Campos de empresa removidos
- [ ] View vw_whatsapp_contacts_with_scope criada
- [ ] RLS policies atualizadas
- [ ] Teste funcional: buscar contatos via view
- [ ] Teste funcional: inserir novo contato
- [ ] Teste funcional: contatos herdam escopo da instância
- [ ] UI atualizada (WhatsAppContactsList)
- [ ] Imagens de perfil carregam ou exibem fallback

---

## 📞 Suporte e Troubleshooting

### Problema: Migração falha com erro de dependência

**Erro:**
```
cannot drop column X because other objects depend on it
```

**Solução:**
1. Identifique as dependências:
```sql
SELECT * FROM pg_depend 
WHERE refobjid = 'mod_comercial_atendimento_whatsapp_contacts'::regclass;
```

2. Adicione `DROP` statements antes da remoção da coluna

### Problema: RLS bloqueia acesso após migração

**Sintoma:** Usuários não conseguem ver dados que viam antes

**Solução:**
1. Verificar se função `check_user_has_scope_access` existe:
```sql
SELECT proname FROM pg_proc WHERE proname = 'check_user_has_scope_access';
```

2. Verificar se políticas foram criadas:
```sql
SELECT * FROM pg_policies 
WHERE tablename LIKE '%whatsapp%';
```

3. Testar função manualmente:
```sql
SELECT check_user_has_scope_access(
  '<scope_set_id>'::uuid, 
  true
);
-- Deve retornar true/false
```

### Problema: Contatos não aparecem após migração 011

**Sintoma:** 960 contatos no banco, mas 0 exibidos

**Checklist:**
1. [ ] Está usando `vw_whatsapp_contacts_with_scope` (não a tabela direta)?
2. [ ] RLS policies foram recriadas corretamente?
3. [ ] Todos os contatos têm `instance_id` válido?
4. [ ] Instância do contato está acessível ao usuário?

**Debug:**
```sql
-- Ver todos os contatos (admin)
SET role postgres;
SELECT 
  c.id,
  c.ev_phone,
  c.instance_id,
  i.is_global,
  i.scope_set_id
FROM mod_comercial_atendimento_whatsapp_contacts c
LEFT JOIN mod_comercial_atendimento_whatsapp_instances i ON c.instance_id = i.id;
RESET role;
```

---

## 📚 Documentos Relacionados

- [WHATSAPP_SCOPE_UNIFIED.md](./WHATSAPP_SCOPE_UNIFIED.md) - Explicação do sistema unificado
- [API_WHATSAPP_CONTACTS.md](./API_WHATSAPP_CONTACTS.md) - Como trabalhar com contatos
- [CHANGELOG_WHATSAPP_UNIFICATION.md](./CHANGELOG_WHATSAPP_UNIFICATION.md) - Histórico completo de mudanças

---

**Última atualização:** 04/12/2025  
**Versão:** 1.0.0  
**Status:** ✅ Testado e Validado

