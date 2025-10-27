# 🚀 Guia Completo de Migração Multi-Tenant

**Data:** 27/10/2025  
**Status:** Em Andamento  
**Objetivo:** Migrar TODO o sistema para o novo paradigma multi-tenant (core_hub_companies)

---

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Arquitetura Antiga vs Nova](#arquitetura-antiga-vs-nova)
3. [Passo a Passo da Migração](#passo-a-passo-da-migração)
4. [Migrations Disponíveis](#migrations-disponíveis)
5. [Adaptação de Código React](#adaptação-de-código-react)
6. [Testes e Validação](#testes-e-validação)
7. [Troubleshooting](#troubleshooting)

---

## 🎯 Visão Geral

### Por que migrar?

O sistema atual usa um modelo **single-tenant simplificado**:
```
profiles.company_id → companies (1 empresa por usuário)
```

O novo modelo é **multi-tenant completo**:
```
core_hub_org_groups (Grupo/Holding)
  └─ core_hub_companies (Empresas)
      └─ core_hub_business_units (Filiais/Unidades)
```

**Benefícios:**
- ✅ Suporte a holdings com múltiplas empresas
- ✅ Usuários podem acessar várias empresas
- ✅ Controle granular por unidade de negócio
- ✅ Segregação de dados por scope (compartilhado/isolado)

---

## 🏗️ Arquitetura Antiga vs Nova

### **ANTES** (Modelo Antigo):

```sql
-- Tabela profiles (deprecated)
CREATE TABLE profiles (
  user_id UUID PRIMARY KEY,
  company_id UUID REFERENCES companies(id),  -- ❌ 1 empresa fixa
  role TEXT,
  ...
);

-- Dados transacionais
CREATE TABLE sales (
  id UUID PRIMARY KEY,
  company_id UUID REFERENCES companies(id),  -- ❌ Modelo antigo
  ...
);
```

### **DEPOIS** (Novo Modelo):

```sql
-- Tabela core_profiles (novo)
CREATE TABLE core_profiles (
  user_id UUID PRIMARY KEY,
  -- ✅ SEM company_id fixo!
  role core_user_role,
  ...
);

-- Sistema multi-tenant
CREATE TABLE core_hub_companies (
  id UUID PRIMARY KEY,
  org_group_id UUID REFERENCES core_hub_org_groups(id),
  ...
);

-- Dados transacionais adaptados
CREATE TABLE sales (
  id UUID PRIMARY KEY,
  company_id UUID,                    -- ⚠️ Mantido para retrocompatibilidade
  hub_company_id UUID REFERENCES core_hub_companies(id),  -- ✅ NOVO
  hub_unit_id UUID REFERENCES core_hub_business_units(id), -- ✅ NOVO
  ...
);
```

---

## 📝 Passo a Passo da Migração

### **PASSO 1: Executar Migrations do Banco** ✅

#### 1.1. Migration 007: Hub Multi-Tenancy (Base)
Cria as tabelas principais (`core_hub_*`).

```sql
-- Já incluída no sistema de instalação
Migration 007: Hub Multi-Tenancy
```

#### 1.2. Migration 011: Master Multi-Tenant (Crítica!)
Adiciona campos `hub_company_id` e `hub_unit_id` a TODAS as tabelas transacionais.

```sql
-- Execução via UI: /configuracoes/instalacao
Migration 011: Master Multi-Tenant Migration
```

**O que essa migration faz:**
- ✅ Adiciona `hub_company_id` e `hub_unit_id` a **29 tabelas**
- ✅ Cria índices para performance
- ✅ Cria função `migrate_company_to_hub()` para migrar dados
- ✅ Mantém `company_id` antiga para retrocompatibilidade

#### 1.3. Migration 010: Fix Dashboard RPC
Atualiza a função RPC `get_dashboard_metrics()` para usar `core_hub_companies`.

```sql
Migration 010: Fix Dashboard RPC Multi-Tenant
```

---

### **PASSO 2: Popular Empresas no Novo Modelo** 🏢

#### 2.1. Verificar Empresas Antigas

```sql
-- Ver empresas no modelo antigo
SELECT id, name, code FROM companies;
```

#### 2.2. Popular `core_hub_companies`

**Opção A: Via UI** (Recomendado)
1. Ir para `/configuracoes/empresas`
2. Criar grupo econômico (se não existir)
3. Adicionar empresas manualmente

**Opção B: Via SQL** (Para migração em massa)

```sql
-- Criar grupo econômico
INSERT INTO core_hub_org_groups (name, code, legal_name, status) 
VALUES ('Grupo Barão', 'BARAO', 'Grupo Barão Ltda', 'active')
RETURNING id;

-- Copiar empresas antigas para novo modelo
-- (SUBSTITUA o UUID do org_group_id pelo retornado acima)
INSERT INTO core_hub_companies (
  org_group_id, 
  legal_name, 
  trade_name, 
  code, 
  company_type, 
  status
)
SELECT 
  '<UUID_DO_GRUPO>'::UUID as org_group_id,
  name as legal_name,
  name as trade_name,
  code,
  'OUTROS' as company_type,
  'active' as status
FROM companies;
```

---

### **PASSO 3: Migrar Dados Transacionais** 📊

Use a função `migrate_company_to_hub()` para migrar dados de cada empresa.

#### 3.1. Mapear IDs

```sql
-- Ver mapeamento: empresa antiga → empresa nova
SELECT 
  c_old.id as old_company_id,
  c_old.name as old_name,
  c_new.id as new_hub_company_id,
  c_new.trade_name as new_name
FROM companies c_old
LEFT JOIN core_hub_companies c_new ON c_new.code = c_old.code;
```

#### 3.2. Executar Migração

```sql
-- Para cada empresa, executar:
SELECT * FROM migrate_company_to_hub(
  '<OLD_COMPANY_ID>'::UUID,      -- ID da tabela "companies" antiga
  '<NEW_HUB_COMPANY_ID>'::UUID,  -- ID da tabela "core_hub_companies" nova
  NULL                            -- hub_unit_id (opcional)
);
```

**Resultado esperado:**
```
table_name         | rows_updated | success | error_message
-------------------+--------------+---------+---------------
sales              | 1542         | true    | null
orders             | 892          | true    | null
customer_interactions | 3210      | true    | null
...
```

#### 3.3. Validar Migração

```sql
-- Verificar se dados foram migrados
SELECT 
  COUNT(*) FILTER (WHERE hub_company_id IS NOT NULL) as migrados,
  COUNT(*) FILTER (WHERE hub_company_id IS NULL) as nao_migrados
FROM sales;
```

---

### **PASSO 4: Adaptar Código React** ⚛️

#### 4.1. Trocar Hook de Company Scope

**ANTES:**
```typescript
const { data: company } = useUserCompany();
const companyId = company?.companyId; // ❌ Modelo antigo
```

**DEPOIS:**
```typescript
const { data: companyScope } = useCompanyScope();
const companyId = companyScope?.companyId; // ✅ Novo modelo
```

#### 4.2. Usar Hook Multi-Tenant em Queries

**ANTES:**
```typescript
const { data } = useQuery({
  queryFn: async () => {
    const { data } = await supabase
      .from('sales')
      .select('*')
      .eq('company_id', companyId);  // ❌ Campo antigo
    return data;
  }
});
```

**DEPOIS (Opção 1: Helper Manual):**
```typescript
const { data } = useQuery({
  queryFn: async () => {
    const { data } = await supabase
      .from('sales')
      .select('*')
      .eq('hub_company_id', companyId);  // ✅ Campo novo
    return data;
  }
});
```

**DEPOIS (Opção 2: Hook Universal - Recomendado):**
```typescript
import { useMultiTenantQuery } from '@/hooks/useMultiTenantQuery';

const { data } = useQuery({
  queryFn: async () => {
    const query = useMultiTenantQuery(
      supabase.from('sales').select('*')
    ); // ✅ Filtro automático
    
    const { data } = await query;
    return data;
  }
});
```

#### 4.3. Exemplo Completo: Adaptar Hook Existente

**Arquivo:** `src/hooks/useSalesMetrics.ts`

**ANTES:**
```typescript
export const useSalesMetrics = (companyId: string | null) => {
  return useQuery({
    queryKey: ['sales-metrics', companyId],
    queryFn: async () => {
      const { data } = await supabase
        .from('sales')
        .select('*')
        .eq('company_id', companyId);  // ❌
      return data;
    },
    enabled: !!companyId
  });
};
```

**DEPOIS:**
```typescript
import { withCompanyFilter } from '@/hooks/useMultiTenantQuery';

export const useSalesMetrics = (companyId: string | null) => {
  return useQuery({
    queryKey: ['sales-metrics', companyId],
    queryFn: async () => {
      const query = withCompanyFilter(
        supabase.from('sales').select('*'),
        companyId,
        { useNewModel: true }  // ✅ Usa hub_company_id
      );
      
      const { data } = await query;
      return data;
    },
    enabled: !!companyId
  });
};
```

---

## 🧪 Testes e Validação

### Checklist de Testes

- [ ] **Dashboard carrega métricas corretas para cada empresa**
  - Alternar entre "Barão das Madeiras" e "Barão Móveis"
  - Verificar se valores mudam

- [ ] **Queries retornam apenas dados da empresa selecionada**
  ```sql
  -- Testar manualmente
  SELECT * FROM sales WHERE hub_company_id = '<COMPANY_ID>';
  ```

- [ ] **RLS Policies funcionam corretamente**
  - Usuário comum vê apenas sua empresa
  - SuperAdmin vê todas as empresas

- [ ] **MCP Supabase está integrado**
  - Executar `mcp_supabase-barao-hub_list_tables`
  - Ver se `core_hub_companies` aparece

- [ ] **Módulos principais funcionam**
  - [ ] Dashboard
  - [ ] Comercial (CRM, Vendas)
  - [ ] Financeiro
  - [ ] Marketing
  - [ ] Produção

---

## 🔧 Troubleshooting

### Problema: "company_id is required"

**Causa:** Hook/query ainda usa modelo antigo.

**Solução:**
```typescript
// Trocar
.eq('company_id', companyId)

// Por
.eq('hub_company_id', companyId)
```

---

### Problema: "No rows returned" após migração

**Causa:** Dados não foram migrados ou `hub_company_id` está NULL.

**Diagnóstico:**
```sql
SELECT COUNT(*) FROM sales WHERE hub_company_id IS NULL;
```

**Solução:** Executar `migrate_company_to_hub()` novamente.

---

### Problema: Dashboard mostra zeros

**Causas possíveis:**
1. ❌ Migration 010 não foi executada
2. ❌ `hub_company_id` não está populado
3. ❌ RPC `get_dashboard_metrics()` usa tabela errada

**Solução:**
```sql
-- 1. Verificar se RPC existe e está correto
SELECT proname, prosrc 
FROM pg_proc 
WHERE proname = 'get_dashboard_metrics';

-- 2. Verificar dados
SELECT hub_company_id, COUNT(*) 
FROM sales 
GROUP BY hub_company_id;
```

---

## 📊 Status da Migração

### Migrations Implementadas

| ID  | Nome                          | Status | Descrição |
|-----|-------------------------------|--------|-----------|
| 007 | Hub Multi-Tenancy             | ✅ OK  | Estrutura base |
| 009 | CNPJ e Tipos                  | ✅ OK  | Campos extras |
| 010 | Fix Dashboard RPC             | ✅ OK  | RPC adaptado |
| 011 | Master Multi-Tenant Migration | ⏳ Pendente | Adiciona campos a todas as tabelas |

### Hooks Adaptados

| Hook                          | Status |
|-------------------------------|--------|
| `useCompanyScope`             | ✅ OK  |
| `useUserPermissions`          | ✅ OK  |
| `useDashboardMetrics`         | ✅ OK  |
| `useUserProfile`              | ✅ OK  |
| `useModuleKPIs`               | ⏳ Pendente |
| `useSalesMetrics`             | ⏳ Pendente |
| `useMarketingCampaigns`       | ⏳ Pendente |
| ... (81 arquivos total)       | ⏳ Pendente |

---

## 📞 Próximos Passos

1. **Executar Migration 011 (Master)**
   - Ir para `/configuracoes/instalacao`
   - Clicar em "Executar Migration 011"

2. **Popular Empresas**
   - Ir para `/configuracoes/empresas`
   - Criar grupo e empresas (se necessário)

3. **Migrar Dados**
   - Via Supabase SQL Editor ou MCP
   - Executar `migrate_company_to_hub()` para cada empresa

4. **Adaptar Hooks Gradualmente**
   - Começar pelos mais usados (Dashboard, Comercial)
   - Testar cada módulo após adaptação

5. **Validar com MCP**
   - Usar ferramentas MCP Supabase para verificar estrutura
   - Executar queries de teste

---

**Fim do Guia** 🎉


