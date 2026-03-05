# 🔀 Diagramas de Fluxo de Dados - Módulos

**Data:** 5 Março 2026 | **Versão:** 1.0

---

## 📊 Índice de Diagramas

1. [Fluxo Principal - Lead para Venda](#fluxo-principal)
2. [Arquitetura Multi-Tenant](#arquitetura-multi-tenant)
3. [Fluxo de Atendimento](#fluxo-de-atendimento)
4. [Fluxo de Marketing & IA](#fluxo-de-marketing--ia)
5. [Fluxo de Estoque](#fluxo-de-estoque)
6. [Integração n8n](#integração-n8n)
7. [Fluxo de Pagamento](#fluxo-de-pagamento)
8. [Diagrama de Relações Entre Tabelas](#diagrama-de-relações)

---

## 🎯 FLUXO PRINCIPAL

### Lead → Cliente → Orçamento → Venda → Fatura

```mermaid
graph TD
    A["👤 Lead Import"] --> B["📝 mod_crm_leads"]
    B --> C{Lead<br/>Qualificado?}
    C -->|SIM| D["✅ Create Customer"]
    C -->|NÃO| E["❌ Reject"]

    D --> F["👥 mod_crm_customers"]
    F --> G["📋 New Quotation"]
    G --> H["💰 mod_sales_proposals"]

    H --> I["🛒 Add Items"]
    I --> J["📦 mod_sales_proposal_items"]
    J --> K["🔍 Check Stock"]
    K --> L{Stock<br/>Available?}

    L -->|SIM| M["✅ Approve Quote"]
    L -->|NÃO| N["⚠️ Purchase Order"]

    M --> O["📊 mod_sales_proposals<br/>(status: approved)"]
    O --> P["🏭 Create Production<br/>Order"]
    P --> Q["📦 Deduct Stock"]
    Q --> R["📉 mod_catalog_items<br/>(stock_quantity-=qty)"]

    O --> S["💳 Create Invoice"]
    S --> T["💵 mod_financeiro<br/>_contas_receber"]
    T --> U["💰 Payment Received"]
    U --> V["✔️ mod_financeiro<br/>_pagamentos"]

    V --> W["🎉 Sale Complete"]

    style A fill:#ff9999
    style B fill:#ffcccc
    style H fill:#99ccff
    style J fill:#99ffcc
    style T fill:#ffff99
    style W fill:#99ff99
```

---

## 🏢 ARQUITETURA MULTI-TENANT

### Isolamento por Empresa (hub_company_id)

```mermaid
graph TB
    User["👤 User<br/>(JWT Token)"]
    Auth["🔐 Auth<br/>(Supabase)"]

    User -->|Login| Auth
    Auth -->|JWT| Scope["📍 useCompanyScope<br/>(extract companyId)"]

    Scope -->|companyId| RLS["🔒 RLS Policy<br/>(hub_company_id =<br/>user_company)"]

    RLS -->|Filter| DB["🗄️ Database<br/>(Postgres)"]

    DB -->|Returns<br/>filtered| Leads["📝 Leads<br/>(user_company only)"]
    DB -->|Returns<br/>filtered| Customers["👥 Customers<br/>(user_company only)"]
    DB -->|Returns<br/>filtered| Products["📦 Products<br/>(user_company only)"]

    style User fill:#ffcccc
    style Auth fill:#ff9999
    style Scope fill:#ffff99
    style RLS fill:#ffff99
    style DB fill:#99ccff
    style Leads fill:#ccffcc
    style Customers fill:#ccffcc
    style Products fill:#ccffcc
```

**Garantias:**
- ✅ Usuário A só vê dados de Empresa A
- ✅ Usuário B só vê dados de Empresa B
- ✅ RLS policy automaticamente filtra

---

## 📞 FLUXO DE ATENDIMENTO

### Chat → Contexto → Resolução

```mermaid
graph LR
    A["📱 Mensagem<br/>Recebida"] -->|n8n Webhook| B["🔗 Webhook<br/>Trigger"]
    B -->|Parse| C["📝 Extract<br/>Sender Info"]

    C --> D{Sender<br/>Encontrado?}
    D -->|SIM| E["🔍 Search Customer"]
    D -->|NÃO| F["➕ Create New<br/>Customer"]

    E -->|SELECT| G["👥 mod_crm<br/>_customers"]
    F -->|INSERT| G

    G -->|customer_id| H["📧 Search Context"]
    H -->|SELECT Recent| I["💬 mod_sales<br/>_proposals"]
    H -->|SELECT Recent| J["📞 Previous<br/>_messages"]

    I --> K["📌 Context Panel"]
    J --> K
    G --> K

    K --> L["👨‍💼 Agent<br/>Responds"]
    L -->|INSERT| M["💬 mod_atendimento<br/>_messages"]
    M -->|POST| N["📤 Send via<br/>Provider"]
    N -->|WhatsApp/<br/>Email| O["📱 Customer<br/>Receives"]

    O -->|Feedback| P["⭐ Satisfaction<br/>Score"]
    P -->|INSERT| Q["📊 mod_atendimento<br/>_satisfaction"]

    style A fill:#ff9999
    style B fill:#ffcccc
    style K fill:#ffff99
    style L fill:#99ffcc
    style N fill:#99ccff
    style O fill:#ccffcc
```

**Dados Usados:**
- `mod_atendimento_conversations` - Chat principal
- `mod_atendimento_messages` - Histórico
- `mod_crm_customers` - Info cliente
- `mod_sales_proposals` - Context da venda
- `mod_atendimento_status` - Status da conversa

---

## 🎨 FLUXO DE MARKETING & IA

### User Request → n8n → IA → Salvar → Agendar

```mermaid
graph TD
    User["👤 User Request<br/>(copywriter, content, etc)"]

    User -->|POST| API["🔗 Backend API<br/>/api/marketing/{service}"]

    API -->|Extract| Params["📋 Parameters<br/>(topic, audience, etc)"]

    Params -->|n8n<br/>Webhook| N8N["⚙️ n8n<br/>Workflow"]

    N8N -->|Prompt| IA["🤖 IA<br/>(OpenAI/<br/>Claude)"]

    IA -->|Response| Content["📝 Generated<br/>Content"]

    Content -->|Save| DB1["💾 mod_marketing<br/>_posts"]
    Content -->|Save| DB2["💾 mod_marketing<br/>_support_materials"]

    DB1 --> Schedule["📅 Schedule<br/>Publication"]
    DB2 --> Schedule

    Schedule -->|INSERT| Calendar["📆 mod_marketing<br/>_calendar"]

    Calendar -->|Trigger at<br/>scheduled time| N8N2["⚙️ n8n<br/>Publish"]

    N8N2 -->|Post| Social["📱 Social Media<br/>(Instagram, FB, etc)"]

    Social -->|Notification| User

    style User fill:#ff9999
    style API fill:#ffcccc
    style N8N fill:#ffff99
    style IA fill:#99ff99
    style Content fill:#99ffcc
    style DB1 fill:#99ccff
    style DB2 fill:#99ccff
    style Social fill:#ccffcc
```

**Fluxo:**
1. Usuário clica "Gerar Copywriting"
2. Backend faz POST para n8n
3. n8n chama OpenAI/Claude
4. Resultado salvo em `mod_marketing_posts`
5. Agendado em `mod_marketing_calendar`
6. n8n publica automaticamente na hora

---

## 📦 FLUXO DE ESTOQUE

### Entrada → Saída → Saldo

```mermaid
graph TB
    subgraph Entrada["📥 ENTRADA (Compra)"]
        A["🛒 Purchase Order"] -->|INSERT| B["📝 mod_estoque<br/>_movimentacoes<br/>(type: entrada)"]
        B -->|SELECT product_id| C["📦 mod_catalog<br/>_items"]
        B -->|qty| D["➕ UPDATE<br/>stock_quantity<br/>+= qty"]
        D --> C
    end

    subgraph Saida["📤 SAÍDA (Venda)"]
        E["✅ Quotation<br/>Approved"] -->|SELECT| F["📦 mod_catalog<br/>_items"]
        F -->|Check| G{Stock<br/>Suficiente?}
        G -->|SIM| H["📝 INSERT<br/>estoque_movimentacoes<br/>(type: saída)"]
        G -->|NÃO| I["⚠️ Purchase<br/>Order Alert"]
        H -->|qty| J["➖ UPDATE<br/>stock_quantity<br/>-= qty"]
        J --> K["📦 mod_catalog<br/>_items"]
    end

    subgraph Consulta["🔍 CONSULTA (Relatório)"]
        L["📊 Stock Report"] -->|SELECT<br/>stock_quantity| M["📦 mod_catalog<br/>_items"]
        L -->|SELECT SUM| N["📝 mod_estoque<br/>_movimentacoes<br/>(GROUP BY type)"]
        M --> O["📈 Saldo<br/>Atual"]
        N --> O
    end

    C --> O
    K --> O

    style A fill:#ff9999
    style B fill:#ffcccc
    style E fill:#99ccff
    style H fill:#ffcccc
    style L fill:#99ff99
    style O fill:#99ffcc
```

**Tabelas:**
- `mod_catalog_items` - Stock_quantity (saldo atual)
- `mod_estoque_movimentacoes` - Histórico completo

---

## 🔗 INTEGRAÇÃO n8n

### Webhooks → Triggers → Actions

```mermaid
graph LR
    A["🌐 External<br/>Event"] -->|Webhook| B["🔔 n8n<br/>Trigger"]

    B -->|Parse Data| C["📋 Extract<br/>Info"]

    C --> D{Tipo de<br/>Evento?}

    D -->|New Lead| E["➕ CREATE<br/>mod_crm_leads"]
    D -->|Quote Status| F["📊 UPDATE<br/>mod_sales_proposals"]
    D -->|Payment| G["💳 CREATE<br/>mod_financeiro"]
    D -->|Message| H["💬 CREATE<br/>mod_atendimento_messages"]

    E --> I["📬 Notification"]
    F --> I
    G --> I
    H --> I

    I -->|Email<br/>WhatsApp<br/>Slack| J["👤 User<br/>Receives"]

    style A fill:#ff9999
    style B fill:#ffff99
    style D fill:#ffff99
    style E fill:#99ccff
    style F fill:#99ccff
    style G fill:#99ccff
    style H fill:#99ccff
    style I fill:#99ff99
    style J fill:#ccffcc
```

**Webhooks Principais:**
1. `POST /webhook/leads` - Novo lead
2. `POST /webhook/quotation-status` - Status orçamento
3. `POST /webhook/payment` - Pagamento recebido
4. `POST /webhook/message` - Nova mensagem

---

## 💳 FLUXO DE PAGAMENTO

### Orçamento Aprovado → Fatura → Recebimento

```mermaid
graph TD
    A["✅ Quotation<br/>Approved"] --> B["📝 mod_sales<br/>_proposals<br/>(status: approved)"]

    B -->|total| C["💵 CREATE<br/>Invoice"]

    C --> D["📄 mod_financeiro<br/>_contas_receber"]

    D --> E["📅 Check Due Date"]

    E --> F{Data<br/>Vencimento}

    F -->|Pendente| G["⏳ PENDING"]
    F -->|Vencido| H["❌ OVERDUE"]

    G --> I["💳 Customer<br/>Pays"]
    H --> I

    I -->|Partial| J["🔄 Partial<br/>Payment"]
    I -->|Full| K["✔️ Full<br/>Payment"]

    J --> L["📊 UPDATE Status<br/>to PARTIAL"]
    K --> M["📊 UPDATE Status<br/>to PAID"]

    J -->|INSERT| N["💰 mod_financeiro<br/>_pagamentos"]
    K -->|INSERT| N

    L --> O["💼 Accounting<br/>Entry"]
    M --> O

    O -->|Journal| P["📑 General<br/>Ledger"]

    style A fill:#ff9999
    style D fill:#ffcccc
    style E fill:#ffff99
    style I fill:#99ff99
    style N fill:#99ccff
    style P fill:#ccffcc
```

**Status Possíveis:**
- `PENDENTE` - Aguardando pagamento
- `PARCIAL` - Pagamento recebido (parcial)
- `PAGO` - Quitado
- `ATRASADO` - Vencido

---

## 🗂️ DIAGRAMA DE RELAÇÕES

### Principais Relacionamentos (ER Simplificado)

```mermaid
erDiagram
    COMPANIES ||--o{ USERS : have
    COMPANIES ||--o{ LEADS : contains
    COMPANIES ||--o{ CUSTOMERS : contains
    COMPANIES ||--o{ PRODUCTS : contains

    USERS ||--o{ CONVERSATIONS : initiates
    CONVERSATIONS ||--o{ MESSAGES : has

    LEADS ||--o{ CUSTOMERS : converts_to
    CUSTOMERS ||--o{ QUOTATIONS : requests

    QUOTATIONS ||--o{ QUOTE_ITEMS : contains
    PRODUCTS ||--o{ QUOTE_ITEMS : referenced_in

    QUOTATIONS ||--o{ INVOICES : generates
    INVOICES ||--o{ PAYMENTS : receives

    PRODUCTS ||--o{ STOCK_MOVEMENTS : tracked_by
    COMPANIES ||--o{ STOCK_MOVEMENTS : scope

    QUOTATIONS ||--o{ PRODUCTION_ORDERS : triggers
    PRODUCTION_ORDERS ||--o{ STOCK_MOVEMENTS : creates

    CAMPAIGNS ||--o{ POSTS : contains
    POSTS ||--o{ CALENDAR : scheduled_in

    COMPANIES : int id PK
    COMPANIES : string name
    COMPANIES : string code

    USERS : int id PK
    USERS : int company_id FK
    USERS : string role

    LEADS : int id PK
    LEADS : int company_id FK
    LEADS : string status

    CUSTOMERS : int id PK
    CUSTOMERS : int company_id FK
    CUSTOMERS : string name

    PRODUCTS : int id PK
    PRODUCTS : int company_id FK
    PRODUCTS : float stock_quantity

    QUOTATIONS : int id PK
    QUOTATIONS : int company_id FK
    QUOTATIONS : int customer_id FK
    QUOTATIONS : string status
    QUOTATIONS : float total

    QUOTE_ITEMS : int id PK
    QUOTATIONS : int product_id FK

    INVOICES : int id PK
    INVOICES : int quotation_id FK
    INVOICES : string status

    PAYMENTS : int id PK
    PAYMENTS : int invoice_id FK
    PAYMENTS : float amount
    PAYMENTS : string method
```

---

## 🎯 FLUXO DE DECISÃO

### Verificações Antes de Cada Operação

```mermaid
graph TD
    A["🚀 Operation<br/>Start"] --> B{User<br/>Authenticated?}

    B -->|NÃO| C["❌ Redirect to<br/>Login"]
    B -->|SIM| D{User has<br/>Access to<br/>Company?}

    D -->|NÃO| E["❌ Access<br/>Denied"]
    D -->|SIM| F{Operation<br/>Type?}

    F -->|SELECT| G["🔍 Read"]
    F -->|INSERT| H["➕ Create"]
    F -->|UPDATE| I["🔄 Update"]
    F -->|DELETE| J["❌ Delete"]

    G --> K["✅ Apply RLS<br/>Filter"]
    H --> L{Required<br/>Fields<br/>Valid?}
    I --> M{Update<br/>Allowed?}
    J --> N{Delete<br/>Allowed?}

    L -->|NÃO| O["❌ Validation<br/>Error"]
    L -->|SIM| P["➕ INSERT"]

    M -->|NÃO| Q["❌ Permission<br/>Denied"]
    M -->|SIM| R["🔄 UPDATE"]

    N -->|NÃO| S["❌ Cannot<br/>Delete"]
    N -->|SIM| T["❌ DELETE"]

    K --> U["✅ Return<br/>Data"]
    P --> V["✅ Record<br/>Created"]
    R --> W["✅ Record<br/>Updated"]
    T --> X["✅ Record<br/>Deleted"]

    U --> Y["📊 Log<br/>Action"]
    V --> Y
    W --> Y
    X --> Y

    O --> Z["⚠️ Response<br/>Error"]
    Q --> Z
    S --> Z

    style A fill:#ff9999
    style B fill:#ffcccc
    style F fill:#ffff99
    style U fill:#99ff99
    style V fill:#99ff99
    style W fill:#99ff99
    style Z fill:#ff6666
```

---

## 🔀 FLUXO DE SINCRONIZAÇÃO

### Real-time com Supabase Realtime

```mermaid
graph LR
    A["📝 Data<br/>Changed"] -->|Row Update| B["🗄️ Database<br/>(Postgres)"]

    B -->|WAL Event| C["📡 Supabase<br/>Realtime"]

    C -->|Broadcast| D["🎧 Listener 1<br/>(Client A)"]
    C -->|Broadcast| E["🎧 Listener 2<br/>(Client B)"]
    C -->|Broadcast| F["🎧 Listener N<br/>(Client N)"]

    D -->|Receive<br/>Update| G["🔄 React Query<br/>Cache"]
    E -->|Receive<br/>Update| H["🔄 React Query<br/>Cache"]
    F -->|Receive<br/>Update| I["🔄 React Query<br/>Cache"]

    G -->|Re-render| J["📱 UI Update<br/>A"]
    H -->|Re-render| K["📱 UI Update<br/>B"]
    I -->|Re-render| L["📱 UI Update<br/>N"]

    style A fill:#ff9999
    style B fill:#ffcccc
    style C fill:#ffff99
    style D fill:#99ccff
    style E fill:#99ccff
    style F fill:#99ccff
    style J fill:#99ff99
    style K fill:#99ff99
    style L fill:#99ff99
```

---

## 📊 TABELA DE FLUXOS

| Fluxo | Início | Fim | Tabelas | Tempo |
|-------|--------|-----|---------|-------|
| Lead → Venda | Lead import | Fatura paga | 8 | 2-30 dias |
| Atendimento | Msg recebida | Resolvido | 5 | Minutos |
| Marketing IA | User request | Publicado | 4 | Segundos-horas |
| Estoque | Entrada/Saída | Saldo | 2 | Real-time |
| Pagamento | Invoice criado | Quitado | 3 | Dias |

---

**Versão:** 1.0
**Última Atualização:** 5 Março 2026
**Diagramas:** 8 principais + sub-fluxos
