# 🏗️ Hierarquia de Tabelas - Baron Hub

## 📊 Visão Geral Completa

```
┌─────────────────────────────────────────────────────────────────┐
│                    BARON HUB - DATABASE                         │
└─────────────────────────────────────────────────────────────────┘
         │
         ├─── core_*              (Tabelas Fundamentais)
         │    ├─ core_profiles
         │    ├─ core_settings
         │    ├─ core_access_levels
         │    ├─ core_user_roles
         │    ├─ core_module_access_rules
         │    └─ core_audit_logs
         │
         ├─── core_hub_*          (Multi-Tenancy)
         │    ├─ core_hub_companies
         │    ├─ core_hub_org_groups
         │    ├─ core_hub_business_units
         │    ├─ core_hub_company_types
         │    ├─ core_hub_scope_sets
         │    ├─ core_hub_scope_set_members
         │    ├─ core_hub_module_resource_scopes
         │    └─ core_hub_module_tenant_configs
         │
         └─── mod_*               (Módulos de Negócio)
              │
              ├─ mod_comercial_*
              │  ├─ mod_comercial_crm_*
              │  │  ├─ mod_comercial_crm_funnels
              │  │  ├─ mod_comercial_crm_funnel_stages
              │  │  ├─ mod_comercial_crm_deals
              │  │  └─ mod_comercial_crm_companies
              │  │
              │  ├─ mod_comercial_atendimento_*
              │  │  ├─ mod_comercial_atendimento_conversations
              │  │  ├─ mod_comercial_atendimento_messages
              │  │  └─ mod_comercial_atendimento_contacts
              │  │
              │  └─ mod_comercial_vendas_*
              │     ├─ mod_comercial_vendas_orders
              │     └─ mod_comercial_vendas_proposals
              │
              ├─ mod_financeiro_*
              │  ├─ mod_financeiro_core_*
              │  │  ├─ mod_financeiro_core_cash_entries
              │  │  ├─ mod_financeiro_core_chart_of_accounts
              │  │  ├─ mod_financeiro_core_cost_centers
              │  │  └─ mod_financeiro_core_bank_accounts
              │  │
              │  ├─ mod_financeiro_contas_pagar_*
              │  └─ mod_financeiro_contas_receber_*
              │
              ├─ mod_rh_*
              │  ├─ mod_rh_selecao_*
              │  │  ├─ mod_rh_selecao_candidates
              │  │  ├─ mod_rh_selecao_interviews
              │  │  └─ mod_rh_selecao_evaluations
              │  │
              │  ├─ mod_rh_ponto_*
              │  │  ├─ mod_rh_ponto_time_tracking
              │  │  └─ mod_rh_ponto_overtime
              │  │
              │  └─ mod_rh_folha_*
              │     ├─ mod_rh_folha_employees
              │     └─ mod_rh_folha_payroll
              │
              ├─ mod_marketing_*
              │  ├─ mod_marketing_ads_*
              │  │  ├─ mod_marketing_ads_campaigns
              │  │  ├─ mod_marketing_ads_ad_sets
              │  │  └─ mod_marketing_ads_integrations
              │  │
              │  ├─ mod_marketing_content_*
              │  └─ mod_marketing_tracking_*
              │
              ├─ mod_producao_*
              │  ├─ mod_producao_ordens_*
              │  └─ mod_producao_qualidade_*
              │
              ├─ mod_estoque_*
              │  ├─ mod_estoque_core_*
              │  ├─ mod_estoque_movimentos_*
              │  └─ mod_estoque_inventario_*
              │
              ├─ mod_logistica_*
              ├─ mod_compras_*
              └─ mod_gestao_*
```

---

## 🎯 Níveis de Hierarquia

### **Nível 1: Core** (Fundação)

```
core_*
```

**Propósito:** Tabelas fundamentais do sistema  
**Exemplos:**
- `core_profiles` → Perfis de usuário
- `core_settings` → Configurações
- `core_access_levels` → Níveis de acesso
- `core_user_roles` → Papéis de usuário

**Características:**
- ✅ Compartilhadas por todo o sistema
- ✅ Independentes de empresa/tenant
- ✅ Gerenciadas pelo Core
- ✅ Não devem ser modificadas por módulos

---

### **Nível 2: Core Hub** (Multi-Tenancy)

```
core_hub_*
```

**Propósito:** Gestão de empresas, grupos e escopos  
**Exemplos:**
- `core_hub_companies` → Empresas
- `core_hub_org_groups` → Grupos organizacionais
- `core_hub_business_units` → Unidades de negócio
- `core_hub_scope_sets` → Conjuntos de escopo

**Características:**
- ✅ Suporte a multi-tenancy
- ✅ Hierarquia: Grupo → Empresas → Unidades
- ✅ Escopos de acesso por módulo
- ✅ Configurações por tenant

---

### **Nível 3: Módulos** (Negócio)

```
mod_[área]_[módulo]_[entidade]
```

**Propósito:** Funcionalidades de negócio específicas  
**Exemplos:**
- `mod_comercial_crm_funnels`
- `mod_financeiro_core_cash_entries`
- `mod_rh_selecao_candidates`
- `mod_marketing_ads_campaigns`

**Características:**
- ✅ Auto-contidos por módulo
- ✅ Respeitam RLS (Row Level Security)
- ✅ Filtrados por `hub_company_id`
- ✅ Instaláveis independentemente

---

## 🔗 Relacionamentos

### **Core → Core Hub**

```sql
-- Profiles pertencem a uma empresa
core_profiles.company_id → core_hub_companies.id

-- Empresa pertence a um grupo
core_hub_companies.org_group_id → core_hub_org_groups.id

-- Empresa tem unidades
core_hub_business_units.company_id → core_hub_companies.id
```

### **Core Hub → Módulos**

```sql
-- Módulos usam hub_company_id
mod_comercial_crm_funnels.hub_company_id → core_hub_companies.id

-- RLS Policy típica:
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

### **Módulos → Módulos**

```sql
-- Relacionamentos entre tabelas do mesmo módulo
mod_comercial_crm_deals.funnel_id 
  → mod_comercial_crm_funnels.id

-- Relacionamentos cross-módulo (evitar quando possível)
mod_comercial_vendas_orders.customer_id 
  → mod_comercial_crm_companies.id
```

---

## 📝 Regras de Nomenclatura

### **1. Prefixos Obrigatórios**

| Prefixo | Quando Usar | Exemplo |
|---------|-------------|---------|
| `core_` | Tabelas fundamentais | `core_profiles` |
| `core_hub_` | Multi-tenancy | `core_hub_companies` |
| `mod_` | Módulos de negócio | `mod_comercial_crm_funnels` |

### **2. Estrutura de Módulos**

```
mod_[área]_[módulo]_[entidade]
    │      │       │        └─ Nome da tabela (plural, snake_case)
    │      │       └────────── Submódulo específico
    │      └────────────────── Área de negócio
    └───────────────────────── Prefixo de módulo
```

### **3. Índices e Constraints**

```sql
-- Índices
idx_[nome_completo_tabela]_[coluna]

-- Foreign Keys
fk_[nome_completo_tabela]_[coluna]

-- Unique Keys
uk_[nome_completo_tabela]_[colunas]

-- Check Constraints
ck_[nome_completo_tabela]_[nome]
```

**Exemplos:**
```sql
-- Índice
CREATE INDEX idx_mod_comercial_crm_funnels_user_id 
  ON mod_comercial_crm_funnels(user_id);

-- Foreign Key
ALTER TABLE mod_comercial_crm_deals 
  ADD CONSTRAINT fk_mod_comercial_crm_deals_funnel_id 
  FOREIGN KEY (funnel_id) REFERENCES mod_comercial_crm_funnels(id);

-- Unique Key
ALTER TABLE mod_comercial_crm_funnel_stages 
  ADD CONSTRAINT uk_mod_comercial_crm_funnel_stages_funnel_position 
  UNIQUE (funnel_id, position);
```

---

## ✅ Checklist de Validação

### **Para Tabelas Core (`core_*`)**

- [ ] Nome começa com `core_`
- [ ] Não tem `company_id` ou `hub_company_id`
- [ ] Compartilhada globalmente
- [ ] Documentação clara
- [ ] RLS configurado (se necessário)

### **Para Tabelas Multi-Tenancy (`core_hub_*`)**

- [ ] Nome começa com `core_hub_`
- [ ] Tem `id` (PK) e pode ter `company_id` ou `org_group_id`
- [ ] Relacionamentos com `core_profiles`
- [ ] RLS por empresa/grupo
- [ ] Índices em colunas de filtro

### **Para Tabelas de Módulos (`mod_*`)**

- [ ] Nome começa com `mod_`
- [ ] Segue padrão `mod_[área]_[módulo]_[entidade]`
- [ ] Tem `hub_company_id` (FK para `core_hub_companies`)
- [ ] RLS policy implementada
- [ ] Índice em `hub_company_id`
- [ ] Comentários SQL descritivos
- [ ] Relacionamentos bem definidos
- [ ] Config no `database.config.ts`

---

## 🚀 Benefícios desta Hierarquia

### **1. Organização Clara**
```
✅ Fácil identificar: Core vs Hub vs Módulos
✅ Estrutura previsível
✅ Agrupamento lógico no banco
```

### **2. Escalabilidade**
```
✅ Adicionar novos módulos sem conflitos
✅ Suporta crescimento ilimitado
✅ Isolamento entre módulos
```

### **3. Manutenção**
```
✅ Buscar tabelas por prefixo
✅ Queries autodocumentadas
✅ Debugging facilitado
```

### **4. Multi-Tenancy**
```
✅ Separação clara: core → hub → módulos
✅ RLS policies consistentes
✅ Filtros por empresa automatizados
```

### **5. Segurança**
```
✅ RLS por nível hierárquico
✅ Políticas centralizadas no hub
✅ Auditoria por módulo
```

---

## 📚 Referências

- **Helper de Nomenclatura:** `src/core/systems/database/helpers/tableNaming.ts`
- **Convenção Completa:** `src/core/systems/database/docs/TABLE_NAMING_CONVENTION.md`
- **Template de Módulo:** `src/modules/__template__/`
- **Migrations Core:** `src/core/database/installer/migrations.ts`

---

**Última Atualização:** 2025-10-28  
**Versão:** 2.0.0  
**Autor:** Baron Hub Team
























