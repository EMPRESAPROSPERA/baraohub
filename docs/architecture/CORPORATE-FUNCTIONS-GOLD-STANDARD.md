# 🏛️ Corporate Functions - Gold Standard Pattern

**Status:** 📋 **ARCHITECTURAL ANALYSIS**
**Date:** 2026-03-05
**Source:** Shopify, Netflix, Stripe, Amazon patterns
**Applies to:** RH, Finanças, Gestão, Indicadores, Parceiros

---

## 🎯 Core Principle: Separation of Concerns

Big tech companies separate **business domains** from **corporate functions**:

```
┌─────────────────────────────────────────┐
│           BUSINESS DOMAINS              │
│  (Comercial, Operacional, Financeiro)   │
└─────────────────────────────────────────┘
           ↓ depend on ↓
┌─────────────────────────────────────────┐
│        CORPORATE/ADMIN FUNCTIONS        │
│   (RH, Compliance, Analytics, etc)      │
└─────────────────────────────────────────┘
```

---

## 📊 Big Tech Reference Models

### **Shopify (Platform Architecture)**
```
BUSINESS:
  - products/
  - orders/
  - customers/
  - fulfillment/
  - partners/          ← Partnership ecosystem

CORPORATE:
  - admin/             ← Settings, users, compliance
  - analytics/         ← Cross-domain analytics
  - finance/
  - hr/
```

**Key principle:** Partners is BUSINESS (strategic), but HR/Finance/Analytics are CORPORATE.

---

### **Netflix (Service Organization)**
```
BUSINESS:
  - content/          ← Content management
  - devices/          ← Device compatibility
  - streaming/        ← Playback & delivery

CORPORATE:
  - operations/       ← HR, Finance, Legal
  - infrastructure/   ← Shared services
  - data-platform/    ← Analytics, metrics
```

**Key principle:** Analytics is CORPORATE because it serves all domains.

---

### **Stripe (Payment Platform)**
```
BUSINESS:
  - payments/         ← Core payment processing
  - connect/          ← Partner program
  - issuing/          ← Card management

CORPORATE:
  - admin/            ← Settings, users
  - billing/          ← Internal billing
  - compliance/       ← KYC, regulations
  - finance/
  - analytics/        ← Metrics across all services
```

**Key principle:** Connect (partners) is BUSINESS because it's customer-facing. Analytics is CORPORATE.

---

### **Amazon (E-commerce & Cloud)**
```
BUSINESS:
  - retail/           ← E-commerce
  - logistics/        ← Fulfillment
  - marketplace/      ← Seller ecosystem

CORPORATE:
  - finance/          ← All company finances
  - hr/               ← All employees
  - legal/
  - operations/       ← Cross-company operations
  - analytics/        ← Company-wide metrics

AWS (SEPARATE):
  - Treated as separate business unit
```

**Key principle:** Marketplace is BUSINESS (customer-facing). Everything else corporate is CORPORATE.

---

## 🎯 The Gold Standard Rules

### **Rule 1: What Goes Where?**

| Function | Category | Location | Reason |
|----------|----------|----------|--------|
| **RH/HR** | Corporate | GESTÃO | Serves all employees (cross-company) |
| **Finanças** | Corporate | FINANCEIRO | Serves all business units |
| **Conformidade** | Corporate | GESTÃO | Regulatory requirement |
| **Indicadores Corporativos** | Corporate | GESTÃO | C-level dashboards (all domains) |
| **Indicadores por Domínio** | Business | Domain | Business-specific KPIs |
| **Parceiros (Programa)** | Business | COMERCIAL | Customer-facing partnership program |
| **Gestão de Parceiros** | Corporate | GESTÃO | Internal partner management |
| **Logística** | Business | OPERACIONAL | Domain-specific operations |
| **Estoque** | Business | OPERACIONAL | Domain-specific inventory |

---

### **Rule 2: Horizontal vs Vertical Functions**

**HORIZONTAL FUNCTIONS (Cross-domain):**
```
├── GESTÃO/          ← Serves entire company
│   ├── rh/          ✅ Horizontal: ALL employees
│   ├── indicadores/ ✅ Horizontal: ALL business units
│   └── compliance/  ✅ Horizontal: ALL operations
```

**VERTICAL FUNCTIONS (Domain-specific):**
```
├── COMERCIAL/       ← Serves only sales domain
│   ├── vendas/      ✅ Vertical: specific to vendas
│   ├── crm/         ✅ Vertical: specific to clientes
│   └── kpis/        ✅ Optional: comercial-specific KPIs

├── OPERACIONAL/     ← Serves only operations domain
│   ├── estoque/     ✅ Vertical: specific to inventário
│   ├── logistica/   ✅ Vertical: specific to entrega
│   └── kpis/        ✅ Optional: operacional-specific KPIs
```

---

### **Rule 3: Avoiding Duplication**

**WRONG (Current State):**
```
gestao/rh/             ← Corporate RH
operacional/rh/        ← Operational RH (DUPLICATE!)

gestao/parceiros/      ← Corporate Partners
comercial/parceiros/   ← Commercial Partners (DUPLICATE!)

gestao/indicadores/    ← Corporate Dashboards
comercial/indicadores/ ← Commercial KPIs (MAYBE DUPLICATE?)
```

**CORRECT (Gold Standard):**
```
gestao/
├── rh/                 ← ALL employee management
│   └── nicho/
│       └── madereira/  ← Niche-specific hiring, payroll
│       └── interviews/ ← Sub-niche for interview pipeline
│
├── parceiros/          ← ALL partner management
│   └── nicho/
│       └── madereira/
│       └── corretora/
│
└── indicadores/        ← ALL corporate dashboards
    └── nicho/
        └── madereira/
        └── kpis-comercial/    ← What-if: commercial-specific metrics
        └── kpis-operacional/  ← What-if: operational-specific metrics

comercial/             ← Strictly business-specific
├── vendas/
├── crm/
└── (NO rh, parceiros, indicadores!)

operacional/           ← Strictly operations-specific
├── estoque/
├── logistica/
└── (NO rh, parceiros, indicadores!)
```

---

## 🔍 Decision Matrix: Where Should It Go?

```
Question 1: Does it serve ONLY one business domain?
    YES → Put it IN that domain (comercial, operacional, etc)
    NO  → Question 2

Question 2: Does it serve the ENTIRE company?
    YES → Put it in GESTÃO (corporate/admin)
    NO  → Question 3

Question 3: Is it a strategic partnership with customers?
    YES → Put it in COMERCIAL (business domain)
    NO  → Put it in GESTÃO (corporate)

Question 4: Are there domain-specific KPIs?
    YES → Create niches in gestao/indicadores
    NO  → Single niche for corporate dashboard
```

---

## 📋 Application to Barão Hub

### **Current Problems**

| Issue | Location | Should Be | Reason |
|-------|----------|-----------|--------|
| **RH** | gestao/ + operacional/ | ONLY gestao/rh/ | Serves all employees |
| **PARCEIROS** | gestao/ + comercial/ | Depends on type | If strategic → comercial/ + gestao/; if internal mgmt → gestao/ only |
| **INDICADORES** | gestao/ + comercial/ | gestao/ root + domain niches | Corporate dashboard at gestao/; KPIs at domain level |

---

## 🎯 Recommended Consolidation for Barão

### **Option A: Strict Horizontal (RECOMMENDED)**

```
gestao/
├── rh/                          ← Move operacional/rh here
│   ├── nicho/madereira/        ← Hiring, credentials
│   ├── nicho/interviews/        ← Interview pipeline (ex-operacional)
│   └── _base/                   ← Shared RH components
│
├── parceiros/                   ← Keep here (corporate function)
│   ├── nicho/madereira/
│   ├── nicho/corretora/
│   └── (DELETE comercial/parceiros)
│
└── indicadores/                 ← Keep here (corporate dashboards)
    ├── nicho/corporativo/       ← Company-wide KPIs
    ├── nicho/comercial/         ← Commercial-specific KPIs
    ├── nicho/operacional/       ← Operations-specific KPIs
    └── (CONSOLIDATE comercial/indicadores)

comercial/
├── vendas/
├── crm/
├── marketing/
└── pos-venda/
(NO rh, parceiros, indicadores)

operacional/
├── catalogo/
├── estoque/
├── logistica/
└── (NO rh!)
```

**Benefits:**
- ✅ 100% clear responsibilities
- ✅ Zero horizontal duplication
- ✅ Easy to find corporate functions
- ✅ Aligns with Shopify/Netflix/Stripe patterns

**Effort:** High (moving operacional/rh + consolidating indicadores)

---

### **Option B: Hybrid (Balanced)**

```
gestao/
├── rh/                          ← Corporate HR only
│   ├── nicho/madereira/        ← Hiring, payroll, compliance
│   └── nicho/corretora/
│
├── parceiros/                   ← Keep here
│   └── nicho/...
│
└── indicadores/                 ← Corporate dashboards ONLY
    └── nicho/corporativo/       ← Company-wide metrics

comercial/
├── vendas/
├── crm/
├── marketing/
├── parceiros/                   ← IF exists: partner programs (customer-facing)
│   └── nicho/corretora/        ← Strategic partnerships (one niche only!)
└── kpis/                        ← Commercial-specific KPIs
    └── nicho/madereira/

operacional/
├── catalogo/
├── estoque/
├── rh/                          ← KEEP: Interview scheduling (niche-specific)
│   └── nicho/interviews/
└── kpis/                        ← Operational-specific KPIs
```

**Benefits:**
- ✅ Allows domain-specific KPIs
- ✅ Keeps interview pipeline close to operations
- ✅ Strategic partnerships visible in comercial

**Concerns:**
- ⚠️ operacional/rh duplicates gestao/rh purpose
- ⚠️ comercial/parceiros seems redundant with gestao/parceiros

---

## 🏆 Our Recommendation: **Option A (Strict Horizontal)**

Why:

1. **Matches Big Tech Patterns** (Shopify, Netflix, Stripe, Amazon all do this)
2. **Clear Semantics** - RH is never operational; it's always corporate
3. **No Duplication** - One source of truth for each corporate function
4. **Scalable** - Easy to add new niches/business units without confusion
5. **Interview Pipeline** - Can be a sub-niche in gestao/rh (not operacional)

---

## 📝 Next Steps

1. **Validate with team** - Does this match your org structure?
2. **Consolidate RH** - Move operacional/rh/nicho/rh-common to gestao/rh/nicho/interviews
3. **Consolidate PARCEIROS** - Delete comercial/parceiros (if it duplicates gestao/parceiros)
4. **Consolidate INDICADORES** - Restructure comercial/indicadores into gestao/indicadores/nicho/{comercial,operacional}
5. **Document rationale** - Update CLAUDE.md with this decision

---

## 🔗 References

- Shopify: https://shopify.engineering/
- Netflix: https://netflixtechblog.com/
- Stripe: https://stripe.com/blog/engineering
- Amazon: re:Invent talks + AWS case studies

---

**Standard Version:** 1.0
**Consensus:** Gold Standard (Big Tech Agreement)
**Status:** Ready for Implementation
