
User wants me to navigate the financial module end-to-end to validate functionality and find why there's no "Novo Lançamento" button visible. This is a testing/validation task — needs browser automation (default mode).

Let me check what I know:
- `/financeiro` page in Móveis niche has tabs: Dashboard, Contas, Fluxo de Caixa, Relatórios, Configurações
- There IS a "Nova Transação" button in the toolbar (saw it in `Financeiro.tsx`) but it has no onClick handler — it's a dead button
- The actual "Nova Transação" functional button lives inside `TransactionsList` component but I need to check if it's rendered anywhere in the current page
- `ContasContent`, `FluxoCaixaContent`, `RelatoriosContent` all show "em desenvolvimento" placeholders — they don't render `TransactionsList`

So the root cause is likely: **the page renders only placeholders**, the toolbar button has no handler, and the functional `TransactionsList` (with working dialog) is not wired into any tab.

## Plan

### 1. Browser audit (live validation)
- Navigate to `/financeiro` as Móveis user
- Inspect each tab: Dashboard, Contas, Fluxo de Caixa, Relatórios, Configurações
- Confirm "Nova Transação" button is non-functional and tabs show placeholders
- Verify Configurações tab loads chart of accounts (90 contas seeded)

### 2. Code fix — wire up the financial UI (Móveis only)
- Replace `ContasContent` placeholder with the existing `TransactionsList` component (already has functional "Nova Transação" dialog + form)
- Wire toolbar's "Nova Transação" button to open the same dialog (lift state up or use a shared store)
- Keep blue theme; do not touch Madeiras code (`nicho/madereira/pages/Financeiro.tsx` is the file — check if it's actually shared with Madeiras or Móveis-specific)
- Add minimal Dashboard widgets that read real data via `useFinancialTransactions`

### 3. Validation
- Reopen `/financeiro` → click "Nova Transação" → form opens → submit → record persists → list updates
- Verify Madeiras tenant unchanged

### Scope NOT touched
- Madeiras Financeiro
- Edge function `finance-import-batch`
- DB schema/RLS
- Imported 371 transactions

Risk: Low. Surgical wiring of existing components.
