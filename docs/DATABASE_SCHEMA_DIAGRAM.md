# 📊 Database Schema Diagram — Relações Completas

**Versão:** 1.0 | **Data:** 5 Março 2026

---

## 🗺️ Mapa Completo do Schema

### Estrutura de Tabelas (25 tabelas principais)

```
Core Layer (Autenticação & Tenancy):
  ├─ auth.users
  ├─ core_profiles
  ├─ core_hub_companies
  ├─ core_user_companies
  └─ core_settings

Comercial Layer:
  ├─ mod_crm_leads
  ├─ mod_crm_customers
  ├─ mod_crm_tags
  ├─ mod_sales_proposals
  ├─ mod_sales_proposal_items
  └─ mod_sales_proposal_history

Operacional Layer:
  ├─ mod_catalog_items
  ├─ mod_catalog_categories
  ├─ mod_timber_species
  ├─ mod_product_variations
  ├─ mod_estoque_movimentacoes
  └─ mod_product_images

Financeiro Layer:
  ├─ mod_financeiro_contas_receber
  ├─ mod_financeiro_contas_pagar
  └─ mod_financeiro_pagamentos

Marketing Layer:
  ├─ mod_marketing_campaigns
  ├─ mod_marketing_posts
  ├─ mod_marketing_support_materials
  └─ mod_marketing_calendar

Plataforma Layer:
  ├─ mod_atendimento_conversations
  ├─ mod_atendimento_messages
  ├─ mod_atas
  └─ mod_plano_acao
```

---

## 📐 ER Diagram — Relacionamentos Principais

```mermaid
erDiagram
    AUTH_USERS ||--o{ CORE_PROFILES : has
    CORE_PROFILES ||--o{ CORE_USER_COMPANIES : has
    CORE_USER_COMPANIES }o--|| CORE_HUB_COMPANIES : "belongs to"
    CORE_HUB_COMPANIES ||--o{ CORE_SETTINGS : configures

    CORE_HUB_COMPANIES ||--o{ MOD_CRM_LEADS : owns
    CORE_HUB_COMPANIES ||--o{ MOD_CRM_CUSTOMERS : owns
    CORE_HUB_COMPANIES ||--o{ MOD_CRM_TAGS : owns
    MOD_CRM_LEADS ||--o{ MOD_CRM_CUSTOMERS : "converts to"
    MOD_CRM_LEADS ||--o{ MOD_CRM_TAGS : "tagged with"
    MOD_CRM_CUSTOMERS ||--o{ MOD_CRM_TAGS : "tagged with"

    CORE_HUB_COMPANIES ||--o{ MOD_SALES_PROPOSALS : owns
    MOD_CRM_CUSTOMERS ||--o{ MOD_SALES_PROPOSALS : "receives quotation"
    MOD_SALES_PROPOSALS ||--o{ MOD_SALES_PROPOSAL_ITEMS : contains
    MOD_SALES_PROPOSALS ||--o{ MOD_SALES_PROPOSAL_HISTORY : logs

    CORE_HUB_COMPANIES ||--o{ MOD_CATALOG_ITEMS : owns
    MOD_CATALOG_CATEGORIES ||--o{ MOD_CATALOG_ITEMS : "contains items"
    MOD_TIMBER_SPECIES ||--o{ MOD_CATALOG_ITEMS : "species of"
    MOD_CATALOG_ITEMS ||--o{ MOD_PRODUCT_VARIATIONS : has
    MOD_CATALOG_ITEMS ||--o{ MOD_PRODUCT_IMAGES : has
    MOD_CATALOG_ITEMS ||--o{ MOD_ESTOQUE_MOVIMENTACOES : "movement of"

    MOD_SALES_PROPOSAL_ITEMS }o--|| MOD_CATALOG_ITEMS : "references"
    MOD_SALES_PROPOSAL_ITEMS }o--|| MOD_PRODUCT_VARIATIONS : "of variation"

    MOD_SALES_PROPOSALS ||--o{ MOD_FINANCEIRO_CONTAS_RECEBER : "generates invoice"
    MOD_FINANCEIRO_CONTAS_RECEBER ||--o{ MOD_FINANCEIRO_PAGAMENTOS : "receives payment"

    CORE_HUB_COMPANIES ||--o{ MOD_MARKETING_CAMPAIGNS : owns
    MOD_MARKETING_CAMPAIGNS ||--o{ MOD_MARKETING_POSTS : contains
    MOD_MARKETING_CAMPAIGNS ||--o{ MOD_MARKETING_SUPPORT_MATERIALS : uses
    MOD_MARKETING_POSTS ||--o{ MOD_MARKETING_CALENDAR : "scheduled in"

    CORE_HUB_COMPANIES ||--o{ MOD_ATENDIMENTO_CONVERSATIONS : owns
    MOD_ATENDIMENTO_CONVERSATIONS ||--o{ MOD_ATENDIMENTO_MESSAGES : contains
    MOD_CRM_CUSTOMERS ||--o{ MOD_ATENDIMENTO_CONVERSATIONS : "participates in"
    MOD_SALES_PROPOSALS ||--o{ MOD_ATENDIMENTO_MESSAGES : "referenced in"

    CORE_HUB_COMPANIES ||--o{ MOD_ATAS : owns
    CORE_HUB_COMPANIES ||--o{ MOD_PLANO_ACAO : owns
```

---

## 🔑 Detalhes de Chaves

### Core Layer

#### `auth.users`
```typescript
{
  id: UUID (PRIMARY KEY),
  email: string (UNIQUE),
  created_at: timestamp,
  updated_at: timestamp,
  // Gerenciado pelo Supabase Auth
}
```

**Relacionamentos:**
- 1:1 → `core_profiles` (via user_id)

---

#### `core_profiles`
```typescript
{
  id: UUID (PRIMARY KEY),
  user_id: UUID (FOREIGN KEY → auth.users.id),
  role: enum('super_admin', 'admin', 'manager', 'user'),
  first_name: string,
  last_name: string,
  avatar_url?: string,
  preferences: jsonb,
  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(user_id)` - Lookup por usuário
- `(role)` - Filtro por permissão

**Relacionamentos:**
- N:1 ← `auth.users` (user_id)
- 1:N → `core_user_companies`

---

#### `core_user_companies`
```typescript
{
  id: UUID (PRIMARY KEY),
  user_id: UUID (FOREIGN KEY → core_profiles.user_id),
  company_id: UUID (FOREIGN KEY → core_hub_companies.id),
  role_in_company: enum('owner', 'manager', 'user', 'viewer'),
  is_primary: boolean,
  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(user_id, company_id)` - UNIQUE
- `(company_id)` - Listar usuários da empresa

**Relacionamentos:**
- N:1 ← `core_profiles` (user_id)
- N:1 ← `core_hub_companies` (company_id)

---

#### `core_hub_companies`
```typescript
{
  id: UUID (PRIMARY KEY),
  name: string (UNIQUE),
  slug: string (UNIQUE),
  logo_url?: string,
  website?: string,
  industry: string,
  country: string,
  state: string,
  city: string,
  is_active: boolean,
  subscription_tier: enum('free', 'pro', 'enterprise'),
  created_at: timestamp,
  updated_at: timestamp
}
```

**Relacionamentos:**
- 1:N → `core_user_companies`
- 1:N → `core_settings`
- 1:N → Todas as tabelas `mod_*` (via hub_company_id)

---

#### `core_settings`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),
  setting_key: string,
  setting_value: jsonb,
  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(hub_company_id, setting_key)` - UNIQUE

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)

---

## 🟥 Comercial Layer

### `mod_crm_leads`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  // Identificação
  name: string,
  email: string,
  phone: string,
  company_name?: string,

  // Status
  status: enum('novo', 'contato_realizado', 'proposta_enviada', 'convertido', 'perdido'),
  source: enum('website', 'indicacao', 'evento', 'redes_sociais', 'outro'),

  // Interesse
  product_category?: string,
  estimated_budget?: decimal,

  // Scoring
  lead_score: integer,

  // Rastreamento
  last_contact_date?: timestamp,
  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(hub_company_id, status)` - Filtrar leads por status
- `(hub_company_id, created_at)` - Ordenar cronologicamente
- `(email)` - Evitar duplicatas

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- N:N → `mod_crm_tags` (lead_id em tabela junction)
- 1:1 → `mod_crm_customers` (quando convertido)

---

### `mod_crm_customers`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  // Origem
  originated_from_lead_id?: UUID (FOREIGN KEY → mod_crm_leads.id),

  // Identificação Pessoa Física
  first_name: string,
  last_name: string,
  email: string,
  phone: string,
  cpf?: string (UNIQUE per company),

  // Identificação Pessoa Jurídica
  company_name?: string,
  cnpj?: string (UNIQUE per company),
  trade_name?: string,

  // Endereço
  street: string,
  number: string,
  complement?: string,
  city: string,
  state: string,
  zip_code: string,

  // Contato Adicional
  contact_person?: string,
  contact_email?: string,
  contact_phone?: string,

  // Preferências
  preferred_contact_method: enum('email', 'phone', 'whatsapp'),

  // Status
  is_active: boolean,
  is_blocked: boolean,

  // Crédito
  credit_limit?: decimal,
  credit_used: decimal,

  // Rastreamento
  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(hub_company_id, is_active)` - Clientes ativos
- `(cpf)` - Lookup de CPF (per company)
- `(cnpj)` - Lookup de CNPJ (per company)
- `(email)` - Evitar duplicatas

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- 1:1 ← `mod_crm_leads` (originated_from_lead_id, opcional)
- N:N → `mod_crm_tags`
- 1:N → `mod_sales_proposals`
- 1:N → `mod_atendimento_conversations`

---

### `mod_crm_tags`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  name: string,
  color: string (hex color),
  description?: string,
  category: enum('segmentacao', 'status', 'interesse', 'comportamento'),

  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(hub_company_id, category)` - Filtrar tags por categoria
- `(hub_company_id, name)` - UNIQUE

**Junction Tables:**
```typescript
// mod_crm_lead_tags
{
  lead_id: UUID (FK → mod_crm_leads.id),
  tag_id: UUID (FK → mod_crm_tags.id),
  assigned_at: timestamp,
  assigned_by: UUID (FK → core_profiles.id)
}

// mod_crm_customer_tags
{
  customer_id: UUID (FK → mod_crm_customers.id),
  tag_id: UUID (FK → mod_crm_tags.id),
  assigned_at: timestamp,
  assigned_by: UUID (FK → core_profiles.id)
}
```

---

### `mod_sales_proposals`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  // Número de Série
  proposal_number: string (AUTO INCREMENT per company),

  // Partes Envolvidas
  customer_id: UUID (FOREIGN KEY → mod_crm_customers.id),
  created_by_user_id: UUID (FOREIGN KEY → core_profiles.id),

  // Tipo
  quote_type: enum('wood', 'furniture', 'service', 'mixed'),

  // Detalhes Financeiros
  subtotal: decimal,
  discount_amount?: decimal,
  discount_percentage?: decimal,
  tax_amount: decimal,
  tax_percentage: decimal,
  total: decimal,

  // Validade
  valid_until: timestamp,

  // Status
  status: enum('draft', 'sent', 'approved', 'rejected', 'expired'),
  approval_date?: timestamp,
  rejection_reason?: text,

  // Rastreamento
  created_at: timestamp,
  updated_at: timestamp,
  sent_at?: timestamp
}
```

**Índices:**
- `(hub_company_id, status)` - Filtrar orçamentos por status
- `(hub_company_id, created_at desc)` - Listar orçamentos recentes
- `(customer_id)` - Orçamentos do cliente
- `(proposal_number, hub_company_id)` - UNIQUE

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- N:1 ← `mod_crm_customers` (customer_id)
- N:1 ← `core_profiles` (created_by_user_id)
- 1:N → `mod_sales_proposal_items`
- 1:N → `mod_sales_proposal_history`
- 1:N → `mod_financeiro_contas_receber` (quando aprovado)

---

### `mod_sales_proposal_items`
```typescript
{
  id: UUID (PRIMARY KEY),
  proposal_id: UUID (FOREIGN KEY → mod_sales_proposals.id),

  // Produto
  catalog_item_id: UUID (FOREIGN KEY → mod_catalog_items.id),
  product_variation_id?: UUID (FOREIGN KEY → mod_product_variations.id),

  // Quantidade
  quantity: decimal,
  unit: enum('m3', 'pca', 'kg', 'metro', 'outro'),

  // Preço
  unit_price: decimal,
  total_price: decimal,

  // Descrição
  description?: text,

  // Rastreamento
  sequence_order: integer,
  created_at: timestamp
}
```

**Índices:**
- `(proposal_id)` - Itens do orçamento

**Relacionamentos:**
- N:1 ← `mod_sales_proposals` (proposal_id)
- N:1 ← `mod_catalog_items` (catalog_item_id)
- N:1 ← `mod_product_variations` (product_variation_id, opcional)

---

### `mod_sales_proposal_history`
```typescript
{
  id: UUID (PRIMARY KEY),
  proposal_id: UUID (FOREIGN KEY → mod_sales_proposals.id),

  // Evento
  event_type: enum('created', 'sent', 'approved', 'rejected', 'modified', 'viewed'),

  // Detalhes
  changed_by_user_id: UUID (FOREIGN KEY → core_profiles.id),
  old_value?: jsonb,
  new_value?: jsonb,
  notes?: text,

  created_at: timestamp
}
```

**Índices:**
- `(proposal_id, created_at)` - Histórico do orçamento

**Relacionamentos:**
- N:1 ← `mod_sales_proposals` (proposal_id)
- N:1 ← `core_profiles` (changed_by_user_id)

---

## 🟡 Operacional Layer

### `mod_catalog_items`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  // Identificação
  sku: string (UNIQUE per company),
  name: string,
  description?: text,

  // Classificação
  category_id: UUID (FOREIGN KEY → mod_catalog_categories.id),
  timber_species_id?: UUID (FOREIGN KEY → mod_timber_species.id),

  // Preços
  cost_price: decimal,
  sell_price: decimal,
  wholesale_price?: decimal,

  // Estoque
  stock_quantity: integer,
  minimum_stock_level: integer,
  reorder_quantity: integer,

  // Status
  is_active: boolean,
  is_discontinued: boolean,

  // Atributos
  weight?: decimal,
  dimensions?: jsonb, // {length, width, height, unit}

  // Rastreamento
  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(hub_company_id, is_active)` - Produtos ativos
- `(hub_company_id, sku)` - UNIQUE
- `(category_id)` - Produtos por categoria
- `(timber_species_id)` - Produtos por espécie

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- N:1 ← `mod_catalog_categories` (category_id)
- N:1 ← `mod_timber_species` (timber_species_id, opcional)
- 1:N → `mod_product_variations`
- 1:N → `mod_product_images`
- 1:N → `mod_estoque_movimentacoes`
- 1:N → `mod_sales_proposal_items`

---

### `mod_catalog_categories`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  name: string,
  slug: string,
  description?: text,
  icon?: string,

  parent_category_id?: UUID (FOREIGN KEY → mod_catalog_categories.id), // Subcategorias

  // Ordenação
  display_order: integer,

  // Status
  is_active: boolean,

  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(hub_company_id, is_active)` - Categorias ativas
- `(hub_company_id, parent_category_id)` - Subcategorias

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- 1:N ← Autorelacionamento (parent_category_id)
- 1:N → `mod_catalog_items`

---

### `mod_timber_species`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  scientific_name: string,
  common_name: string,
  origin: enum('pinus', 'eucalipto', 'peroba', 'ipê', 'outra'),

  // Propriedades
  hardness: enum('soft', 'medium', 'hard'),
  color: string,
  density?: decimal,
  durability?: string,

  // Preço por unidade
  base_price_multiplier: decimal,

  is_active: boolean,
  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(hub_company_id, is_active)` - Espécies ativas
- `(scientific_name)` - UNIQUE per company

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- 1:N → `mod_catalog_items`

---

### `mod_product_variations`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  catalog_item_id: UUID (FOREIGN KEY → mod_catalog_items.id),

  // Tipo de Variação
  variation_type: enum('size', 'color', 'finish', 'thickness', 'width'),

  // Valor
  variation_value: string, // "2m", "Vermelho", "Polido", etc

  // Estoque
  stock_quantity: integer,

  // Preço (sobrescreve do item principal se definido)
  price_adjustment?: decimal,

  // SKU único por variação
  sku_suffix: string,

  is_active: boolean,
  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(catalog_item_id)` - Variações do produto
- `(hub_company_id, catalog_item_id, variation_type)` - Filtrar variações

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- N:1 ← `mod_catalog_items` (catalog_item_id)
- 1:N → `mod_sales_proposal_items`

---

### `mod_estoque_movimentacoes`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  // Movimento
  catalog_item_id: UUID (FOREIGN KEY → mod_catalog_items.id),
  product_variation_id?: UUID (FOREIGN KEY → mod_product_variations.id),

  // Tipo
  movement_type: enum('entrada', 'saida', 'ajuste', 'dano', 'devolucao'),

  // Quantidade
  quantity: decimal,
  unit: string,

  // Referência
  referenced_proposal_id?: UUID (FK → mod_sales_proposals.id), // Se é saída de venda

  // Observações
  notes?: text,
  reference_document?: string,

  // Rastreamento
  created_by_user_id: UUID (FK → core_profiles.id),
  created_at: timestamp
}
```

**Índices:**
- `(hub_company_id, catalog_item_id)` - Movimentações do produto
- `(hub_company_id, movement_type)` - Filtrar por tipo
- `(created_at)` - Histórico cronológico

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- N:1 ← `mod_catalog_items` (catalog_item_id)
- N:1 ← `mod_product_variations` (product_variation_id, opcional)
- N:1 ← `mod_sales_proposals` (referenced_proposal_id, opcional)
- N:1 ← `core_profiles` (created_by_user_id)

---

### `mod_product_images`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  catalog_item_id: UUID (FOREIGN KEY → mod_catalog_items.id),

  // Arquivo
  image_url: string,
  thumbnail_url?: string,
  alt_text?: string,

  // Metadados
  file_size: integer,
  mime_type: string,

  // Ordenação
  display_order: integer,
  is_primary: boolean,

  created_at: timestamp
}
```

**Índices:**
- `(catalog_item_id)` - Imagens do produto

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- N:1 ← `mod_catalog_items` (catalog_item_id)

---

## 🟢 Financeiro Layer

### `mod_financeiro_contas_receber`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  // Origem
  proposal_id: UUID (FOREIGN KEY → mod_sales_proposals.id),
  customer_id: UUID (FOREIGN KEY → mod_crm_customers.id),

  // Identificação
  invoice_number: string (UNIQUE per company),

  // Valores
  amount: decimal,
  paid_amount: decimal DEFAULT 0,
  pending_amount: decimal,

  // Datas
  issue_date: timestamp,
  due_date: timestamp,

  // Status
  status: enum('pendente', 'parcial', 'pago', 'atrasado', 'cancelado'),

  // Observações
  notes?: text,

  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(hub_company_id, status)` - Contas por status
- `(customer_id)` - Contas do cliente
- `(due_date)` - Vencimentos

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- 1:1 ← `mod_sales_proposals` (proposal_id)
- N:1 ← `mod_crm_customers` (customer_id)
- 1:N → `mod_financeiro_pagamentos`

---

### `mod_financeiro_pagamentos`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  // Referência
  conta_receber_id: UUID (FOREIGN KEY → mod_financeiro_contas_receber.id),

  // Pagamento
  amount_paid: decimal,
  payment_method: enum('dinheiro', 'cheque', 'transferencia', 'cartao_credito', 'boleto'),
  reference_number?: string, // Nº cheque, NSU, etc

  // Datas
  payment_date: timestamp,

  created_at: timestamp
}
```

**Índices:**
- `(conta_receber_id)` - Pagamentos da conta
- `(payment_date)` - Histórico

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- N:1 ← `mod_financeiro_contas_receber` (conta_receber_id)

---

### `mod_financeiro_contas_pagar`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  // Identificação
  bill_number: string,
  supplier_name: string,

  // Valores
  amount: decimal,
  paid_amount: decimal DEFAULT 0,

  // Datas
  issue_date: timestamp,
  due_date: timestamp,

  // Status
  status: enum('pendente', 'pago', 'vencida', 'cancelada'),

  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(hub_company_id, status)` - Contas por status
- `(due_date)` - Vencimentos

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)

---

## 🟣 Marketing Layer

### `mod_marketing_campaigns`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  // Identificação
  name: string,
  description?: text,

  // Período
  start_date: timestamp,
  end_date: timestamp,

  // Objetivo
  campaign_type: enum('awareness', 'engagement', 'conversion', 'retention'),
  target_audience?: text,

  // Status
  status: enum('draft', 'active', 'paused', 'completed', 'archived'),

  created_at: timestamp,
  updated_at: timestamp
}
```

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- 1:N → `mod_marketing_posts`
- 1:N → `mod_marketing_support_materials`

---

### `mod_marketing_posts`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  campaign_id?: UUID (FOREIGN KEY → mod_marketing_campaigns.id),

  // Conteúdo
  title: string,
  content: text,
  content_type: enum('text', 'image', 'video', 'carousel'),
  media_urls?: jsonb,

  // Publicação
  platform: enum('instagram', 'facebook', 'linkedin', 'tiktok', 'email'),
  scheduled_at?: timestamp,
  published_at?: timestamp,

  // Engajamento
  views: integer DEFAULT 0,
  likes: integer DEFAULT 0,
  comments: integer DEFAULT 0,
  shares: integer DEFAULT 0,

  // Status
  status: enum('draft', 'scheduled', 'published', 'archived'),

  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(hub_company_id, status)` - Posts por status
- `(platform)` - Posts por plataforma
- `(published_at)` - Histórico cronológico

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- N:1 ← `mod_marketing_campaigns` (campaign_id, opcional)
- 1:N → `mod_marketing_calendar`

---

### `mod_marketing_support_materials`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  campaign_id: UUID (FOREIGN KEY → mod_marketing_campaigns.id),

  // Material
  title: string,
  description?: text,
  material_type: enum('template', 'checklist', 'guide', 'resource'),

  // Conteúdo
  content: text,
  file_url?: string,

  created_at: timestamp,
  updated_at: timestamp
}
```

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- N:1 ← `mod_marketing_campaigns` (campaign_id)

---

### `mod_marketing_calendar`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  post_id: UUID (FOREIGN KEY → mod_marketing_posts.id),

  // Agendamento
  scheduled_date: timestamp,
  platform: enum('instagram', 'facebook', 'linkedin', 'tiktok', 'email'),

  // Status
  status: enum('scheduled', 'published', 'cancelled'),

  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(scheduled_date)` - Posts agendados
- `(platform)` - Posts por plataforma

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- N:1 ← `mod_marketing_posts` (post_id)

---

## 🔵 Plataforma Layer

### `mod_atendimento_conversations`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  // Partes
  customer_id: UUID (FOREIGN KEY → mod_crm_customers.id),
  assigned_to_user_id?: UUID (FOREIGN KEY → core_profiles.id),

  // Contexto
  related_proposal_id?: UUID (FOREIGN KEY → mod_sales_proposals.id),

  // Identificação
  channel: enum('whatsapp', 'email', 'chat', 'phone', 'telegram'),
  external_id?: string,

  // Status
  status: enum('open', 'waiting_customer', 'waiting_agent', 'resolved', 'closed'),

  // Rastreamento
  created_at: timestamp,
  updated_at: timestamp,
  last_message_at?: timestamp
}
```

**Índices:**
- `(hub_company_id, status)` - Conversas por status
- `(customer_id)` - Conversas do cliente
- `(assigned_to_user_id)` - Conversas do atendente
- `(last_message_at desc)` - Conversas recentes

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- N:1 ← `mod_crm_customers` (customer_id)
- N:1 ← `core_profiles` (assigned_to_user_id, opcional)
- N:1 ← `mod_sales_proposals` (related_proposal_id, opcional)
- 1:N → `mod_atendimento_messages`

---

### `mod_atendimento_messages`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  conversation_id: UUID (FOREIGN KEY → mod_atendimento_conversations.id),

  // Mensagem
  sender_type: enum('customer', 'agent', 'system'),
  sender_id?: UUID (FOREIGN KEY → core_profiles.id ou customer_id),

  content: text,

  // Media
  media_urls?: jsonb,

  // Status
  is_read: boolean DEFAULT false,
  read_at?: timestamp,

  created_at: timestamp
}
```

**Índices:**
- `(conversation_id, created_at)` - Mensagens da conversa
- `(created_at)` - Histórico

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- N:1 ← `mod_atendimento_conversations` (conversation_id)
- N:1 ← `core_profiles` (sender_id, se sender_type = 'agent')

---

### `mod_atas`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  // Identificação
  title: string,
  date: timestamp,

  // Participantes
  attendees: jsonb,
  created_by_user_id: UUID (FOREIGN KEY → core_profiles.id),

  // Conteúdo
  summary: text,
  action_items?: jsonb,

  created_at: timestamp,
  updated_at: timestamp
}
```

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- N:1 ← `core_profiles` (created_by_user_id)

---

### `mod_plano_acao`
```typescript
{
  id: UUID (PRIMARY KEY),
  hub_company_id: UUID (FOREIGN KEY → core_hub_companies.id),

  // Identificação
  title: string,
  description?: text,

  // Datas
  created_date: timestamp,
  start_date: timestamp,
  due_date: timestamp,

  // Responsável
  responsible_user_id: UUID (FOREIGN KEY → core_profiles.id),

  // Status
  status: enum('planejado', 'em_progresso', 'concluido', 'cancelado'),

  // Resultado
  completed_at?: timestamp,
  result?: text,

  created_at: timestamp,
  updated_at: timestamp
}
```

**Índices:**
- `(hub_company_id, status)` - Planos por status
- `(due_date)` - Vencimentos
- `(responsible_user_id)` - Planos do usuário

**Relacionamentos:**
- N:1 ← `core_hub_companies` (hub_company_id)
- N:1 ← `core_profiles` (responsible_user_id)

---

## 📊 Estatísticas de Tabelas

| Tabela | Registros Esperados | Frequência | Crítica? |
|--------|------------------|-----------|---------|
| `auth.users` | 100-1000 | Raro | SIM |
| `core_profiles` | 100-1000 | Raro | SIM |
| `core_user_companies` | 500-5000 | Ocasional | SIM |
| `core_hub_companies` | 5-50 | Muito raro | SIM |
| `core_settings` | 50-500 | Ocasional | NÃO |
| `mod_crm_leads` | 10k-100k | Frequente | SIM |
| `mod_crm_customers` | 1k-10k | Ocasional | SIM |
| `mod_crm_tags` | 50-500 | Ocasional | NÃO |
| `mod_sales_proposals` | 1k-50k | Frequente | SIM |
| `mod_sales_proposal_items` | 5k-250k | Frequente | NÃO |
| `mod_sales_proposal_history` | 10k-500k | Frequente | NÃO |
| `mod_catalog_items` | 100-10k | Ocasional | SIM |
| `mod_catalog_categories` | 10-100 | Muito raro | SIM |
| `mod_timber_species` | 20-100 | Muito raro | SIM |
| `mod_product_variations` | 500-50k | Ocasional | SIM |
| `mod_estoque_movimentacoes` | 10k-100k | Frequente | NÃO |
| `mod_product_images` | 1k-50k | Ocasional | NÃO |
| `mod_financeiro_contas_receber` | 500-50k | Frequente | SIM |
| `mod_financeiro_pagamentos` | 500-50k | Frequente | NÃO |
| `mod_financeiro_contas_pagar` | 100-10k | Ocasional | SIM |
| `mod_marketing_campaigns` | 20-500 | Ocasional | NÃO |
| `mod_marketing_posts` | 100-5k | Frequente | NÃO |
| `mod_marketing_support_materials` | 50-1k | Ocasional | NÃO |
| `mod_marketing_calendar` | 100-10k | Frequente | NÃO |
| `mod_atendimento_conversations` | 1k-100k | Frequente | NÃO |
| `mod_atendimento_messages` | 10k-1M+ | Frequente | NÃO |
| `mod_atas` | 50-1k | Ocasional | NÃO |
| `mod_plano_acao` | 100-5k | Ocasional | NÃO |

---

## 🔐 RLS Policies (Visão Geral)

**Padrão para TODAS as tabelas:**

```sql
-- Isolamento por empresa
CREATE POLICY "users_see_own_company_data" ON mod_tabela
FOR SELECT USING (hub_company_id = auth.jwt() -> 'company_id'::text::uuid);

-- Inserção apenas em própria empresa
CREATE POLICY "users_insert_own_company" ON mod_tabela
FOR INSERT WITH CHECK (hub_company_id = auth.jwt() -> 'company_id'::text::uuid);

-- Update apenas em própria empresa
CREATE POLICY "users_update_own_company" ON mod_tabela
FOR UPDATE USING (hub_company_id = auth.jwt() -> 'company_id'::text::uuid);

-- Delete apenas para admins
CREATE POLICY "admins_delete_data" ON mod_tabela
FOR DELETE USING (
  auth.jwt() -> 'role'::text IN ('super_admin', 'admin')
  AND hub_company_id = auth.jwt() -> 'company_id'::text::uuid
);
```

---

## 🔍 Queries Exemplo

### Exemplo 1: Orçamento Completo (Wood Sales)
```typescript
// Obter orçamento com todos os itens
const quotation = await supabase
  .from('vw_mod_sales_proposals')
  .select(`
    *,
    items:mod_sales_proposal_items(
      *,
      product:mod_catalog_items(*),
      variation:mod_product_variations(*)
    ),
    customer:mod_crm_customers(*),
    history:mod_sales_proposal_history(*)
  `)
  .eq('hub_company_id', companyId)
  .eq('id', proposalId)
  .single();

// Retorna:
{
  id: UUID,
  proposal_number: string,
  customer: {
    id: UUID,
    name: string,
    email: string,
    // ...
  },
  items: [
    {
      id: UUID,
      quantity: 10,
      unit_price: 100,
      product: {
        id: UUID,
        name: string,
        sku: string,
        // ...
      },
      variation: {
        variation_type: 'size',
        variation_value: '2m',
        // ...
      }
    }
  ],
  history: [
    {
      event_type: 'created',
      changed_by_user_id: UUID,
      // ...
    }
  ]
}
```

### Exemplo 2: Lead → Customer Flow
```typescript
// 1. Criar lead
const lead = await supabase
  .from('vw_mod_crm_leads')
  .insert({
    hub_company_id: companyId,
    name: 'João Silva',
    email: 'joao@example.com',
    status: 'novo',
    source: 'website'
  })
  .select()
  .single();

// 2. Converter para customer
const customer = await supabase
  .from('vw_mod_crm_customers')
  .insert({
    hub_company_id: companyId,
    originated_from_lead_id: lead.id,
    first_name: 'João',
    last_name: 'Silva',
    email: 'joao@example.com',
    // ...
  })
  .select()
  .single();

// 3. Atualizar status do lead
await supabase
  .from('vw_mod_crm_leads')
  .update({ status: 'convertido' })
  .eq('id', lead.id);
```

### Exemplo 3: Estoque Rastreamento
```typescript
// Obter saldo de estoque considerando movimentações
const movements = await supabase
  .from('vw_mod_estoque_movimentacoes')
  .select('*')
  .eq('hub_company_id', companyId)
  .eq('catalog_item_id', productId)
  .order('created_at', { ascending: false })
  .limit(100);

// Calcular saldo real
const balance = movements.reduce((acc, mov) => {
  if (mov.movement_type === 'entrada' || mov.movement_type === 'devolucao') {
    return acc + mov.quantity;
  } else if (mov.movement_type === 'saida' || mov.movement_type === 'dano') {
    return acc - mov.quantity;
  } else if (mov.movement_type === 'ajuste') {
    return acc + mov.quantity; // Pode ser positivo ou negativo
  }
  return acc;
}, product.stock_inicial);
```

---

## 📋 Resumo de Relacionamentos Críticos

| De | Para | Tipo | Impacto |
|----|----|------|--------|
| `mod_sales_proposals` | `mod_crm_customers` | N:1 | Orçamento requer cliente |
| `mod_sales_proposal_items` | `mod_catalog_items` | N:1 | Item requer produto |
| `mod_sales_proposals` | `mod_financeiro_contas_receber` | 1:N | Aprovação gera conta |
| `mod_crm_leads` | `mod_crm_customers` | 0:1 | Lead pode virar cliente |
| `mod_catalog_items` | `mod_estoque_movimentacoes` | 1:N | Movimentação altera estoque |
| `mod_atendimento_conversations` | `mod_sales_proposals` | N:1 | Conversa pode referenciar orçamento |

---

**Última Atualização:** 5 Março 2026
**Mantido por:** Equipe de Desenvolvimento
