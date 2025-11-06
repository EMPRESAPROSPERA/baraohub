# Tabelas - CRM

## Tabelas Principais

### 1. `funnels`

### 2. `funnel_stages`

### 3. `companies`

### 4. `negocios` (legado)

### 5. `deals` (nova arquitetura)

### 6. `dados_proposta_cliente`

### 7. `activity_log`

### 8. `tasks`

### 9. `scheduled_contacts`

---

## 1. `funnels`

**Descrição**: Funis de vendas (pipelines comerciais) que organizam o processo de vendas em etapas.

### Campos

| Campo | Tipo | Nullable | Default | Descrição |
|-------|------|----------|---------|-----------|
| id | UUID | NOT NULL | gen_random_uuid() | Identificador único do funil |
| name | TEXT | NOT NULL | - | Nome do funil (ex: "Consórcio Corporativo") |
| description | TEXT | NULL | - | Descrição do propósito do funil |
| type | TEXT | NULL | 'individual' | Tipo: individual, corporate, partnership, referral |
| color | TEXT | NULL | '#A48CF0' | Cor para identificação visual no Kanban |
| user_id | UUID | NOT NULL | - | Usuário criador do funil |
| is_active | BOOLEAN | NULL | true | Se o funil está ativo |
| created_at | TIMESTAMPTZ | NOT NULL | NOW() | Data de criação |
| updated_at | TIMESTAMPTZ | NOT NULL | NOW() | Data da última atualização |

### Constraints

- `type CHECK` - Valores: 'individual', 'corporate', 'partnership', 'referral'

### Foreign Keys

- `user_id` → `auth.users(id)` - CASCADE

### Índices

- `idx_funnels_user_id` - Buscar funis por usuário
- `idx_funnels_type` - Filtrar por tipo
- `idx_funnels_is_active` - Filtrar ativos

### RLS Policies

- Users view corporate funnels
- Users create own funnels
- Users update funnels
- Users delete own funnels

### Uso no Código

- `src/modules/comercial/crm/hooks/useFunnels.ts`
- `src/modules/comercial/crm/hooks/useFunnelWithStages.ts`
- `src/modules/comercial/crm/components/settings/FunnelManagement.tsx`

---

## 2. `funnel_stages`

**Descrição**: Etapas dos funis de venda, definem os passos do processo comercial.

### Campos

| Campo | Tipo | Nullable | Default | Descrição |
|-------|------|----------|---------|-----------|
| id | UUID | NOT NULL | gen_random_uuid() | ID único da etapa |
| funnel_id | UUID | NOT NULL | - | Funil ao qual pertence |
| name | TEXT | NOT NULL | - | Nome da etapa (ex: "Lead", "Negociação") |
| color | TEXT | NULL | '#A48CF0' | Cor para visualização |
| position | INTEGER | NOT NULL | 1 | Ordem da etapa no funil |
| is_active | BOOLEAN | NULL | true | Se a etapa está ativa |
| created_at | TIMESTAMPTZ | NOT NULL | NOW() | Data de criação |
| updated_at | TIMESTAMPTZ | NOT NULL | NOW() | Data de atualização |

### Constraints

- `UNIQUE(funnel_id, position)` - Posição única por funil

### Foreign Keys

- `funnel_id` → `funnels(id)` - CASCADE

### Índices

- `idx_funnel_stages_funnel_id` - Buscar stages por funil
- `idx_funnel_stages_position` - Ordenação
- `idx_funnel_stages_is_active` - Filtrar ativas

### Triggers

- `update_funnel_timestamp` - Atualiza funil quando stage muda

### Uso no Código

- `src/modules/comercial/crm/hooks/useFunnelStages.ts`
- `src/modules/comercial/crm/hooks/useCreateDefaultFunnelStages.ts`
- `src/modules/comercial/crm/components/kanban/KanbanColumn.tsx`

---

## 3. `companies`

**Descrição**: Empresas e clientes - entidade central para relacionamentos B2B e B2C.

### Campos

| Campo | Tipo | Nullable | Default | Descrição |
|-------|------|----------|---------|-----------|
| id | UUID | NOT NULL | gen_random_uuid() | ID único |
| name | TEXT | NOT NULL | - | Nome da empresa ou pessoa |
| email | TEXT | NULL | - | Email de contato |
| phone | TEXT | NULL | - | Telefone |
| document | TEXT | NULL | - | CPF ou CNPJ |
| type | TEXT | NULL | 'individual' | individual, corporate, partnership |
| status | TEXT | NULL | 'prospect' | active, inactive, prospect |
| tags | TEXT[] | NULL | '{}' | Tags para categorização |
| user_id | UUID | NOT NULL | - | Usuário proprietário |
| created_at | TIMESTAMPTZ | NOT NULL | NOW() | Data de criação |
| updated_at | TIMESTAMPTZ | NOT NULL | NOW() | Data de atualização |

### Constraints

- `type CHECK` - Valores: 'individual', 'corporate', 'partnership'
- `status CHECK` - Valores: 'active', 'inactive', 'prospect'

### Foreign Keys

- `user_id` → `auth.users(id)` - CASCADE

### Índices

- `idx_companies_user_id`
- `idx_companies_type`
- `idx_companies_status`
- `idx_companies_phone` - Busca rápida por telefone
- `idx_companies_email` - Busca rápida por email
- `idx_companies_document` - Busca por CPF/CNPJ

### Uso no Código

- `src/hooks/useCompanies.ts`
- `src/hooks/useSecureCompanies.ts`
- `src/components/comercial/CreateComercialClientModal.tsx`

---

## 4. `negocios` (Arquitetura Legada)

**Descrição**: Negócios/Deals - tabela original mantida para compatibilidade.

### Campos

| Campo | Tipo | Nullable | Default | Descrição |
|-------|------|----------|---------|-----------|
| id | UUID | NOT NULL | gen_random_uuid() | ID único do negócio |
| title | TEXT | NOT NULL | - | Título/nome do negócio |
| description | TEXT | NULL | - | Descrição detalhada |
| value | NUMERIC | NULL | 0 | Valor do negócio |
| stage | TEXT | NULL | 'lead' | Nome da etapa atual |
| priority | TEXT | NULL | 'medium' | low, medium, high, urgent |
| estimated_close_date | DATE | NULL | - | Data estimada de fechamento |
| actual_close_date | DATE | NULL | - | Data real de fechamento |
| company_id | UUID | NULL | - | Empresa relacionada |
| funnel_id | UUID | NOT NULL | - | Funil ao qual pertence |
| assigned_to | UUID | NOT NULL | - | Responsável pelo negócio |
| created_by | UUID | NOT NULL | - | Criador do negócio |
| sequence_id | UUID | NULL | - | Sequência de atividades |
| conversation_id | UUID | NULL | - | Conversa do WhatsApp |
| created_at | TIMESTAMPTZ | NOT NULL | NOW() | Data de criação |
| updated_at | TIMESTAMPTZ | NOT NULL | NOW() | Data de atualização |

### Constraints

- `priority CHECK` - Valores: 'low', 'medium', 'high', 'urgent'

### Foreign Keys

- `company_id` → `companies(id)` - SET NULL
- `funnel_id` → `funnels(id)` - CASCADE
- `assigned_to` → `profiles(id)` - CASCADE
- `created_by` → `profiles(id)` - CASCADE
- `sequence_id` → `activity_sequences(id)` - SET NULL
- `conversation_id` → `chat_conversations(id)` - SET NULL

### Índices

- `idx_negocios_funnel_id` - **Crítico** - busca por funil
- `idx_negocios_assigned_to` - **Crítico** - negócios do vendedor
- `idx_negocios_created_by`
- `idx_negocios_company_id`
- `idx_negocios_stage` - Filtrar por etapa
- `idx_negocios_created_at` - Ordenação

### Triggers

- `update_negocios_updated_at` - Auto-atualiza updated_at
- `log_negocio_stage_change_trigger` - Registra mudanças de etapa
- `validate_negocio_stage` - Valida que etapa existe no funil
- `auto_assign_stage` - Atribui primeira etapa se não especificada

### Uso no Código

- `src/features/crm/hooks/useNegocios.ts`
- `src/features/crm/hooks/useNegocioMutations.ts`
- `src/modules/comercial/crm/hooks/useMultipleDealsByClient.ts`
- `src/modules/comercial/crm/components/kanban/CRMKanban.tsx`

---

## 5. `deals` (Nova Arquitetura)

**Descrição**: Arquitetura unificada de negócios - suporta deals simples e propostas complexas com dados JSON.

### Campos

| Campo | Tipo | Nullable | Default | Descrição |
|-------|------|----------|---------|-----------|
| id | UUID | NOT NULL | gen_random_uuid() | ID único |
| type | VARCHAR | NOT NULL | - | 'standard' ou 'proposal' |
| title | VARCHAR | NOT NULL | - | Título do negócio |
| description | TEXT | NULL | - | Descrição |
| stage | VARCHAR | NOT NULL | - | Etapa atual |
| priority | VARCHAR | NULL | 'medium' | Prioridade |
| funnel_id | UUID | NOT NULL | - | Funil |
| assigned_to | UUID | NOT NULL | - | Responsável |
| created_by | UUID | NOT NULL | - | Criador |
| company_id | UUID | NULL | - | Empresa (opcional) |
| value | NUMERIC | NULL | - | Valor do negócio |
| estimated_close_date | DATE | NULL | - | Data estimada |
| actual_close_date | DATE | NULL | - | Data real |
| tags | TEXT[] | NULL | - | Tags |
| client_data | JSONB | NULL | - | Dados do cliente (JSON) |
| proposal_data | JSONB | NULL | - | Dados da proposta (JSON) |
| origin_deal_id | UUID | NULL | - | Deal de origem (migração) |
| legacy_source | VARCHAR | NULL | - | 'negocios' ou 'dados_proposta_cliente' |
| legacy_id | UUID | NULL | - | ID na tabela legada |
| created_at | TIMESTAMPTZ | NULL | NOW() | Criação |
| updated_at | TIMESTAMPTZ | NULL | NOW() | Atualização |

### Constraints

- `type CHECK` - Valores: 'standard', 'proposal'
- `priority CHECK` - Valores: 'low', 'medium', 'high', 'urgent'

### Foreign Keys

- `funnel_id` → `funnels(id)` - CASCADE
- `assigned_to` → `profiles(id)` - CASCADE
- `created_by` → `profiles(id)` - CASCADE
- `company_id` → `companies(id)` - SET NULL
- `origin_deal_id` → `deals(id)` - SET NULL (auto-referência)

### JSON Schema

**client_data** (para type = 'proposal'):

```typescript
{
  personal: {
    nome: string,
    cpf: string,
    rg: string,
    // ... dados pessoais
  },
  contact: {
    email: string,
    phone: string,
    // ... contatos
  },
  financial: {
    renda_mensal: number,
    // ... dados financeiros
  }
}
```

**proposal_data**:

```typescript
{
  produto: string,
  credito: number,
  parcelas: number,
  // ... detalhes da proposta
}
```

### Uso no Código

- `src/domain/services/DealService.ts`
- `src/modules/comercial/crm/services/DealServiceAdapter.ts`

---

## 6. `dados_proposta_cliente`

**Descrição**: Dados detalhados de propostas - relacionamento 1:1 com negocios (arquitetura legada).

**IMPORTANTE**: `dados_proposta_cliente.id` é o **mesmo UUID** do `negocios.id` (relacionamento 1:1).

### Campos Principais

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | UUID | Mesmo ID do negócio (PK e FK) |
| user_id | UUID | Usuário proprietário |
| tipo_pessoa | TEXT | 'fisica' ou 'juridica' |

### Campos Pessoa Física

- nome, cpf, rg, data_nascimento, profissao, renda_mensal, estado_civil, etc.

### Campos Pessoa Jurídica

- razao_social, cnpj, inscricao_estadual, ramo_atividade, receita_mensal, etc.

### Campos Compartilhados

- email, telefone, endereço, dados bancários

### Foreign Keys

- `id` → `negocios(id)` - CASCADE (relacionamento 1:1)
- `user_id` → `auth.users(id)` - CASCADE
- `funnel_id` → `funnels(id)` - SET NULL

### Uso no Código

- `src/features/crm/services/negociosService.ts`
- `src/modules/comercial/crm/services/DealServiceAdapter.ts`

**Nota**: Esta tabela está sendo substituída por `deals.client_data` (JSON) na nova arquitetura.

---

## 7. `activity_log`

**Descrição**: Histórico auditável de todas as atividades realizadas em negócios.

### Campos

| Campo | Tipo | Nullable | Default | Descrição |
|-------|------|----------|---------|-----------|
| id | UUID | NOT NULL | gen_random_uuid() | ID único |
| deal_id | UUID | NULL | - | Negócio relacionado |
| activity_type | TEXT | NOT NULL | - | Tipo de atividade |
| title | TEXT | NOT NULL | - | Título da atividade |
| description | TEXT | NULL | - | Descrição detalhada |
| metadata | JSONB | NULL | '{}' | Dados adicionais em JSON |
| created_by | UUID | NOT NULL | - | Quem realizou a atividade |
| created_at | TIMESTAMPTZ | NULL | NOW() | Quando foi realizada |

### Activity Types

- `task` - Tarefa executada
- `call` - Ligação realizada
- `stage_change` - Mudança de etapa
- `note` - Nota adicionada
- `tag` - Tag adicionada
- `meeting` - Reunião realizada
- `email` - Email enviado
- `proposal` - Proposta enviada

### Foreign Keys

- `deal_id` → `negocios(id)` - CASCADE
- `created_by` → `auth.users(id)` - CASCADE

### Triggers Automáticos

- `log_negocio_stage_change_trigger` - Cria registro automaticamente quando stage muda

### Uso no Código

- `src/modules/comercial/crm/hooks/useDealActivities.ts`
- `src/hooks/useActivityLog.ts`

---

## 8. `tasks`

**Descrição**: Tarefas vinculadas a negócios para gestão de follow-up.

### Campos

| Campo | Tipo | Nullable | Default | Descrição |
|-------|------|----------|---------|-----------|
| id | UUID | NOT NULL | gen_random_uuid() | ID único |
| deal_id | UUID | NULL | - | Negócio relacionado |
| title | TEXT | NOT NULL | - | Título da tarefa |
| description | TEXT | NULL | - | Descrição |
| due_date | TIMESTAMPTZ | NULL | - | Data de vencimento |
| priority | TEXT | NULL | 'medium' | Prioridade |
| status | TEXT | NULL | 'pending' | Status da tarefa |
| assigned_to | UUID | NULL | - | Responsável |
| created_by | UUID | NOT NULL | - | Criador |
| created_at | TIMESTAMPTZ | NOT NULL | NOW() | Criação |
| updated_at | TIMESTAMPTZ | NOT NULL | NOW() | Atualização |

### Constraints

- `priority CHECK` - low, medium, high, urgent
- `status CHECK` - pending, in_progress, completed, cancelled

### Foreign Keys

- `deal_id` → `negocios(id)` - CASCADE
- `assigned_to` → `profiles(id)` - SET NULL
- `created_by` → `profiles(id)` - CASCADE

### Uso no Código

- `src/hooks/useTasks.ts`

---

## 9. `scheduled_contacts`

**Descrição**: Contatos e follow-ups agendados com clientes.

### Campos

| Campo | Tipo | Nullable | Default | Descrição |
|-------|------|----------|---------|-----------|
| id | UUID | NOT NULL | gen_random_uuid() | ID único |
| deal_id | UUID | NULL | - | Negócio relacionado |
| title | TEXT | NOT NULL | - | Título do contato |
| description | TEXT | NULL | - | Descrição |
| scheduled_date | TIMESTAMPTZ | NOT NULL | - | Data agendada |
| contact_type | TEXT | NULL | 'call' | call, meeting, email, whatsapp |
| status | TEXT | NULL | 'scheduled' | scheduled, completed, cancelled, rescheduled |
| assigned_to | UUID | NULL | - | Responsável |
| created_by | UUID | NOT NULL | - | Criador |
| created_at | TIMESTAMPTZ | NOT NULL | NOW() | Criação |
| updated_at | TIMESTAMPTZ | NOT NULL | NOW() | Atualização |

### Constraints

- `contact_type CHECK` - call, meeting, email, whatsapp
- `status CHECK` - scheduled, completed, cancelled, rescheduled

### Foreign Keys

- `deal_id` → `negocios(id)` - CASCADE
- `assigned_to` → `profiles(id)` - SET NULL
- `created_by` → `profiles(id)` - CASCADE

### Uso no Código

- `src/hooks/useScheduledContacts.ts`

---

## Resumo de Relações

### Hierarquia Principal

```
profiles (Core)
  └── funnels (CRM)
      ├── funnel_stages (CRM)
      └── negocios (CRM)
          ├── companies (CRM)
          ├── dados_proposta_cliente (CRM) [1:1]
          ├── activity_log (CRM)
          └── tasks (CRM)
```

### Contadores

- **Total de Tabelas**: 9
- **Foreign Keys**: ~20
- **Índices**: ~30
- **Triggers**: 6
- **RLS Policies**: ~15

---

**Última Atualização**: 10 de Outubro de 2025
