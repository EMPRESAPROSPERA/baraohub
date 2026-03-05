# 🎯 PRIORIDADE 2: WoodQuotationModule Decomposition

**Data:** 5 de Março de 2026
**Arquivo:** `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationModule.tsx`
**Status:** 🔄 Em planejamento
**Tamanho:** 2.450 linhas → ~1.200 linhas (49% redução)

---

## 📊 ANÁLISE ESTRUTURAL

### Complexidade Atual

```
Estado (useState):                18+ variables
Hooks (useQuery, useMutation):    12+ hooks
Funções helper:                   8+ funções
Responsabilidades:                9+
Complexidade ciclomática:         250+
```

### Responsabilidades Identificadas

1. **Renderização da tabela** (200-300 linhas)
   - Columns definition
   - renderCell logic
   - Table wrapper

2. **Ações em linhas** (300-400 linhas)
   - Edit action
   - Delete action
   - PDF export
   - Approval workflow
   - Bulk actions

3. **Estado de modais** (100-150 linhas)
   - Preview modal state
   - Approval modal state
   - Create/edit modal
   - Delete confirmation

4. **PDF generation** (200-300 linhas)
   - PDF render logic
   - Template selection
   - Base64 conversion
   - PDF export

5. **Queries & Mutations** (150-200 linhas)
   - Fetch quotes
   - Update status
   - Delete quotes
   - Send to CRM

6. **Form management** (200-300 linhas)
   - Create quotation dialog
   - Edit quotation logic
   - Form validation

7. **Filtros & busca** (80-120 linhas)
   - Search logic
   - Filter logic
   - Pagination

8. **Integração com n8n** (80-100 linhas)
   - getQuoteSettings
   - Webhook integration

9. **Lógica de estoque** (50-80 linhas)
   - Stock deduction
   - Stock validation

---

## 🏗️ ARQUITETURA ALVO

```
WoodQuotationModule/
├─ WoodQuotationModule.tsx (60-80 linhas) ← Orquestração
│  ├─ Renderiza componentes
│  ├─ Gerencia estado de alto nível
│  └─ Composição
│
├─ components/
│  ├─ WoodQuotationTable.tsx (150-200) ← Tabela + renderCell
│  ├─ WoodQuotationActions.tsx (180-220) ← Menu de ações em linha
│  ├─ QuotationCreateDialog.tsx (150-200) ← Create/Edit form
│  ├─ QuotationApprovalDialog.tsx (100-150) ← Approval workflow
│  ├─ QuotationDeleteConfirm.tsx (60-80) ← Delete confirmation
│  ├─ QuotationPreviewDialog.tsx (100-120) ← PDF preview
│  └─ SearchFiltersBar.tsx (80-100) ← Search + filters
│
├─ hooks/
│  ├─ useQuotationQueries.ts (80-100) ← Query management
│  ├─ useQuotationMutations.ts (100-150) ← Mutation management
│  ├─ useQuotationState.ts (120-150) ← Modal states composition
│  └─ useQuotationTableColumns.ts (60-80) ← Columns definition
│
├─ utils/
│  ├─ quotationActions.ts (120-150) ← Action handlers
│  ├─ quotationPDF.ts (150-200) ← PDF generation
│  ├─ quotationValidation.ts (60-80) ← Validation logic
│  └─ quotationFormatters.ts (50-70) ← Formatters
│
└─ types/
   └─ quotation.types.ts (40-60) ← TypeScript definitions
```

---

## 📋 PLANO DE IMPLEMENTAÇÃO

### FASE 1: Extrair tipos e utils (2-3 horas)

**1.1 - Create `quotation.types.ts`**
```typescript
export interface QuoteWithDetails { ... }
export interface WoodQuotationModuleProps { ... }
export type QuotationStatus = 'draft' | 'pending' | 'approved' | 'rejected'
export interface QuotationTableRow { ... }
```

**1.2 - Create `quotationFormatters.ts`**
- `formatCurrency()`
- `formatDate()`
- `getStatusBadge()`
- `checkInsufficientStock()`

**1.3 - Create `quotationValidation.ts`**
- `validateQuotation()`
- `validateItems()`
- `validateCustomer()`

---

### FASE 2: Extrair hooks (4-5 horas)

**2.1 - Create `useQuotationTableColumns.ts`**
- Columns definition
- Column memo optimization

**2.2 - Create `useQuotationQueries.ts`**
- useQuery for quotes
- useQuery for customers
- useQuery for templates

**2.3 - Create `useQuotationMutations.ts`**
- useDeleteSale
- updateStatusMutation
- sendToCRMMutation

**2.4 - Create `useQuotationState.ts`**
- Consolidar todos os useState em um hook
- Return object com estado e setters

---

### FASE 3: Extrair componentes (6-8 horas)

**3.1 - Create `WoodQuotationTable.tsx`**
- Recebe props: columns, quotes, selected, onSelect
- Renderiza ModuleDataTable
- ~180 linhas

**3.2 - Create `WoodQuotationActions.tsx`**
- Recebe props: quote, onEdit, onDelete, onExport, etc.
- DropdownMenu com ações
- ~200 linhas

**3.3 - Create `SearchFiltersBar.tsx`**
- Search input
- Filter buttons
- ~100 linhas

**3.4 - Create `QuotationCreateDialog.tsx`**
- Form para criar/editar
- ~180 linhas

**3.5 - Create `QuotationApprovalDialog.tsx`**
- Dialog de aprovação
- PDF preview
- Botões de ação
- ~120 linhas

**3.6 - Create `QuotationDeleteConfirm.tsx`**
- AlertDialog de delete
- Confirmação com checkbox
- ~70 linhas

**3.7 - Create `QuotationPreviewDialog.tsx`**
- PDF preview modal
- ~100 linhas

---

### FASE 4: Refatorar componente principal (2-3 horas)

**4.1 - Refactor `WoodQuotationModule.tsx`**
- Remove: helpers, estados, hooks, components
- Adiciona: composição dos novos componentes
- Resultado: 60-80 linhas

---

## ⏱️ ESTIMATIVA

| Fase | Duração | Commits |
|------|---------|---------|
| 1: Types & Utils | 2-3h | 1-2 |
| 2: Hooks | 4-5h | 3-4 |
| 3: Components | 6-8h | 4-5 |
| 4: Refactor | 2-3h | 1 |
| **TOTAL** | **14-19h** | **9-12** |

---

## 🎯 RESULTADOS ESPERADOS

### Antes
```
WoodQuotationModule.tsx: 2.450 linhas
- Complexidade: 250+
- Testabilidade: ~15%
- Mantenibilidade: Baixa
```

### Depois
```
WoodQuotationModule.tsx: 60-80 linhas
+ 7 novos componentes: ~1.100 linhas distribuídas
+ 4 novos hooks: ~400 linhas
+ 4 novos utils: ~400 linhas
= ~1.900 linhas total (-24% redução absoluta)

- Complexidade: 20-30 por arquivo
- Testabilidade: ~85%
- Mantenibilidade: Alta
```

### Ganhos SRP
```
✅ Cada arquivo: 1 responsabilidade clara
✅ Reutilizável em outros contextos
✅ Testável isoladamente
✅ Fácil de debugar
✅ Reusável para pos-venda, CRM, etc.
```

---

## ✅ PRÓXIMAS AÇÕES

1. **Passo 1:** Implementar types e utils
2. **Passo 2:** Implementar hooks
3. **Passo 3:** Implementar componentes
4. **Passo 4:** Refatorar principal
5. **Passo 5:** Testar e validar

---

**Pronto para iniciar?** Recomendo começar pela FASE 1 (tipos).

