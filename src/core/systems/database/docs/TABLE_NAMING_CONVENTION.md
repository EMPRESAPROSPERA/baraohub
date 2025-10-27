# 📋 Convenção de Nomenclatura de Tabelas - Baron Hub

## 🎯 Visão Geral

Este documento define a **convenção padronizada** para nomenclatura de tabelas no sistema Baron Hub, garantindo **organização**, **clareza** e **escalabilidade**.

---

## 🏗️ Convenção de Nomenclatura

### **Hierarquia de Prefixos**

```
core_*               → Tabelas fundamentais do sistema
core_hub_*           → Multi-tenancy (empresas, grupos, unidades)
mod_[área]_[módulo]  → Módulos de negócio
```

### **Formato Padrão para Módulos**

```
mod_[área]_[módulo]_[entidade]
```

### **Componentes**

| Prefixo | Descrição | Exemplos |
|---------|-----------|----------|
| **core_*** | Tabelas fundamentais | `core_profiles`, `core_settings`, `core_access_levels` |
| **core_hub_*** | Multi-tenancy | `core_hub_companies`, `core_hub_groups`, `core_hub_business_units` |
| **mod_*** | Prefixo de módulo de negócio | Sempre usado para módulos customizados |

**Para módulos (mod_):**

| Componente | Descrição | Exemplos |
|------------|-----------|----------|
| **Área** | Área de negócio principal | `comercial`, `financeiro`, `rh`, `marketing` |
| **Módulo** | Submódulo específico | `crm`, `atendimento`, `ads`, `selecao` |
| **Entidade** | Nome da entidade de dados | `funnels`, `deals`, `conversations`, `candidates` |

---

## 📚 Exemplos Práticos

### **Core - Tabelas Fundamentais**

| Tabela | Descrição |
|--------|-----------|
| `core_profiles` | Perfis de usuário |
| `core_settings` | Configurações do sistema |
| `core_access_levels` | Níveis de acesso |
| `core_user_roles` | Papéis de usuário |
| `core_module_access_rules` | Regras de acesso a módulos |
| `core_audit_logs` | Logs de auditoria |

### **Core Hub - Multi-Tenancy**

| Tabela | Descrição |
|--------|-----------|
| `core_hub_companies` | Empresas |
| `core_hub_org_groups` | Grupos organizacionais |
| `core_hub_business_units` | Unidades de negócio |
| `core_hub_company_types` | Tipos de empresa |
| `core_hub_scope_sets` | Conjuntos de escopo |
| `core_hub_scope_set_members` | Membros de escopo |
| `core_hub_module_resource_scopes` | Escopos de recursos por módulo |
| `core_hub_module_tenant_configs` | Configurações por tenant |

### **Módulos - Comercial**

| Módulo | Tabela | Descrição |
|--------|--------|-----------|
| CRM | `mod_comercial_crm_funnels` | Funis de vendas |
| CRM | `mod_comercial_crm_funnel_stages` | Etapas dos funis |
| CRM | `mod_comercial_crm_deals` | Negócios/oportunidades |
| CRM | `mod_comercial_crm_companies` | Empresas clientes |
| CRM | `mod_comercial_crm_activity_log` | Histórico de atividades |
| Atendimento | `mod_comercial_atendimento_conversations` | Conversas |
| Atendimento | `mod_comercial_atendimento_messages` | Mensagens |
| Atendimento | `mod_comercial_atendimento_contacts` | Contatos |
| Vendas | `mod_comercial_vendas_orders` | Pedidos de venda |
| Vendas | `mod_comercial_vendas_proposals` | Propostas comerciais |

### **Módulos - Financeiro**

| Módulo | Tabela | Descrição |
|--------|--------|-----------|
| Core | `mod_financeiro_core_cash_entries` | Lançamentos de caixa |
| Core | `mod_financeiro_core_chart_of_accounts` | Plano de contas |
| Core | `mod_financeiro_core_cost_centers` | Centros de custo |
| Core | `mod_financeiro_core_bank_accounts` | Contas bancárias |
| Contas a Pagar | `mod_financeiro_contas_pagar_bills` | Contas a pagar |
| Contas a Receber | `mod_financeiro_contas_receber_invoices` | Faturas |

### **Módulos - Recursos Humanos**

| Módulo | Tabela | Descrição |
|--------|--------|-----------|
| Seleção | `mod_rh_selecao_candidates` | Candidatos |
| Seleção | `mod_rh_selecao_interviews` | Entrevistas |
| Seleção | `mod_rh_selecao_evaluations` | Avaliações |
| Ponto | `mod_rh_ponto_time_tracking` | Registro de ponto |
| Ponto | `mod_rh_ponto_overtime` | Horas extras |
| Folha | `mod_rh_folha_employees` | Funcionários |
| Folha | `mod_rh_folha_payroll` | Folha de pagamento |

### **Módulos - Marketing**

| Módulo | Tabela | Descrição |
|--------|--------|-----------|
| Ads | `mod_marketing_ads_campaigns` | Campanhas de anúncios |
| Ads | `mod_marketing_ads_ad_sets` | Conjuntos de anúncios |
| Ads | `mod_marketing_ads_ads` | Anúncios individuais |
| Ads | `mod_marketing_ads_integrations` | Integrações (Meta/Google) |
| Content | `mod_marketing_content_posts` | Posts de conteúdo |
| Content | `mod_marketing_content_creatives` | Criativos/artes |
| Email | `mod_marketing_email_campaigns` | Campanhas de email |
| Tracking | `mod_marketing_tracking_events` | Eventos de rastreamento |

### **Módulos - Produção**

| Módulo | Tabela | Descrição |
|--------|--------|-----------|
| Ordens | `mod_producao_ordens_production_orders` | Ordens de produção |
| Ordens | `mod_producao_ordens_history` | Histórico |
| Qualidade | `mod_producao_qualidade_quality_checks` | Controles de qualidade |
| Qualidade | `mod_producao_qualidade_defects` | Defeitos encontrados |

### **Módulos - Estoque**

| Módulo | Tabela | Descrição |
|--------|--------|-----------|
| Core | `mod_estoque_core_products` | Produtos |
| Core | `mod_estoque_core_categories` | Categorias |
| Movimentos | `mod_estoque_movimentos_movements` | Movimentações |
| Inventário | `mod_estoque_inventario_stock_levels` | Níveis de estoque |

---

## 🌐 Campos Obrigatórios para Multi-Tenancy

Toda tabela **principal** de módulo DEVE incluir campos de escopo:

```sql
-- Campos de escopo multi-tenant
scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
is_global BOOLEAN DEFAULT true,
effective_scope hub_tenant_scope DEFAULT 'global',

-- Índice para performance
CREATE INDEX idx_[tabela]_scope ON [tabela](scope_set_id) 
  WHERE scope_set_id IS NOT NULL;
```

### **Tipos de Escopo**

| Tipo | Descrição | Exemplo |
|------|-----------|---------|
| `global` | Visível para todas empresas | Funil corporativo padrão |
| `per_company` | Apenas uma empresa | WhatsApp Instance da Empresa A |
| `per_unit` | Apenas uma unidade | Campanha da Filial SP |
| `hybrid` | Combinação customizada | Grupo Madeiras + Consórcios |

### **Exemplo Completo**

```sql
CREATE TABLE mod_comercial_crm_funnels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  
  -- ✅ Campos de escopo (obrigatórios)
  scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  is_global BOOLEAN DEFAULT true,
  effective_scope hub_tenant_scope DEFAULT 'global',
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índice de escopo
CREATE INDEX idx_mod_comercial_crm_funnels_scope 
  ON mod_comercial_crm_funnels(scope_set_id) 
  WHERE scope_set_id IS NOT NULL;
```

**Documentação completa:** `docs/MULTI_TENANCY_SCOPES.md`

---

## 💻 Como Usar no Código

### **1. Importar o Helper**

```typescript
import {
  getTableName,
  getTableNameInfo,
  getTableNames,
  type ModuleNamingConfig
} from '@/core/systems/database/helpers/tableNaming';
```

### **2. Definir Configuração do Módulo**

```typescript
// src/modules/comercial/crm/database/config.ts

const CRM_CONFIG: ModuleNamingConfig = {
  area: 'comercial',
  module: 'crm'
};

// Gerar nomes de tabelas
const tables = getTableNames(CRM_CONFIG, [
  'funnels',
  'funnel_stages',
  'deals',
  'companies',
  'activity_log'
]);

// Resultado:
// [
//   'comercial_crm_funnels',
//   'comercial_crm_funnel_stages',
//   'comercial_crm_deals',
//   'comercial_crm_companies',
//   'comercial_crm_activity_log'
// ]
```

### **3. Usar em Migrations**

```typescript
// src/modules/comercial/crm/database/config.ts

import {
  getTableName,
  getIndexName,
  getConstraintName,
  type ModuleNamingConfig
} from '@/core/systems/database/helpers/tableNaming';

const CRM_CONFIG: ModuleNamingConfig = {
  area: 'comercial',
  module: 'crm'
};

export const crmDatabaseConfig: DatabaseConfig = {
  description: 'CRM - Gestão de funis, negócios e empresas',
  
  // ✅ Usar helper para gerar nomes (gera automaticamente com mod_)
  tables: [
    getTableName(CRM_CONFIG, 'funnels'),           // → mod_comercial_crm_funnels
    getTableName(CRM_CONFIG, 'funnel_stages'),     // → mod_comercial_crm_funnel_stages
    getTableName(CRM_CONFIG, 'deals'),             // → mod_comercial_crm_deals
    getTableName(CRM_CONFIG, 'companies'),         // → mod_comercial_crm_companies
    getTableName(CRM_CONFIG, 'activity_log')       // → mod_comercial_crm_activity_log
  ],
  
  migrations: [...]
};
```

### **4. Migration SQL com Prefixos**

```sql
-- src/modules/comercial/crm/migrations/001_schema.sql

-- ==========================================
-- COMERCIAL / CRM - Schema Principal
-- ==========================================

-- Tabela: mod_comercial_crm_funnels
CREATE TABLE IF NOT EXISTS mod_comercial_crm_funnels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  type TEXT DEFAULT 'individual',
  color TEXT DEFAULT '#A48CF0',
  user_id UUID NOT NULL REFERENCES auth.users(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices com prefixo
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_funnels_user_id 
  ON mod_comercial_crm_funnels(user_id);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_funnels_is_active 
  ON mod_comercial_crm_funnels(is_active);

-- Comentários
COMMENT ON TABLE mod_comercial_crm_funnels IS 'CRM - Funis de vendas';

-- ==========================================
-- Tabela: mod_comercial_crm_funnel_stages
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_crm_funnel_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  funnel_id UUID NOT NULL REFERENCES mod_comercial_crm_funnels(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 1,
  color TEXT DEFAULT '#A48CF0',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(funnel_id, position)
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_funnel_stages_funnel_id 
  ON mod_comercial_crm_funnel_stages(funnel_id);

-- ==========================================
-- Tabela: mod_comercial_crm_deals
-- ==========================================

CREATE TABLE IF NOT EXISTS mod_comercial_crm_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  funnel_id UUID NOT NULL REFERENCES mod_comercial_crm_funnels(id),
  stage_id UUID NOT NULL REFERENCES mod_comercial_crm_funnel_stages(id),
  company_id UUID REFERENCES mod_comercial_crm_companies(id),
  title TEXT NOT NULL,
  value NUMERIC(15,2),
  status TEXT DEFAULT 'open',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_deals_funnel_id 
  ON mod_comercial_crm_deals(funnel_id);
  
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_deals_stage_id 
  ON mod_comercial_crm_deals(stage_id);

-- Foreign Key nomeada
ALTER TABLE mod_comercial_crm_deals 
  ADD CONSTRAINT fk_mod_comercial_crm_deals_funnel_id 
  FOREIGN KEY (funnel_id) REFERENCES mod_comercial_crm_funnels(id);
```

---

## 🔄 Migrando Tabelas Existentes

### **Opção 1: Criar Novas + Migrar Dados**

```sql
-- 1. Criar nova tabela com prefixo
CREATE TABLE mod_comercial_crm_funnels (LIKE funnels INCLUDING ALL);

-- 2. Copiar dados
INSERT INTO mod_comercial_crm_funnels SELECT * FROM funnels;

-- 3. Atualizar foreign keys
ALTER TABLE mod_comercial_crm_deals 
  DROP CONSTRAINT deals_funnel_id_fkey;

ALTER TABLE mod_comercial_crm_deals 
  ADD CONSTRAINT fk_mod_comercial_crm_deals_funnel_id 
  FOREIGN KEY (funnel_id) REFERENCES mod_comercial_crm_funnels(id);

-- 4. Dropar tabela antiga (após validação)
-- DROP TABLE funnels;
```

### **Opção 2: Renomear Tabelas**

```sql
-- Renomear tabelas
ALTER TABLE funnels RENAME TO mod_comercial_crm_funnels;
ALTER TABLE funnel_stages RENAME TO mod_comercial_crm_funnel_stages;
ALTER TABLE deals RENAME TO mod_comercial_crm_deals;

-- Renomear índices
ALTER INDEX idx_funnels_user_id 
  RENAME TO idx_mod_comercial_crm_funnels_user_id;

-- Renomear constraints
ALTER TABLE mod_comercial_crm_deals 
  RENAME CONSTRAINT deals_funnel_id_fkey 
  TO fk_mod_comercial_crm_deals_funnel_id;
```

---

## ✅ Checklist de Implementação

Para cada novo módulo com banco de dados:

- [ ] Definir `ModuleNamingConfig` (área + módulo)
- [ ] Usar `getTableNames()` para gerar lista de tabelas
- [ ] Nomear todas as tabelas com prefixo completo
- [ ] Nomear índices: `idx_[tabela]_[coluna]`
- [ ] Nomear FKs: `fk_[tabela]_[coluna]`
- [ ] Nomear UKs: `uk_[tabela]_[colunas]`
- [ ] Nomear CHECKs: `ck_[tabela]_[nome]`
- [ ] Adicionar comentários nas tabelas
- [ ] Documentar relacionamentos
- [ ] Atualizar `database/config.ts`

---

## 🎯 Benefícios

### **1. Organização**
- ✅ Estrutura clara por área e módulo
- ✅ Fácil identificação de propriedade
- ✅ Agrupamento lógico no banco

### **2. Escalabilidade**
- ✅ Suporta crescimento de módulos
- ✅ Evita conflitos de nomes
- ✅ Facilita refatoração

### **3. Manutenção**
- ✅ Código autodocumentado
- ✅ Queries mais legíveis
- ✅ Debugging facilitado

### **4. Performance**
- ✅ Índices bem nomeados
- ✅ Constraints rastreáveis
- ✅ Otimização por módulo

---

## 🚫 Anti-Padrões (Evite)

### ❌ **Nomes Genéricos**

```sql
-- ❌ ERRADO
CREATE TABLE funnels (...);
CREATE TABLE deals (...);
CREATE TABLE messages (...);

-- ✅ CORRETO
CREATE TABLE mod_comercial_crm_funnels (...);
CREATE TABLE mod_comercial_crm_deals (...);
CREATE TABLE mod_comercial_atendimento_messages (...);
```

### ❌ **Prefixos Inconsistentes**

```sql
-- ❌ ERRADO (prefixos diferentes)
CREATE TABLE crm_funnels (...);
CREATE TABLE funnel_stages (...);  -- Falta prefixo!
CREATE TABLE mod_comercial_deals (...);  -- Falta módulo!

-- ✅ CORRETO (todos têm prefixo completo e consistente)
CREATE TABLE mod_comercial_crm_funnels (...);
CREATE TABLE mod_comercial_crm_funnel_stages (...);
CREATE TABLE mod_comercial_crm_deals (...);
```

### ❌ **Índices Mal Nomeados**

```sql
-- ❌ ERRADO
CREATE INDEX funnel_idx ON mod_comercial_crm_funnels(user_id);
CREATE INDEX idx1 ON mod_comercial_crm_deals(status);

-- ✅ CORRETO
CREATE INDEX idx_mod_comercial_crm_funnels_user_id 
  ON mod_comercial_crm_funnels(user_id);
  
CREATE INDEX idx_mod_comercial_crm_deals_status 
  ON mod_comercial_crm_deals(status);
```

---

## 📖 Referências

- **Helper de Nomenclatura:** `src/core/systems/database/helpers/tableNaming.ts`
- **Template de Módulo:** `src/modules/__template__/`
- **Exemplos:** `EXAMPLES` no helper
- **Documentação:** Este arquivo

---

## 🤝 Contribuindo

Ao adicionar um novo módulo:

1. Siga esta convenção **rigorosamente**
2. Use os helpers fornecidos
3. Documente suas tabelas
4. Adicione exemplos se necessário

**Dúvidas?** Consulte os exemplos ou abra uma issue.

---

**Última Atualização:** 2025-10-28  
**Versão:** 1.0.0  
**Autor:** Baron Hub Team

