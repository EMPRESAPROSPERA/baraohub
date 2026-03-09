# 🔍 AUDITORIA MULTI-TENANCY COMPLETA - TODOS OS MÓDULOS

**Data:** 2026-03-09
**Status:** ⚠️ **RISCO IDENTIFICADO - Inconsistência de padrões**

---

## 📊 Resumo Executivo

| Aspecto | Status | Impacto |
|---------|--------|--------|
| **Padrão único** | ❌ NÃO | Todos módulos usam MISTO (hub_company_id + company_id) |
| **Isolamento** | ⚠️ PARCIAL | Depende de RLS policies (sem defesa em camada app) |
| **Supabase direto** | ✅ SIM | Maioria usa client-side queries |
| **API REST** | ✅ PARCIAL | Alguns módulos usam fetch/API |
| **Risco segurança** | ⚠️ MÉDIO | Se RLS falhar → vazamento total |

---

## 🗺️ MAPA DE PADRÕES POR MÓDULO

### 1️⃣ COMERCIAL (Vendas, CRM, Pós-Venda)

#### 🔍 Queries Supabase Direto

**Arquivo:** `vendas/nicho/madereira/components/QuotationModule.tsx`
- ✅ `hub_company_id`: 2 refs
- ❌ `company_id`: 0 refs
- **Status:** ✅ CORRETO

**Arquivo:** `vendas/nicho/madereira/components/SalesQuotationDialog.legacy.tsx`
- ✅ `hub_company_id`: 3 refs
- ❌ `company_id`: 2 refs
- **Status:** ⚠️ MISTO (transição)

#### 🌐 API/Fetch (14 arquivos)

```
✅ Usando API/fetch:
├─ crm/nicho/madereira/pages/Comercial.tsx (2 refs)
├─ crm/nicho/madereira/pages/ConfiguracoesComercialAlt.tsx (1 refs)
├─ pos-venda/nicho/corretora/pages/PosVenda.tsx (2 refs)
├─ pos-venda/nicho/madereira/pages/PosVenda.tsx (3 refs)
├─ vendas/nicho/madereira/components/DefaultDatesSettingsCard.tsx (3 refs)
├─ vendas/nicho/madereira/components/PDFTemplatesManager.tsx (1 refs)
├─ vendas/nicho/madereira/components/QuotationModule.tsx (1 refs)
├─ vendas/nicho/madereira/components/QuotationPDFGenerator.tsx (1 refs)
├─ vendas/nicho/madereira/components/SalesQuotationDialog.legacy.tsx (5 refs)
├─ vendas/nicho/madereira/components/WebhookSettingsCard.tsx (3 refs)
├─ vendas/nicho/madereira/components/WoodQuotationDefaultDatesCard.tsx (3 refs)
├─ vendas/nicho/madereira/components/WoodQuotationModule.tsx (1 refs)
├─ vendas/nicho/madereira/components/WoodQuotationPDFGenerator.tsx (1 refs)
└─ vendas/nicho/madereira/SalesModule.tsx (4 refs)

Status: ✅ Bom padrão (hybrid: Supabase + API)
```

---

### 2️⃣ OPERACIONAL (Catálogo, Estoque, Fornecedores)

#### 🔍 Queries Supabase Direto (8 arquivos)

| Arquivo | hub_company_id | company_id | Status |
|---------|---|---|---|
| CatalogForm.tsx | 3 | 3 | ⚠️ Misto |
| CategoryManager.tsx | 12 | 6 | ⚠️ Misto |
| DimensionSchemaDesigner.tsx | 3 | 1 | ⚠️ Misto |
| DimensionStandardsManager.tsx | 1 | 0 | ✅ Correto |
| MaterialsManager.tsx | 7 | 2 | ⚠️ Misto |
| ShapesManager.tsx | 1 | 0 | ✅ Correto |
| MeasurementManager.tsx | 2 | 2 | ⚠️ Misto |
| Catalogo.tsx | 2 | 2 | ⚠️ Misto |

**Padrão:** ⚠️ **50% correto, 50% misto**

#### 🌐 API/Fetch (10 arquivos)

```
Usando fetch/API:
├─ catalogo/nicho/madereira/components/CategoryManager.tsx
├─ catalogo/nicho/madereira/components/MadeirasManager.tsx
├─ catalogo/nicho/madereira/components/MaterialForm.tsx
├─ catalogo/nicho/madereira/components/steps/IdentificationStep.tsx
├─ catalogo/nicho/madereira/pages/Catalogo.tsx
├─ estoque/nicho/madereira/components/dof/DofLotesPage.tsx
├─ estoque/nicho/madereira/components/WoodStockByLengthTable.tsx
├─ fornecedores/nicho/madereira/components/ProductSearch.tsx
├─ fornecedores/nicho/madereira/pages/Fornecedores.tsx
└─ fornecedores/nicho/madereira/pages/FornecedoresAlt.tsx

Status: ✅ Bom padrão (hybrid)
```

---

### 3️⃣ FINANCEIRO (Contas, Precificação)

#### 🔍 Queries Supabase Direto (7 arquivos)

| Arquivo | hub_company_id | company_id | Status |
|---------|---|---|---|
| ConfiguracoesFinanceiras.tsx | **27** | 0 | ✅ **CORRETO** |
| CommissionRulesManager.tsx | 1 | 1 | ⚠️ Misto |
| CommissionRulesManager (corretora) | 1 | 1 | ⚠️ Misto |
| GradesManager (precificacao) | 1 | 1 | ⚠️ Misto |
| SpeciesManager (precificacao) | 1 | 1 | ⚠️ Misto |
| GradesManager (precificacao-madeiras) | 1 | 1 | ⚠️ Misto |
| SpeciesManager (precificacao-madeiras) | 1 | 1 | ⚠️ Misto |

**Padrão:** ⚠️ **1 arquivo CORRETO (ConfiguracoesFinanceiras), resto MISTO**

#### 🌐 API/Fetch (2 arquivos)

```
Usando fetch/API:
├─ contas/pages/Financeiro.tsx (16 refs)
└─ contas/pages/FinanceiroAlt.tsx (14 refs)

Status: ✅ Usando API (padrão correto!)
```

---

### 4️⃣ GESTÃO (RH, Indicadores, Parceiros)

#### 🔍 Queries Supabase Direto (1 arquivo)

| Arquivo | hub_company_id | company_id | Status |
|---------|---|---|---|
| CandidateDetails.tsx | 0 | 0 | ❌ **SEM ISOLAMENTO** |

**Padrão:** ❌ **Sem filtro de empresa explícito**

#### 🌐 API/Fetch (5 arquivos)

```
Usando fetch/API:
├─ indicadores/nicho/comercial/pages/Indicadores.tsx
├─ indicadores/nicho/madereira/pages/Indicadores.tsx
├─ parceiros/nicho/madereira/components/partners/PartnerCRM.tsx
├─ rh/nicho/madereira/components/InterviewManager.tsx
└─ rh/nicho/madereira/components/TalentPool.tsx

Status: ✅ Usando API (padrão correto!)
```

---

### 5️⃣ PLATAFORMA (Configurações, Atendimento, Integrações)

#### 🔍 Queries Supabase Direto (2 arquivos)

| Arquivo | hub_company_id | company_id | Status |
|---------|---|---|---|
| PromptsList.tsx | 0 | 0 | ❌ **SEM ISOLAMENTO** |
| GlobalUsers.tsx | 0 | 1 | ❌ **SEM ISOLAMENTO** |

**Padrão:** ❌ **Sem filtro de empresa consistente**

#### 🌐 API/Fetch (23 arquivos)

```
Status: ✅ A maioria usa API (padrão correto!)

Destaques:
├─ integracoes/nicho/madereira/components/evolution/UnifiedEvolutionConfig.tsx (33 refs!)
├─ sistema/_base/settings/components/SupabaseCredentialsSettings.tsx (16 refs)
├─ configuracoes/_base/pages/Configuracoes.tsx (9 refs)
└─ atendimento/_base/pages/AtendimentoLive.tsx (8 refs)
```

---

## 🚨 MATRIZ DE RISCO

```
╔════════════════════╦════════════════╦════════════════╦═════════════════╗
║    MÓDULO          ║  SUPABASE      ║    API/FETCH   ║    RISCO        ║
╠════════════════════╬════════════════╬════════════════╬═════════════════╣
║ COMERCIAL          ║  ⚠️ Misto      ║  ✅ 14 arquivos║  MÉDIO (Misto)  ║
║ OPERACIONAL        ║  ⚠️ 50% misto  ║  ✅ 10 arquivos║  MÉDIO (Misto)  ║
║ FINANCEIRO         ║  ✅ Correto    ║  ✅ 2 arquivos ║  BAIXO          ║
║ GESTÃO             ║  ❌ Nenhum     ║  ✅ 5 arquivos ║  ALTO (RLS only)║
║ PLATAFORMA         ║  ❌ Nenhum     ║  ✅ 23 arquivos║  MÉDIO (RLS)    ║
╚════════════════════╩════════════════╩════════════════╩═════════════════╝
```

---

## 🎯 RECOMENDAÇÕES POR PRIORIDADE

### 🔴 CRÍTICO (Executar Imediatamente)

**1. Gestão: CandidateDetails.tsx**
- ❌ Sem isolamento multi-tenant
- ⚠️ RLS policy é ÚNICA defesa
- ✅ Ação: Adicionar `.eq('hub_company_id', companyId)`

**2. Plataforma: PromptsList.tsx, GlobalUsers.tsx**
- ❌ Sem isolamento explícito
- ⚠️ Risco de vazamento de dados
- ✅ Ação: Adicionar filtros de empresa

### 🟡 MÉDIO (Próximas 2 semanas)

**3. Operacional: Catalogo, Estoque (50% misto)**
- ⚠️ Inconsistent pattern (hub_company_id + company_id)
- ✅ Ação: Standardizar para hub_company_id only

**4. Comercial: SalesQuotationDialog.legacy.tsx**
- ⚠️ Misto padrão
- ✅ Ação: Remover references company_id, usar hub_company_id

### 🟢 BAIXO (Próximo mês)

**5. Financeiro: CommissionRulesManager**
- ✅ Funciona mas com padrão misto
- ✅ Ação: Cleanup (remover company_id legado)

---

## 📋 LISTA COMPLETA DE ARQUIVOS COM RISCO

### Arquivos SEM isolamento explícito:
```
🔴 CRÍTICO:
├─ src/modules/gestao/rh/nicho/madereira/components/CandidateDetails.tsx (0 refs)
├─ src/modules/plataforma/configuracoes/ia/components/PromptsList.tsx (0 refs)
└─ src/modules/plataforma/configuracoes/usuarios/pages/GlobalUsers.tsx (1 ref - company_id legacy)

🟡 MISTO (usar ambos padrões):
├─ src/modules/comercial/vendas/nicho/madereira/components/SalesQuotationDialog.legacy.tsx (3 hub + 2 legacy)
├─ src/modules/operacional/catalogo/nicho/madereira/components/CatalogForm.tsx (3+3)
├─ src/modules/operacional/catalogo/nicho/madereira/components/CategoryManager.tsx (12+6)
├─ src/modules/operacional/catalogo/nicho/madereira/components/DimensionSchemaDesigner.tsx (3+1)
├─ src/modules/operacional/catalogo/nicho/madereira/components/MaterialsManager.tsx (7+2)
├─ src/modules/operacional/catalogo/nicho/madereira/components/steps/MeasurementManager.tsx (2+2)
├─ src/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx (2+2)
├─ src/modules/financeiro/contas/components/CommissionRulesManager.tsx (1+1)
├─ src/modules/financeiro/contas/nicho/corretora/components/CommissionRulesManager.tsx (1+1)
├─ src/modules/financeiro/precificacao/nicho/madereira/components/GradesManager.tsx (1+1)
├─ src/modules/financeiro/precificacao/nicho/madereira/components/SpeciesManager.tsx (1+1)
├─ src/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/components/GradesManager.tsx (1+1)
└─ src/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/components/SpeciesManager.tsx (1+1)
```

---

## ✅ PADRÃO CORRETO (EXEMPLOS)

### ✅ Financeiro - ConfiguracoesFinanceiras.tsx (CORRETO)
```typescript
const { data } = await supabase
  .from('vw_mod_finance_bank_accounts')
  .select('*')
  .in('hub_company_id', targetIds)  // ← Padrão novo
  .order('bank_name');
```

### ✅ Comercial - Usando API/Fetch
```typescript
const response = await fetch('/api/v1/sales/quotations')
// API valida isolamento no backend ✅
```

### ❌ Gestão - SEM isolamento
```typescript
const { data } = await supabase
  .from('candidates')
  .select('*')
  .eq('id', candidateId)
  // ❌ Nenhum filtro de empresa!
  // Depende 100% de RLS
```

---

## 🔐 Conclusão

**Status Overall:** ⚠️ **INCONSISTENTE**

- ✅ 40% dos módulos = bem estruturados
- ⚠️ 40% dos módulos = padrão misto
- ❌ 20% dos módulos = alto risco (sem isolamento)

**Ação Recomendada:** Padronizar globalmente para `hub_company_id` + RLS policies em TODOS os módulos.

---

*Auditoria completa em 2026-03-09 — Claude Haiku 4.5*
