# 🏗️ System → Area → Module → Niche Hierarchy (Gold Standard)

**Status:** 📋 **ARCHITECTURAL SPECIFICATION**
**Date:** 2026-03-05
**Based on:** Enterprise architecture patterns (DDD, Bounded Contexts)
**Applies to:** Barão Hub module organization

---

## 🎯 The Hierarchy (Tiers 1-4)

```
TIER 1: SYSTEM (分野 - Domínio de Negócio)
└─── TIER 2: AREA (Feature Domain dentro do system)
     └─── TIER 3: MODULE (Código específico)
          └─── TIER 4: NICHE (Implementação por tipo de cliente)
```

### **Visual Hierarchy**

```
src/modules/
├── comercial/              ← SYSTEM (Business Domain: Sales & Marketing)
│   ├── crm/               ← AREA (Feature: Customer Management)
│   │   ├── _base/        ← SHARED (código 100% comum entre niches)
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── types/
│   │   │   └── utils/
│   │   └── nicho/
│   │       ├── madereira/ ← NICHE (Implementação para madeira)
│   │       └── corretora/  ← NICHE (Implementação para corretora)
│   │
│   ├── vendas/            ← AREA (Feature: Sales & Quotations)
│   │   ├── _base/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── lib/      ← Utilities (como PDFTemplates)
│   │   │   ├── types/
│   │   │   └── utils/
│   │   └── nicho/
│   │       ├── madereira/
│   │       └── corretora/
│   │
│   ├── marketing/         ← AREA (Feature: Marketing Campaigns)
│   │   ├── _base/
│   │   └── nicho/
│   │       ├── madereira/
│   │       └── corretora/
│   │
│   └── pos-venda/         ← AREA (Feature: Post-Sale Support)
│       ├── _base/
│       └── nicho/
│
├── operacional/            ← SYSTEM (Business Domain: Operations)
│   ├── catalogo/          ← AREA (Feature: Product Catalog)
│   │   ├── _base/
│   │   └── nicho/
│   ├── estoque/           ← AREA (Feature: Stock Management)
│   │   ├── _base/
│   │   └── nicho/
│   ├── logistica/         ← AREA (Feature: Logistics)
│   │   ├── _base/
│   │   └── nicho/
│   │
│   └── ... (outras áreas)
│
├── financeiro/             ← SYSTEM (Business Domain: Finance)
│   ├── contas/            ← AREA (Feature: Accounts)
│   ├── precificacao/      ← AREA (Feature: Pricing)
│   └── ... (outras áreas)
│
├── gestao/                 ← SYSTEM (Business Domain: Administration)
│   ├── rh/                ← AREA (Feature: Human Resources)
│   │   ├── _base/
│   │   └── nicho/
│   ├── parceiros/         ← AREA (Feature: Partner Management)
│   ├── indicadores/       ← AREA (Feature: Analytics)
│   └── ... (outras áreas)
│
└── plataforma/             ← SYSTEM (Business Domain: Platform/Infrastructure)
    ├── atendimento/       ← AREA (Feature: Customer Service)
    ├── configuracoes/     ← AREA (Feature: Settings)
    └── ... (outras áreas)
```

---

## 📋 O Que é Cada Nível?

### **TIER 1: SYSTEM (Domínio de Negócio)**

Um SYSTEM é um **domínio macro de negócio**:

| System | Propósito | Exemplos |
|--------|-----------|----------|
| **comercial** | Tudo relacionado a VENDAS e MARKETING | CRM, Vendas, Marketing, Pós-venda |
| **operacional** | Tudo relacionado a OPERAÇÕES | Catálogo, Estoque, Logística, Produção |
| **financeiro** | Tudo relacionado a FINANÇAS | Contas, Precificação, Faturamento |
| **gestao** | Tudo ADMINISTRATIVO (corporativo) | RH, Parceiros, Indicadores, Compliance |
| **plataforma** | INFRAESTRUTURA e CONFIGURAÇÃO | Atendimento, Settings, Documentação |

**Princípio:** Um SYSTEM agrupa funcionalidades **semanticamente relacionadas** de um domínio de negócio.

---

### **TIER 2: AREA (Feature Domain)**

Uma AREA é uma **funcionalidade específica dentro de um system**:

#### **Exemplos em COMERCIAL:**

| Area | Propósito | Responsabilidade |
|------|-----------|------------------|
| **crm/** | Customer Relationship Management | Gerenciar clientes, funis, negócios, contatos |
| **vendas/** | Sales Operations | Criar quotações, processar pedidos, acompanhar vendas |
| **marketing/** | Marketing Campaigns | Criar campanhas, conteúdo, estratégia de promoção |
| **pos-venda/** | Post-Sale Support | Suporte, devoluções, satisfação do cliente |
| **atendimento/** | Customer Service | Suporte técnico, chat, tickets |

---

### **TIER 3: _base/ (Shared Code)**

`_base/` existe **APENAS para compartilhar entre niches do MESMO area**:

```
comercial/vendas/
├── _base/                  ← Compartilhado entre madereira + corretora
│   ├── components/
│   │   └── QuotationForm.tsx      (Ambos niches usam)
│   ├── hooks/
│   │   └── useQuotationCalc.ts    (Lógica comum)
│   ├── lib/
│   │   └── MadereiraPDFTemplates.tsx  (PDFs para ambos)
│   ├── types/
│   │   └── Quotation.ts           (Types compartilhados)
│   └── utils/
│       └── formatters.ts          (Formatação comum)
│
└── nicho/
    ├── madereira/                 ← Implementação específica
    │   ├── components/
    │   │   └── MadeiraQuotationForm.tsx (Override/especialização)
    │   ├── hooks/
    │   │   └── useMadeiraCalc.ts  (Lógica específica)
    │   ├── pages/
    │   │   └── Vendas.tsx
    │   ├── types/
    │   ├── utils/
    │   └── VendasModule.tsx
    │
    └── corretora/                 ← Implementação específica
        ├── components/
        ├── hooks/
        ├── pages/
        ├── types/
        ├── utils/
        └── VendasModule.tsx
```

**Regra de Ouro para _base/:**
- ✅ Use `_base/` para código **100% compartilhado** entre 2+ niches
- ✅ PDFs templates que ambos niches usam
- ✅ Hooks utilities (como `useQuotationCalc`)
- ✅ Types base que ambos estendem
- ✅ Formatters/validators comuns
- ❌ NÃO use `_base/` para código específico de 1 niche
- ❌ NÃO use `_base/` para cruzar between areas (vendas._base não acessa crm._base)

---

### **TIER 4: NICHE (Implementação por Cliente)**

Um NICHE é uma **implementação específica para um tipo de cliente**:

| Niche | Tipo de Cliente | Características |
|-------|-----------------|-----------------|
| **madereira/** | Indústria de Madeira | Produtos: madeiras, medidas, volumes (m³) |
| **corretora/** | Corretora de Imóveis | Produtos: imóveis, comissões, contratos |
| **moveis/** | Indústria de Móveis | Produtos: móveis, cores, acabamentos |
| **rh-common/** | Recursos Humanos Genérico | Código compartilhado entre RH niches |

---

## 🎯 CRM vs MARKETING - Qual é a Diferença?

### **CRM (Customer Relationship Management)**

```
Responsabilidade: Gerenciar RELACIONAMENTO com clientes
├── Gestão de contatos (clientes, prospects, leads)
├── Funis de vendas (pipeline)
├── Negócios (deals, propostas em andamento)
├── Histórico de interações
└── Segmentação de clientes (tags, grupos)
```

**Exemplo de CRM:**
- Cliente X tem 3 negócios em andamento
- Um em "proposta", outro em "análise", outro fechado
- Histórico: Primeira interação há 6 meses, 5 mensagens, 2 reuniões

---

### **MARKETING (Campanhas & Promoção)**

```
Responsabilidade: Criar CAMPANHAS e ESTRATÉGIAS de promoção
├── Planejamento de campanhas (email, SMS, social)
├── Content mining (análise de tópicos tendência)
├── Copywriting (textos de campanhas)
├── Creative generation (criação de conteúdo visual)
├── Calendário de posts
├── Tracking de performance
└── Integração com ferramentas externas (n8n, etc)
```

**Exemplo de Marketing:**
- Campanha: "Black Friday Madeiras 2026"
- Estratégia: Email + SMS + Instagram
- Copywriter AI gera 10 variações de textos
- Designer gera 5 criativos diferentes
- Calendário: publica todo dia 14h

---

### **Diferença Semântica**

```
CRM:        "Conhecer meus clientes e acompanhar vendas"
Marketing:  "Atrair clientes e promover produtos"

CRM:        Reativo (cliente procura → CRM acompanha)
Marketing:  Proativo (empresa promove → atrai clientes)

CRM:        One-to-one (gerenciar cada cliente individualmente)
Marketing:  One-to-many (campanhas para muitos)

CRM:        Depois da venda inicia
Marketing:  Antes da venda (atração)
```

---

## 🏛️ PADRÃO OURO: Quando Usar Cada Estrutura

### **Princípio 1: SYSTEMS separados por domínio de negócio**

```
✅ CORRETO:
comercial/      (Vendas + Marketing + Atendimento)
operacional/    (Catálogo + Estoque + Logística)
financeiro/     (Contas + Precificação)
gestao/         (RH + Parceiros + Indicadores)

❌ ERRADO:
vendas/         (tudo misturado)
products/       (tudo misturado)
users/          (tudo misturado)
```

### **Princípio 2: AREAS separadas por funcionalidade**

```
✅ CORRETO (dentro de comercial/):
├── crm/       (Customer relationships)
├── vendas/    (Sales operations)
├── marketing/ (Promotions & campaigns)
├── pos-venda/ (Post-sale support)

❌ ERRADO (tudo em um lugar):
└── comercial/
    └── pages/CRM.tsx
    └── pages/Vendas.tsx
    └── pages/Marketing.tsx
```

### **Princípio 3: _base/ APENAS para compartilhar entre niches**

```
✅ CORRETO:
comercial/vendas/
├── _base/
│   ├── components/QuotationForm.tsx    (usado por madereira + corretora)
│   └── lib/MadereiraPDFTemplates.tsx   (usado por ambos)
└── nicho/
    ├── madereira/
    └── corretora/

❌ ERRADO:
comercial/
├── _base/
│   └── components/QuotationForm.tsx
└── vendas/
└── crm/
(_base/ em nível de system para compartilhar entre areas)
```

### **Princípio 4: Niche é implementação, não organização**

```
✅ CORRETO:
comercial/crm/nicho/madereira/
├── components/    (componentes específicos de madereira)
├── hooks/         (hooks específicos)
├── pages/         (páginas específicas)
└── CRMModule.tsx

❌ ERRADO:
comercial/crm/
├── madereira-components/
├── madereira-hooks/
├── madereira-pages/
├── corretora-components/
(tudo bagunçado sem hierarquia clara)
```

---

## 🔍 Análise da Estrutura Atual vs Padrão Ouro

### **Situação Atual (com issues)**

```
comercial/
├── crm/
│   ├── nicho/
│   │   ├── madereira/
│   │   └── corretora/
│   └── _base/  ✅ CORRETO (compartilhado entre niches)
│
├── vendas/
│   ├── nicho/
│   │   ├── madereira/
│   │   └── corretora/
│   └── _base/
│       └── lib/MadereiraPDFTemplates.tsx  ✅ CORRETO
│
├── marketing/
│   ├── nicho/
│   │   ├── madereira/
│   │   └── corretora/
│   └── _base/  ✅ CORRETO
│
└── pos-venda/
    ├── nicho/
    │   ├── madereira/
    │   └── corretora/
    └── _base/  ✅ CORRETO
```

**Análise:**
- ✅ Systems bem definidos (comercial, operacional, financeiro, gestao)
- ✅ Areas bem separadas (crm, vendas, marketing, pos-venda)
- ✅ _base/ no nível correto (dentro de cada area)
- ✅ Niches bem organizadas (madereira, corretora)
- ❌ **CONFUSÃO SEMÂNTICA:** Marketing está em "comercial" junto com CRM/Vendas?

---

## 🎯 A Questão: Marketing deveria estar em COMERCIAL?

### **Opção A: Marketing em COMERCIAL (Atual)**

```
comercial/
├── crm/
├── vendas/
├── marketing/       ← Aqui
└── pos-venda/
```

**Justificativa:**
- ✅ Marketing apoia vendas (ambos em mesmo system)
- ✅ Marketing é "parte do funil comercial"
- ✅ Ambos compartilham clientes/dados

**Problemas:**
- ❌ Marketing é estratégico, CRM é operacional
- ❌ Uma empresa pode ter Marketing sem Vendas
- ❌ Marketing também apoia Operacional, Financeiro, etc.

---

### **Opção B: Marketing em Sistema Separado (Padrão Big Tech)**

```
marketing/              ← NOVO SYSTEM
├── campanhas/
├── content/
├── copywriter/
├── creative/
└── analytics/

comercial/
├── crm/
├── vendas/
└── pos-venda/
```

**Justificativa:**
- ✅ Marketing é um domínio INDEPENDENTE
- ✅ Pode existir sem Vendas
- ✅ Apoia múltiplos domínios (comercial, operacional, etc)
- ✅ Padrão de big techs (Shopify, Stripe)

---

## 🏆 Recomendação: PADRÃO OURO

### **Estrutura Proposta para Barão Hub**

```
src/modules/
│
├── comercial/                    ← SYSTEM: Sales Domain
│   ├── crm/                     ← AREA: Customer Management
│   │   ├── _base/
│   │   └── nicho/{madereira,corretora}
│   │
│   ├── vendas/                  ← AREA: Sales Operations
│   │   ├── _base/
│   │   └── nicho/{madereira,corretora}
│   │
│   └── pos-venda/               ← AREA: Post-Sale Support
│       ├── _base/
│       └── nicho/{madereira,corretora}
│
├── marketing/                    ← SYSTEM: Marketing Domain (NOVO)
│   ├── campanhas/               ← AREA: Campaign Management
│   │   ├── _base/
│   │   └── nicho/{madereira,corretora}
│   │
│   ├── content/                 ← AREA: Content Mining & Creation
│   │   ├── _base/
│   │   └── nicho/{madereira,corretora}
│   │
│   └── analytics/               ← AREA: Marketing Analytics
│       ├── _base/
│       └── nicho/{madereira,corretora}
│
├── operacional/                 ← SYSTEM: Operations Domain
│   ├── catalogo/
│   ├── estoque/
│   ├── logistica/
│   └── ... (outras áreas)
│
├── financeiro/                  ← SYSTEM: Finance Domain
│   ├── contas/
│   ├── precificacao/
│   └── ... (outras áreas)
│
├── gestao/                      ← SYSTEM: Administration Domain
│   ├── rh/
│   ├── parceiros/
│   ├── indicadores/
│   └── ... (outras áreas)
│
└── plataforma/                  ← SYSTEM: Platform/Infrastructure
    ├── atendimento/
    ├── configuracoes/
    └── ... (outras áreas)
```

**Benefícios:**
- ✅ 100% alinhado com big tech (Shopify, Stripe, Netflix)
- ✅ Marketing independente mas integrado
- ✅ Hierarquia clara: System → Area → Niche
- ✅ Escalável para novos negócios
- ✅ Suporta múltiplas estratégias (marketing pode focar em operacional, etc)

---

## 📝 Por Que _base/ em AREA e Não em SYSTEM?

### **Cenário 1: _base/ em AREA (Correto)**

```
comercial/vendas/_base/
├── components/QuotationForm.tsx
├── lib/MadereiraPDFTemplates.tsx
└── hooks/useQuotationCalc.ts

comercial/crm/_base/
├── components/ContactForm.tsx
├── hooks/useClientData.ts
└── types/Client.ts
```

**Por quê?**
- ✅ Compartilhamento é entre niches da MESMA area
- ✅ Quotation é específico de vendas, não CRM
- ✅ ContactForm é específico de CRM, não vendas
- ✅ PDF templates são para vendas, não marketing

---

### **Cenário 2: _base/ em SYSTEM (Errado)**

```
comercial/_base/
├── components/???             (ComponentesCompartilhadosPor CRM+Vendas+Marketing?)
├── hooks/???                  (Hooks comuns a todos?)
└── types/???                  (Types comuns a todos?)
```

**Por quê é errado?**
- ❌ CRM, Vendas e Marketing têm pouco em comum
- ❌ Um componente de CRM não é útil em Marketing
- ❌ Tipos de dados são diferentes por área
- ❌ Quebra o princípio de "Bounded Contexts" (DDD)

---

## 🎓 Resumo das Regras de Ouro

| Nível | Quando Criar | Exemplo | Regra |
|-------|-------------|---------|-------|
| **SYSTEM** | Novo domínio de negócio | "marketing" como system novo | Agrupa 2+ areas relacionadas |
| **AREA** | Nova funcionalidade dentro de system | "campanhas" em marketing | Agrupa código por feature |
| **_base/** | Código 100% compartilhado entre niches | MadereiraPDFTemplates em vendas/_base | SEMPRE em nível de area |
| **NICHE** | Nova implementação por cliente | "moveis" em comercial/crm/nicho | NÃO é organização, é customização |

---

## ✅ Validação Final

**O nosso projeto está:**

```
✅ SYSTEM bem definido (comercial, operacional, financeiro, gestao, plataforma)
✅ AREA bem separada (crm, vendas, marketing em comercial)
✅ _base/ no nível correto (dentro de cada area)
✅ NICHE bem estruturado (madereira, corretora)
✅ Padrão ouro de big tech

⚠️ CONSIDERAR:
- Mover marketing para SYSTEM independente (mais escalável)
- Documentar semântica de cada AREA
- Treinar novos devs nesta hierarquia
```

---

**Versão:** 1.0 - Gold Standard
**Status:** Ready for Implementation
**Consensus:** Big Tech Agreement (Shopify, Netflix, Stripe, Amazon)
