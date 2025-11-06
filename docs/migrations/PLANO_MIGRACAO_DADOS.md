# 🔄 PLANO DE MIGRAÇÃO DE DADOS - SISTEMA ATUAL → CORE_

**Data**: 26/10/2025  
**Tipo**: Migração de Dados com Zero Downtime  
**Status**: 📋 PLANEJAMENTO

---

## 🎯 OBJETIVO

Migrar todos os dados do sistema atual (tabelas sem prefixo `core_`) para a nova estrutura (com prefixo `core_`), mantendo o sistema funcionando durante todo o processo.

---

## 📊 ESTRATÉGIA DE MIGRAÇÃO

### 🔹 Fase 1: ANÁLISE (15 min)
1. Identificar todas as tabelas existentes
2. Mapear estrutura atual vs nova estrutura
3. Identificar diferenças de colunas
4. Planejar transformações necessárias

### 🔹 Fase 2: PREPARAÇÃO (30 min)
1. Criar novas tabelas `core_*` (via instalador)
2. Criar views de compatibilidade
3. Testar acesso dual (antigas + novas)

### 🔹 Fase 3: MIGRAÇÃO (30 min)
1. Copiar dados das tabelas antigas → novas
2. Validar integridade dos dados
3. Verificar foreign keys
4. Testar sistema com dados migrados

### 🔹 Fase 4: TRANSIÇÃO (15 min)
1. Atualizar código para usar tabelas `core_*`
2. Testar todas as funcionalidades
3. Validar que não há erros

### 🔹 Fase 5: FINALIZAÇÃO (10 min)
1. Backup das tabelas antigas
2. Remover views de compatibilidade
3. Limpar tabelas antigas (opcional)

**Tempo Total Estimado**: ~2 horas

---

## 📋 PASSO A PASSO DETALHADO

### FASE 1: ANÁLISE 🔍

#### Script 1.1: Listar Tabelas Atuais

Execute no **Supabase SQL Editor**:

```sql
-- Listar todas as tabelas públicas atuais
SELECT 
  table_name,
  (SELECT COUNT(*) 
   FROM information_schema.columns 
   WHERE table_name = t.table_name) as total_colunas
FROM information_schema.tables t
WHERE table_schema = 'public'
AND table_type = 'BASE TABLE'
ORDER BY table_name;
```

**Anote quais tabelas você tem**. Exemplos esperados:
- `profiles` (antiga) → `core_profiles` (nova)
- `settings` (antiga) → `core_settings` (nova)
- `module_access_rules` → `core_module_access_rules`
- `access_levels` → `core_access_levels`
- `user_roles` → `core_user_roles`
- `audit_logs` → `core_audit_logs`
- `hub_org_groups` → `core_hub_org_groups`
- `hub_companies` → `core_hub_companies`
- etc...

---

#### Script 1.2: Analisar Estrutura de `profiles`

```sql
-- Ver estrutura da tabela profiles atual
SELECT 
  column_name,
  data_type,
  character_maximum_length,
  column_default,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'profiles'
ORDER BY ordinal_position;
```

**Salve este resultado** - vamos precisar para mapear os campos!

---

#### Script 1.3: Contar Registros Atuais

```sql
-- Contar quantos dados você tem em cada tabela
SELECT 
  'profiles' as tabela, 
  COUNT(*) as total_registros 
FROM profiles
UNION ALL
SELECT 
  'settings' as tabela, 
  COUNT(*) as total_registros 
FROM settings
UNION ALL
SELECT 
  'companies' as tabela, 
  COUNT(*) as total_registros 
FROM companies
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'companies');
```

**Anote esses números** - vamos validar após a migração!

---

### FASE 2: PREPARAÇÃO 🔧

#### Script 2.1: Instalar Novas Tabelas Core

**Opção A: Via UI** (Recomendado)
1. Acesse `/core/installation`
2. Instale "Sistema Base"
3. Instale "Controle de Acesso"
4. Instale "Multi-Tenancy" (se tiver empresas)

**Opção B: Via SQL Manual**
- Use os SQLs das migrations (consulte `migrations.ts`)

---

#### Script 2.2: Criar Views de Compatibilidade (TEMPORÁRIAS)

```sql
-- View para manter compatibilidade durante migração
-- Permite código antigo funcionar enquanto migra

CREATE OR REPLACE VIEW profiles_compat AS
SELECT 
  user_id,
  first_name,
  last_name,
  email,
  avatar_url,
  status,
  is_active,
  role::TEXT as access_level, -- Mapear role → access_level
  created_at,
  updated_at
FROM core_profiles;

CREATE OR REPLACE VIEW settings_compat AS
SELECT * FROM core_settings;

-- Permitir queries nas views
GRANT SELECT ON profiles_compat TO authenticated;
GRANT SELECT ON settings_compat TO authenticated;
```

---

### FASE 3: MIGRAÇÃO DE DADOS 📦

#### Script 3.1: Migrar `profiles` → `core_profiles`

```sql
-- MIGRAÇÃO: profiles → core_profiles
-- ATENÇÃO: Execute apenas UMA VEZ!

INSERT INTO core_profiles (
  user_id,
  first_name,
  last_name,
  email,
  avatar_url,
  status,
  is_active,
  approved_by,
  approved_at,
  rejection_reason,
  role,
  -- Permissões CRM
  can_access_crm,
  can_import_leads,
  can_see_all_deals,
  can_access_proposals,
  -- Permissões Marketing
  can_mass_whatsapp,
  can_mass_email,
  -- Permissões Financeiro
  can_see_financial,
  -- Permissões Criativo
  can_create_campaigns,
  can_create_copy,
  can_design_creatives,
  can_manage_traffic,
  -- Permissões Relatórios
  can_see_reports,
  created_at,
  updated_at
)
SELECT 
  -- AJUSTE OS NOMES DAS COLUNAS conforme sua tabela antiga!
  user_id,
  first_name,
  last_name,
  email,
  avatar_url,
  COALESCE(status, 'approved') as status,
  COALESCE(is_active, true) as is_active,
  approved_by,
  approved_at,
  rejection_reason,
  -- Mapear access_level (TEXT) → role (ENUM)
  CASE 
    WHEN access_level = 'superadmin' THEN 'superadmin'::core_user_role
    WHEN access_level = 'admin' THEN 'admin'::core_user_role
    WHEN access_level = 'manager' THEN 'manager'::core_user_role
    ELSE 'user'::core_user_role
  END as role,
  -- Permissões (mapeie conforme suas colunas antigas)
  COALESCE(can_access_crm, false),
  COALESCE(can_import_leads, false),
  COALESCE(can_see_all_deals, false),
  COALESCE(can_access_proposals, false),
  COALESCE(can_mass_whatsapp, false),
  COALESCE(can_mass_email, false),
  COALESCE(can_see_financial, false),
  COALESCE(can_create_campaigns, false),
  COALESCE(can_create_copy, false),
  COALESCE(can_design_creatives, false),
  COALESCE(can_manage_traffic, false),
  COALESCE(can_see_reports, false),
  COALESCE(created_at, NOW()),
  COALESCE(updated_at, NOW())
FROM profiles
ON CONFLICT (user_id) DO NOTHING;

-- Verificar quantos foram migrados
SELECT COUNT(*) as migrados FROM core_profiles;
SELECT COUNT(*) as originais FROM profiles;
```

---

#### Script 3.2: Migrar `settings` → `core_settings`

```sql
-- MIGRAÇÃO: settings → core_settings

INSERT INTO core_settings (
  key,
  value,
  description,
  category,
  is_public,
  created_at,
  updated_at
)
SELECT 
  key,
  value,
  description,
  COALESCE(category, 'general') as category,
  COALESCE(is_public, false) as is_public,
  COALESCE(created_at, NOW()),
  COALESCE(updated_at, NOW())
FROM settings
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    updated_at = NOW();

-- Verificar
SELECT COUNT(*) as migrados FROM core_settings;
SELECT COUNT(*) as originais FROM settings;
```

---

#### Script 3.3: Migrar Tabelas Hub (se existirem)

```sql
-- Se você tem empresas/grupos no sistema atual

-- hub_org_groups → core_hub_org_groups
INSERT INTO core_hub_org_groups (
  id, name, code, legal_name, tax_id, timezone, status, metadata, created_at, updated_at
)
SELECT 
  id,
  name,
  code,
  legal_name,
  tax_id,
  COALESCE(timezone, 'America/Sao_Paulo'),
  'active'::core_hub_status,
  COALESCE(metadata, '{}'::jsonb),
  COALESCE(created_at, NOW()),
  COALESCE(updated_at, NOW())
FROM hub_org_groups
ON CONFLICT (id) DO NOTHING;

-- hub_companies → core_hub_companies
INSERT INTO core_hub_companies (
  id, org_group_id, legal_name, trade_name, cnpj, code, 
  company_type, tax_regime, timezone, status, metadata, created_at, updated_at
)
SELECT 
  id,
  org_group_id,
  legal_name,
  trade_name,
  cnpj,
  code,
  COALESCE(company_type::TEXT, 'other')::core_hub_company_type,
  tax_regime,
  COALESCE(timezone, 'America/Sao_Paulo'),
  'active'::core_hub_status,
  COALESCE(metadata, '{}'::jsonb),
  COALESCE(created_at, NOW()),
  COALESCE(updated_at, NOW())
FROM hub_companies
ON CONFLICT (cnpj) DO NOTHING;

-- Continue para outras tabelas hub...
```

---

### FASE 4: VALIDAÇÃO ✅

#### Script 4.1: Comparar Contagens

```sql
-- Verificar se todos os dados foram migrados
SELECT 
  'profiles' as tabela_antiga,
  (SELECT COUNT(*) FROM profiles) as registros_antigos,
  'core_profiles' as tabela_nova,
  (SELECT COUNT(*) FROM core_profiles) as registros_novos,
  (SELECT COUNT(*) FROM profiles) = (SELECT COUNT(*) FROM core_profiles) as migrado_ok;

SELECT 
  'settings' as tabela_antiga,
  (SELECT COUNT(*) FROM settings) as registros_antigos,
  'core_settings' as tabela_nova,
  (SELECT COUNT(*) FROM core_settings) as registros_novos,
  (SELECT COUNT(*) FROM settings) = (SELECT COUNT(*) FROM core_settings) as migrado_ok;
```

**Todos devem mostrar `migrado_ok = true`!**

---

#### Script 4.2: Validar Dados Específicos

```sql
-- Validar que seu usuário principal foi migrado
SELECT 
  first_name,
  last_name,
  email,
  role::TEXT,
  status,
  is_active
FROM core_profiles
WHERE email = 'seu-email@exemplo.com'; -- SUBSTITUA!

-- Validar settings importantes
SELECT key, value, category
FROM core_settings
WHERE key IN ('app_name', 'app_version')
ORDER BY key;
```

---

### FASE 5: TRANSIÇÃO DO CÓDIGO 🔄

Após validar que os dados foram migrados corretamente, você tem 2 opções:

#### Opção A: Usar Apenas Código Novo (RECOMENDADO)
- ✅ Já está pronto! O código atual já usa `core_profiles`, `core_settings`, etc
- ✅ Apenas garanta que a migração de dados foi concluída
- ✅ Faça testes completos

#### Opção B: Período de Transição (Mais Seguro)
- Manter as duas estruturas por alguns dias
- Código usa `core_*` (novo)
- Criar triggers para sincronizar alterações
- Validar em produção
- Depois remover antigas

---

### FASE 6: LIMPEZA FINAL 🧹

#### Script 6.1: Backup das Tabelas Antigas

```sql
-- Criar backup antes de remover
CREATE TABLE profiles_backup_20251026 AS SELECT * FROM profiles;
CREATE TABLE settings_backup_20251026 AS SELECT * FROM settings;
-- ... outras tabelas
```

---

#### Script 6.2: Remover Tabelas Antigas (CUIDADO!)

```sql
-- ⚠️ EXECUTE APENAS APÓS VALIDAR TUDO!
-- ⚠️ CERTIFIQUE-SE DE TER BACKUP!

DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS settings CASCADE;
DROP TABLE IF EXISTS module_access_rules CASCADE;
DROP TABLE IF EXISTS access_levels CASCADE;
DROP TABLE IF EXISTS user_roles CASCADE;
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS hub_org_groups CASCADE;
DROP TABLE IF EXISTS hub_companies CASCADE;
DROP TABLE IF EXISTS hub_business_units CASCADE;
-- ... outras tabelas antigas

-- Remover ENUMs antigos
DROP TYPE IF EXISTS user_role CASCADE; -- sem prefixo core_
DROP TYPE IF EXISTS hub_status CASCADE;
-- ... outros types antigos

-- Remover funções antigas
DROP FUNCTION IF EXISTS is_admin() CASCADE;
DROP FUNCTION IF EXISTS has_permission(TEXT) CASCADE;
-- ... outras funções antigas
```

---

## 🎯 ORDEM DE EXECUÇÃO

```
1️⃣  Análise
    └─ SCRIPT_1_ANALISE_BANCO_ATUAL.sql
    └─ Anotar estrutura e contagens

2️⃣  Instalação
    └─ Acessar /core/installation
    └─ Instalar Sistema Base
    └─ Instalar Controle de Acesso
    └─ Instalar Multi-Tenancy

3️⃣  Migração de Dados
    └─ SCRIPT_2_MIGRAR_PROFILES.sql
    └─ SCRIPT_3_MIGRAR_SETTINGS.sql
    └─ SCRIPT_4_MIGRAR_HUB_TABLES.sql
    └─ SCRIPT_5_MIGRAR_ACCESS_CONTROL.sql

4️⃣  Validação
    └─ SCRIPT_6_VALIDAR_MIGRACAO.sql
    └─ Comparar contagens
    └─ Testar queries específicas

5️⃣  Testes
    └─ Login no sistema
    └─ Testar funcionalidades principais
    └─ Verificar permissões
    └─ Verificar empresas/grupos

6️⃣  Limpeza (Após 1-2 semanas)
    └─ SCRIPT_7_BACKUP_ANTIGAS.sql
    └─ SCRIPT_8_REMOVER_ANTIGAS.sql (CUIDADO!)
```

---

## 🛡️ SEGURANÇA E ROLLBACK

### Antes de Começar

1. ✅ **Fazer backup completo do banco**
2. ✅ **Testar em ambiente de desenvolvimento primeiro**
3. ✅ **Ter plano de rollback pronto**

### Se Algo Der Errado

```sql
-- ROLLBACK: Remover tabelas core_ e manter antigas
DROP TABLE IF EXISTS core_profiles CASCADE;
DROP TABLE IF EXISTS core_settings CASCADE;
-- ... outras core_*

-- Sistema volta a usar tabelas antigas
-- Código antigo continua funcionando
```

---

## 📝 PRÓXIMOS PASSOS

**EU VOU CRIAR PARA VOCÊ**:

1. ✅ `SCRIPT_1_ANALISE_BANCO_ATUAL.sql` - Analisar banco atual
2. ✅ `SCRIPT_2_MIGRAR_PROFILES.sql` - Migrar usuários
3. ✅ `SCRIPT_3_MIGRAR_SETTINGS.sql` - Migrar configurações
4. ✅ `SCRIPT_4_MIGRAR_HUB_TABLES.sql` - Migrar empresas/grupos
5. ✅ `SCRIPT_5_MIGRAR_ACCESS_CONTROL.sql` - Migrar controle de acesso
6. ✅ `SCRIPT_6_VALIDAR_MIGRACAO.sql` - Validar tudo
7. ✅ `SCRIPT_7_BACKUP_E_LIMPEZA.sql` - Backup e limpeza final

---

## ⏱️ CRONOGRAMA SUGERIDO

### Ambiente de Desenvolvimento
- ✅ Executar hoje mesmo
- ✅ Testar por 1-2 dias
- ✅ Validar todas as funcionalidades

### Ambiente de Produção
- ⏳ Executar após validação completa em dev
- ⏳ Escolher horário de baixo movimento
- ⏳ Ter equipe disponível para suporte
- ⏳ Manter tabelas antigas por 1-2 semanas

---

**Aguarde... Vou criar todos os scripts SQL para você agora!** 🚀


**Data**: 26/10/2025  
**Tipo**: Migração de Dados com Zero Downtime  
**Status**: 📋 PLANEJAMENTO

---

## 🎯 OBJETIVO

Migrar todos os dados do sistema atual (tabelas sem prefixo `core_`) para a nova estrutura (com prefixo `core_`), mantendo o sistema funcionando durante todo o processo.

---

## 📊 ESTRATÉGIA DE MIGRAÇÃO

### 🔹 Fase 1: ANÁLISE (15 min)
1. Identificar todas as tabelas existentes
2. Mapear estrutura atual vs nova estrutura
3. Identificar diferenças de colunas
4. Planejar transformações necessárias

### 🔹 Fase 2: PREPARAÇÃO (30 min)
1. Criar novas tabelas `core_*` (via instalador)
2. Criar views de compatibilidade
3. Testar acesso dual (antigas + novas)

### 🔹 Fase 3: MIGRAÇÃO (30 min)
1. Copiar dados das tabelas antigas → novas
2. Validar integridade dos dados
3. Verificar foreign keys
4. Testar sistema com dados migrados

### 🔹 Fase 4: TRANSIÇÃO (15 min)
1. Atualizar código para usar tabelas `core_*`
2. Testar todas as funcionalidades
3. Validar que não há erros

### 🔹 Fase 5: FINALIZAÇÃO (10 min)
1. Backup das tabelas antigas
2. Remover views de compatibilidade
3. Limpar tabelas antigas (opcional)

**Tempo Total Estimado**: ~2 horas

---

## 📋 PASSO A PASSO DETALHADO

### FASE 1: ANÁLISE 🔍

#### Script 1.1: Listar Tabelas Atuais

Execute no **Supabase SQL Editor**:

```sql
-- Listar todas as tabelas públicas atuais
SELECT 
  table_name,
  (SELECT COUNT(*) 
   FROM information_schema.columns 
   WHERE table_name = t.table_name) as total_colunas
FROM information_schema.tables t
WHERE table_schema = 'public'
AND table_type = 'BASE TABLE'
ORDER BY table_name;
```

**Anote quais tabelas você tem**. Exemplos esperados:
- `profiles` (antiga) → `core_profiles` (nova)
- `settings` (antiga) → `core_settings` (nova)
- `module_access_rules` → `core_module_access_rules`
- `access_levels` → `core_access_levels`
- `user_roles` → `core_user_roles`
- `audit_logs` → `core_audit_logs`
- `hub_org_groups` → `core_hub_org_groups`
- `hub_companies` → `core_hub_companies`
- etc...

---

#### Script 1.2: Analisar Estrutura de `profiles`

```sql
-- Ver estrutura da tabela profiles atual
SELECT 
  column_name,
  data_type,
  character_maximum_length,
  column_default,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'profiles'
ORDER BY ordinal_position;
```

**Salve este resultado** - vamos precisar para mapear os campos!

---

#### Script 1.3: Contar Registros Atuais

```sql
-- Contar quantos dados você tem em cada tabela
SELECT 
  'profiles' as tabela, 
  COUNT(*) as total_registros 
FROM profiles
UNION ALL
SELECT 
  'settings' as tabela, 
  COUNT(*) as total_registros 
FROM settings
UNION ALL
SELECT 
  'companies' as tabela, 
  COUNT(*) as total_registros 
FROM companies
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'companies');
```

**Anote esses números** - vamos validar após a migração!

---

### FASE 2: PREPARAÇÃO 🔧

#### Script 2.1: Instalar Novas Tabelas Core

**Opção A: Via UI** (Recomendado)
1. Acesse `/core/installation`
2. Instale "Sistema Base"
3. Instale "Controle de Acesso"
4. Instale "Multi-Tenancy" (se tiver empresas)

**Opção B: Via SQL Manual**
- Use os SQLs das migrations (consulte `migrations.ts`)

---

#### Script 2.2: Criar Views de Compatibilidade (TEMPORÁRIAS)

```sql
-- View para manter compatibilidade durante migração
-- Permite código antigo funcionar enquanto migra

CREATE OR REPLACE VIEW profiles_compat AS
SELECT 
  user_id,
  first_name,
  last_name,
  email,
  avatar_url,
  status,
  is_active,
  role::TEXT as access_level, -- Mapear role → access_level
  created_at,
  updated_at
FROM core_profiles;

CREATE OR REPLACE VIEW settings_compat AS
SELECT * FROM core_settings;

-- Permitir queries nas views
GRANT SELECT ON profiles_compat TO authenticated;
GRANT SELECT ON settings_compat TO authenticated;
```

---

### FASE 3: MIGRAÇÃO DE DADOS 📦

#### Script 3.1: Migrar `profiles` → `core_profiles`

```sql
-- MIGRAÇÃO: profiles → core_profiles
-- ATENÇÃO: Execute apenas UMA VEZ!

INSERT INTO core_profiles (
  user_id,
  first_name,
  last_name,
  email,
  avatar_url,
  status,
  is_active,
  approved_by,
  approved_at,
  rejection_reason,
  role,
  -- Permissões CRM
  can_access_crm,
  can_import_leads,
  can_see_all_deals,
  can_access_proposals,
  -- Permissões Marketing
  can_mass_whatsapp,
  can_mass_email,
  -- Permissões Financeiro
  can_see_financial,
  -- Permissões Criativo
  can_create_campaigns,
  can_create_copy,
  can_design_creatives,
  can_manage_traffic,
  -- Permissões Relatórios
  can_see_reports,
  created_at,
  updated_at
)
SELECT 
  -- AJUSTE OS NOMES DAS COLUNAS conforme sua tabela antiga!
  user_id,
  first_name,
  last_name,
  email,
  avatar_url,
  COALESCE(status, 'approved') as status,
  COALESCE(is_active, true) as is_active,
  approved_by,
  approved_at,
  rejection_reason,
  -- Mapear access_level (TEXT) → role (ENUM)
  CASE 
    WHEN access_level = 'superadmin' THEN 'superadmin'::core_user_role
    WHEN access_level = 'admin' THEN 'admin'::core_user_role
    WHEN access_level = 'manager' THEN 'manager'::core_user_role
    ELSE 'user'::core_user_role
  END as role,
  -- Permissões (mapeie conforme suas colunas antigas)
  COALESCE(can_access_crm, false),
  COALESCE(can_import_leads, false),
  COALESCE(can_see_all_deals, false),
  COALESCE(can_access_proposals, false),
  COALESCE(can_mass_whatsapp, false),
  COALESCE(can_mass_email, false),
  COALESCE(can_see_financial, false),
  COALESCE(can_create_campaigns, false),
  COALESCE(can_create_copy, false),
  COALESCE(can_design_creatives, false),
  COALESCE(can_manage_traffic, false),
  COALESCE(can_see_reports, false),
  COALESCE(created_at, NOW()),
  COALESCE(updated_at, NOW())
FROM profiles
ON CONFLICT (user_id) DO NOTHING;

-- Verificar quantos foram migrados
SELECT COUNT(*) as migrados FROM core_profiles;
SELECT COUNT(*) as originais FROM profiles;
```

---

#### Script 3.2: Migrar `settings` → `core_settings`

```sql
-- MIGRAÇÃO: settings → core_settings

INSERT INTO core_settings (
  key,
  value,
  description,
  category,
  is_public,
  created_at,
  updated_at
)
SELECT 
  key,
  value,
  description,
  COALESCE(category, 'general') as category,
  COALESCE(is_public, false) as is_public,
  COALESCE(created_at, NOW()),
  COALESCE(updated_at, NOW())
FROM settings
ON CONFLICT (key) DO UPDATE
SET value = EXCLUDED.value,
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    updated_at = NOW();

-- Verificar
SELECT COUNT(*) as migrados FROM core_settings;
SELECT COUNT(*) as originais FROM settings;
```

---

#### Script 3.3: Migrar Tabelas Hub (se existirem)

```sql
-- Se você tem empresas/grupos no sistema atual

-- hub_org_groups → core_hub_org_groups
INSERT INTO core_hub_org_groups (
  id, name, code, legal_name, tax_id, timezone, status, metadata, created_at, updated_at
)
SELECT 
  id,
  name,
  code,
  legal_name,
  tax_id,
  COALESCE(timezone, 'America/Sao_Paulo'),
  'active'::core_hub_status,
  COALESCE(metadata, '{}'::jsonb),
  COALESCE(created_at, NOW()),
  COALESCE(updated_at, NOW())
FROM hub_org_groups
ON CONFLICT (id) DO NOTHING;

-- hub_companies → core_hub_companies
INSERT INTO core_hub_companies (
  id, org_group_id, legal_name, trade_name, cnpj, code, 
  company_type, tax_regime, timezone, status, metadata, created_at, updated_at
)
SELECT 
  id,
  org_group_id,
  legal_name,
  trade_name,
  cnpj,
  code,
  COALESCE(company_type::TEXT, 'other')::core_hub_company_type,
  tax_regime,
  COALESCE(timezone, 'America/Sao_Paulo'),
  'active'::core_hub_status,
  COALESCE(metadata, '{}'::jsonb),
  COALESCE(created_at, NOW()),
  COALESCE(updated_at, NOW())
FROM hub_companies
ON CONFLICT (cnpj) DO NOTHING;

-- Continue para outras tabelas hub...
```

---

### FASE 4: VALIDAÇÃO ✅

#### Script 4.1: Comparar Contagens

```sql
-- Verificar se todos os dados foram migrados
SELECT 
  'profiles' as tabela_antiga,
  (SELECT COUNT(*) FROM profiles) as registros_antigos,
  'core_profiles' as tabela_nova,
  (SELECT COUNT(*) FROM core_profiles) as registros_novos,
  (SELECT COUNT(*) FROM profiles) = (SELECT COUNT(*) FROM core_profiles) as migrado_ok;

SELECT 
  'settings' as tabela_antiga,
  (SELECT COUNT(*) FROM settings) as registros_antigos,
  'core_settings' as tabela_nova,
  (SELECT COUNT(*) FROM core_settings) as registros_novos,
  (SELECT COUNT(*) FROM settings) = (SELECT COUNT(*) FROM core_settings) as migrado_ok;
```

**Todos devem mostrar `migrado_ok = true`!**

---

#### Script 4.2: Validar Dados Específicos

```sql
-- Validar que seu usuário principal foi migrado
SELECT 
  first_name,
  last_name,
  email,
  role::TEXT,
  status,
  is_active
FROM core_profiles
WHERE email = 'seu-email@exemplo.com'; -- SUBSTITUA!

-- Validar settings importantes
SELECT key, value, category
FROM core_settings
WHERE key IN ('app_name', 'app_version')
ORDER BY key;
```

---

### FASE 5: TRANSIÇÃO DO CÓDIGO 🔄

Após validar que os dados foram migrados corretamente, você tem 2 opções:

#### Opção A: Usar Apenas Código Novo (RECOMENDADO)
- ✅ Já está pronto! O código atual já usa `core_profiles`, `core_settings`, etc
- ✅ Apenas garanta que a migração de dados foi concluída
- ✅ Faça testes completos

#### Opção B: Período de Transição (Mais Seguro)
- Manter as duas estruturas por alguns dias
- Código usa `core_*` (novo)
- Criar triggers para sincronizar alterações
- Validar em produção
- Depois remover antigas

---

### FASE 6: LIMPEZA FINAL 🧹

#### Script 6.1: Backup das Tabelas Antigas

```sql
-- Criar backup antes de remover
CREATE TABLE profiles_backup_20251026 AS SELECT * FROM profiles;
CREATE TABLE settings_backup_20251026 AS SELECT * FROM settings;
-- ... outras tabelas
```

---

#### Script 6.2: Remover Tabelas Antigas (CUIDADO!)

```sql
-- ⚠️ EXECUTE APENAS APÓS VALIDAR TUDO!
-- ⚠️ CERTIFIQUE-SE DE TER BACKUP!

DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS settings CASCADE;
DROP TABLE IF EXISTS module_access_rules CASCADE;
DROP TABLE IF EXISTS access_levels CASCADE;
DROP TABLE IF EXISTS user_roles CASCADE;
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS hub_org_groups CASCADE;
DROP TABLE IF EXISTS hub_companies CASCADE;
DROP TABLE IF EXISTS hub_business_units CASCADE;
-- ... outras tabelas antigas

-- Remover ENUMs antigos
DROP TYPE IF EXISTS user_role CASCADE; -- sem prefixo core_
DROP TYPE IF EXISTS hub_status CASCADE;
-- ... outros types antigos

-- Remover funções antigas
DROP FUNCTION IF EXISTS is_admin() CASCADE;
DROP FUNCTION IF EXISTS has_permission(TEXT) CASCADE;
-- ... outras funções antigas
```

---

## 🎯 ORDEM DE EXECUÇÃO

```
1️⃣  Análise
    └─ SCRIPT_1_ANALISE_BANCO_ATUAL.sql
    └─ Anotar estrutura e contagens

2️⃣  Instalação
    └─ Acessar /core/installation
    └─ Instalar Sistema Base
    └─ Instalar Controle de Acesso
    └─ Instalar Multi-Tenancy

3️⃣  Migração de Dados
    └─ SCRIPT_2_MIGRAR_PROFILES.sql
    └─ SCRIPT_3_MIGRAR_SETTINGS.sql
    └─ SCRIPT_4_MIGRAR_HUB_TABLES.sql
    └─ SCRIPT_5_MIGRAR_ACCESS_CONTROL.sql

4️⃣  Validação
    └─ SCRIPT_6_VALIDAR_MIGRACAO.sql
    └─ Comparar contagens
    └─ Testar queries específicas

5️⃣  Testes
    └─ Login no sistema
    └─ Testar funcionalidades principais
    └─ Verificar permissões
    └─ Verificar empresas/grupos

6️⃣  Limpeza (Após 1-2 semanas)
    └─ SCRIPT_7_BACKUP_ANTIGAS.sql
    └─ SCRIPT_8_REMOVER_ANTIGAS.sql (CUIDADO!)
```

---

## 🛡️ SEGURANÇA E ROLLBACK

### Antes de Começar

1. ✅ **Fazer backup completo do banco**
2. ✅ **Testar em ambiente de desenvolvimento primeiro**
3. ✅ **Ter plano de rollback pronto**

### Se Algo Der Errado

```sql
-- ROLLBACK: Remover tabelas core_ e manter antigas
DROP TABLE IF EXISTS core_profiles CASCADE;
DROP TABLE IF EXISTS core_settings CASCADE;
-- ... outras core_*

-- Sistema volta a usar tabelas antigas
-- Código antigo continua funcionando
```

---

## 📝 PRÓXIMOS PASSOS

**EU VOU CRIAR PARA VOCÊ**:

1. ✅ `SCRIPT_1_ANALISE_BANCO_ATUAL.sql` - Analisar banco atual
2. ✅ `SCRIPT_2_MIGRAR_PROFILES.sql` - Migrar usuários
3. ✅ `SCRIPT_3_MIGRAR_SETTINGS.sql` - Migrar configurações
4. ✅ `SCRIPT_4_MIGRAR_HUB_TABLES.sql` - Migrar empresas/grupos
5. ✅ `SCRIPT_5_MIGRAR_ACCESS_CONTROL.sql` - Migrar controle de acesso
6. ✅ `SCRIPT_6_VALIDAR_MIGRACAO.sql` - Validar tudo
7. ✅ `SCRIPT_7_BACKUP_E_LIMPEZA.sql` - Backup e limpeza final

---

## ⏱️ CRONOGRAMA SUGERIDO

### Ambiente de Desenvolvimento
- ✅ Executar hoje mesmo
- ✅ Testar por 1-2 dias
- ✅ Validar todas as funcionalidades

### Ambiente de Produção
- ⏳ Executar após validação completa em dev
- ⏳ Escolher horário de baixo movimento
- ⏳ Ter equipe disponível para suporte
- ⏳ Manter tabelas antigas por 1-2 semanas

---

**Aguarde... Vou criar todos os scripts SQL para você agora!** 🚀



































