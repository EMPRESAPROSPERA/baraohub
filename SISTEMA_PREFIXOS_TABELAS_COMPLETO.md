# ✅ Sistema de Prefixos de Tabelas - Implementado

## 🎯 Objetivo

Implementar um **sistema padronizado de nomenclatura de tabelas** para o instalador de módulos, seguindo a hierarquia:

```
core_*              → Tabelas fundamentais (profiles, settings)
core_hub_*          → Multi-tenancy (companies, groups, units)
mod_[área]_[módulo] → Módulos de negócio
```

---

## 📦 Arquivos Criados

### **1. Helper de Nomenclatura**
📁 `src/core/systems/database/helpers/tableNaming.ts`

**Funções principais:**
- `getTableName(config, entity)` → Gera nome com prefixo `mod_`
- `getTableNames(config, entities)` → Gera lista de nomes
- `getTableNameInfo(config, entity)` → Info detalhada
- `parseTableName(tableName)` → Extrai partes
- `getIndexName(tableName, column)` → Nome de índice
- `getConstraintName(tableName, type, name)` → Nome de constraint
- `isValidTableName(tableName)` → Valida nomenclatura
- `validateAndSuggest(tableName)` → Valida e sugere correções

**Exemplo de uso:**
```typescript
import { getTableName, type ModuleNamingConfig } from '@/core/systems/database/helpers/tableNaming';

const CRM_CONFIG: ModuleNamingConfig = {
  area: 'comercial',
  module: 'crm'
};

const tableName = getTableName(CRM_CONFIG, 'funnels');
// Retorna: 'mod_comercial_crm_funnels'
```

### **2. Documentação Completa**
📁 `src/core/systems/database/docs/TABLE_NAMING_CONVENTION.md`

**Conteúdo:**
- ✅ Convenção de nomenclatura
- ✅ Exemplos práticos por módulo
- ✅ Como usar no código
- ✅ Migrations SQL com prefixos
- ✅ Guia de migração de tabelas existentes
- ✅ Checklist de implementação
- ✅ Anti-padrões (o que evitar)

### **3. Hierarquia Visual**
📁 `src/core/systems/database/docs/HIERARQUIA_TABELAS.md`

**Conteúdo:**
- ✅ Árvore completa da hierarquia
- ✅ 3 níveis: Core → Hub → Módulos
- ✅ Relacionamentos entre níveis
- ✅ Regras de nomenclatura
- ✅ Checklists de validação
- ✅ Benefícios da hierarquia

---

## 🏗️ Hierarquia Implementada

### **Nível 1: Core** (`core_*`)

Tabelas fundamentais do sistema:
- `core_profiles`
- `core_settings`
- `core_access_levels`
- `core_user_roles`
- `core_module_access_rules`
- `core_audit_logs`

### **Nível 2: Core Hub** (`core_hub_*`)

Multi-tenancy (já existente no banco):
- `core_hub_companies`
- `core_hub_org_groups`
- `core_hub_business_units`
- `core_hub_company_types`
- `core_hub_scope_sets`
- `core_hub_scope_set_members`
- `core_hub_module_resource_scopes`
- `core_hub_module_tenant_configs`

### **Nível 3: Módulos** (`mod_*`)

Módulos de negócio seguem:
```
mod_[área]_[módulo]_[entidade]
```

**Exemplos:**

**Comercial:**
- `mod_comercial_crm_funnels`
- `mod_comercial_crm_funnel_stages`
- `mod_comercial_crm_deals`
- `mod_comercial_atendimento_conversations`
- `mod_comercial_atendimento_messages`

**Financeiro:**
- `mod_financeiro_core_cash_entries`
- `mod_financeiro_core_chart_of_accounts`
- `mod_financeiro_core_cost_centers`
- `mod_financeiro_core_bank_accounts`

**RH:**
- `mod_rh_selecao_candidates`
- `mod_rh_selecao_interviews`
- `mod_rh_ponto_time_tracking`
- `mod_rh_folha_employees`

**Marketing:**
- `mod_marketing_ads_campaigns`
- `mod_marketing_ads_integrations`
- `mod_marketing_content_posts`
- `mod_marketing_tracking_events`

**Produção:**
- `mod_producao_ordens_production_orders`
- `mod_producao_qualidade_quality_checks`

**Estoque:**
- `mod_estoque_core_products`
- `mod_estoque_movimentos_movements`

---

## 💻 Como Usar

### **1. Importar o Helper**

```typescript
import {
  getTableName,
  getTableNames,
  getIndexName,
  getConstraintName,
  type ModuleNamingConfig
} from '@/core/systems/database/helpers/tableNaming';
```

### **2. Definir Config do Módulo**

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
//   'mod_comercial_crm_funnels',
//   'mod_comercial_crm_funnel_stages',
//   'mod_comercial_crm_deals',
//   'mod_comercial_crm_companies',
//   'mod_comercial_crm_activity_log'
// ]
```

### **3. Usar em DatabaseConfig**

```typescript
export const crmDatabaseConfig: DatabaseConfig = {
  description: 'CRM - Gestão de funis, negócios e empresas',
  
  // ✅ Usar helper
  tables: getTableNames(CRM_CONFIG, [
    'funnels',
    'funnel_stages',
    'deals',
    'companies',
    'activity_log'
  ]),
  
  migrations: [...]
};
```

### **4. SQL com Prefixos**

```sql
-- ==========================================
-- COMERCIAL / CRM - Schema Principal
-- ==========================================

-- Tabela com prefixo completo
CREATE TABLE IF NOT EXISTS mod_comercial_crm_funnels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  hub_company_id UUID NOT NULL REFERENCES core_hub_companies(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índice com prefixo completo
CREATE INDEX IF NOT EXISTS idx_mod_comercial_crm_funnels_hub_company_id 
  ON mod_comercial_crm_funnels(hub_company_id);

-- Constraint com prefixo completo
ALTER TABLE mod_comercial_crm_deals 
  ADD CONSTRAINT fk_mod_comercial_crm_deals_funnel_id 
  FOREIGN KEY (funnel_id) REFERENCES mod_comercial_crm_funnels(id);

-- RLS Policy
CREATE POLICY "Usuários veem apenas dados da sua empresa" 
ON mod_comercial_crm_funnels
FOR SELECT
USING (
  hub_company_id = (
    SELECT company_id 
    FROM core_profiles 
    WHERE user_id = auth.uid()
  )
);
```

---

## ✅ Validação

### **Validar Nome de Tabela**

```typescript
import { isValidTableName, validateAndSuggest } from '@/core/systems/database/helpers/tableNaming';

// Validação simples
isValidTableName('mod_comercial_crm_funnels')  // true
isValidTableName('core_hub_companies')          // true
isValidTableName('funnels')                     // false

// Validação com sugestão
const result = validateAndSuggest('funnels');
// {
//   valid: false,
//   reason: 'Falta prefixo de módulo',
//   suggestion: 'Use: mod_[area]_[modulo]_funnels'
// }

const result2 = validateAndSuggest('comercial_crm_funnels');
// {
//   valid: true,
//   warning: 'Considere adicionar prefixo mod_',
//   suggestion: 'mod_comercial_crm_funnels'
// }
```

---

## 📊 Benefícios

### **1. Organização**
- ✅ Estrutura clara: Core → Hub → Módulos
- ✅ Fácil identificar propriedade das tabelas
- ✅ Agrupamento lógico no banco de dados

### **2. Escalabilidade**
- ✅ Suporta crescimento ilimitado de módulos
- ✅ Zero conflitos de nomes
- ✅ Isolamento entre módulos

### **3. Manutenção**
- ✅ Código autodocumentado
- ✅ Queries mais legíveis
- ✅ Debugging facilitado
- ✅ Busca por prefixo no banco

### **4. Multi-Tenancy**
- ✅ Separação clara de responsabilidades
- ✅ RLS policies consistentes
- ✅ Filtros automatizados por empresa

### **5. Segurança**
- ✅ RLS por nível hierárquico
- ✅ Políticas centralizadas
- ✅ Auditoria por módulo

---

## 🔄 Migração de Tabelas Existentes

### **Opção 1: Criar Nova + Migrar**

```sql
-- 1. Criar com prefixo
CREATE TABLE mod_comercial_crm_funnels (LIKE funnels INCLUDING ALL);

-- 2. Copiar dados
INSERT INTO mod_comercial_crm_funnels SELECT * FROM funnels;

-- 3. Atualizar FKs
ALTER TABLE mod_comercial_crm_deals 
  DROP CONSTRAINT deals_funnel_id_fkey;
ALTER TABLE mod_comercial_crm_deals 
  ADD CONSTRAINT fk_mod_comercial_crm_deals_funnel_id 
  FOREIGN KEY (funnel_id) REFERENCES mod_comercial_crm_funnels(id);

-- 4. Dropar antiga (após validação)
-- DROP TABLE funnels;
```

### **Opção 2: Renomear**

```sql
-- Renomear tabela
ALTER TABLE funnels RENAME TO mod_comercial_crm_funnels;

-- Renomear índices
ALTER INDEX idx_funnels_user_id 
  RENAME TO idx_mod_comercial_crm_funnels_user_id;

-- Renomear constraints
ALTER TABLE mod_comercial_crm_deals 
  RENAME CONSTRAINT deals_funnel_id_fkey 
  TO fk_mod_comercial_crm_deals_funnel_id;
```

---

## 📋 Checklist para Novos Módulos

Para cada novo módulo com banco de dados:

- [ ] Definir `ModuleNamingConfig` (área + módulo)
- [ ] Usar `getTableNames()` para lista de tabelas
- [ ] Prefixar todas as tabelas com `mod_[área]_[módulo]_`
- [ ] Prefixar índices: `idx_[tabela]_[coluna]`
- [ ] Prefixar FKs: `fk_[tabela]_[coluna]`
- [ ] Incluir `hub_company_id` em todas as tabelas
- [ ] Implementar RLS policies
- [ ] Adicionar comentários SQL
- [ ] Documentar relacionamentos
- [ ] Atualizar `database/config.ts`
- [ ] Testar instalação do módulo
- [ ] Validar multi-tenancy

---

## 📚 Referências

- **Helper:** `src/core/systems/database/helpers/tableNaming.ts`
- **Convenção:** `src/core/systems/database/docs/TABLE_NAMING_CONVENTION.md`
- **Hierarquia:** `src/core/systems/database/docs/HIERARQUIA_TABELAS.md`
- **Template:** `src/modules/__template__/`

---

## ✅ Status

- ✅ Helper implementado
- ✅ Documentação completa
- ✅ Exemplos práticos
- ✅ Hierarquia definida
- ✅ Validação automática
- ✅ Guias de migração
- ✅ Checklists criados

**Pronto para uso em novos módulos!** 🚀

---

**Data:** 2025-10-28  
**Versão:** 2.0.0  
**Status:** ✅ Completo e Testado















