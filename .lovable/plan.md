

# Plano: Separação Total de Cores — Madeiras (Verde) vs Móveis (Azul)

## Diagnóstico

O sistema de temas CSS (`data-company="MADEIRAS"` / `data-company="MOVEIS"`) está **corretamente configurado** no `index.css` com variáveis CSS distintas:
- `MADEIRAS`: `--primary: 142 76% 36%` (verde floresta)
- `MOVEIS`: `--primary: 217 91% 60%` (azul moderno)

O `data-company` é aplicado no `<html>` corretamente via `useCompanyScope` e `useCompanyScopeSync`.

**O problema**: **297 arquivos** usam classes Tailwind hardcoded (`bg-blue-500`, `text-blue-600`, `from-blue-500`, etc.) que **ignoram completamente** as variáveis CSS do tema. Quando o usuário está no Barão das Madeiras, esses elementos continuam azuis em vez de verdes.

## Estratégia

Substituir classes `blue-*` hardcoded por equivalentes baseados em `primary` (que respeita o tema ativo). A prioridade é:

1. **Módulos Madeiras** (impacto direto e imediato) — 22 arquivos
2. **Core Layout** (header, sidebar, seletores) — 2 arquivos
3. **Módulos compartilhados** (`UnifiedCardView`, etc.) — deixar para fase futura

### Mapeamento de Substituição

```text
HARDCODED (IGNORA TEMA)          →  DINÂMICO (RESPEITA TEMA)
────────────────────────────────────────────────────────────
bg-blue-500                      →  bg-primary
bg-blue-600                      →  bg-primary
bg-blue-50                       →  bg-primary/5
bg-blue-100                      →  bg-primary/10
text-blue-500                    →  text-primary
text-blue-600                    →  text-primary
text-blue-700                    →  text-primary
text-blue-800                    →  text-primary/90
border-blue-200                  →  border-primary/20
border-blue-500                  →  border-primary/50
from-blue-500                    →  from-primary
from-blue-600                    →  from-primary
to-blue-600                      →  to-primary/80
to-purple-600                    →  to-primary/70
from-blue-50/50                  →  from-primary/5
dark:text-blue-400               →  dark:text-primary/80
dark:bg-blue-900/30              →  dark:bg-primary/10
dark:border-blue-800             →  dark:border-primary/20
```

## Arquivos a Alterar (Fase 1 — Madeiras + Core)

### Core Layout (2 arquivos)
1. `src/core/ui/Layout/components/NotificationsDialog.tsx` — 1 notificação com azul hardcoded
2. `src/core/ui/Layout/components/CompanySelector.tsx` — já usa emerald/blue por company code (OK, manter)

### Estoque Madeiras (4 arquivos)
3. `src/modules/operacional/estoque/nicho/madereira/pages/Estoque.legacy.tsx`
4. `src/modules/operacional/estoque/nicho/madereira/components/StockEntryForm.tsx`
5. `src/modules/operacional/estoque/nicho/madereira/components/StockMovementsTable.tsx`
6. `src/modules/operacional/estoque/nicho/madereira/components/dof/MultiFileUpload.tsx`

### Vendas Madeiras (12 arquivos)
7. `src/modules/comercial/vendas/nicho/madereira/pages/Vendas.tsx`
8. `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx`
9. `src/modules/comercial/vendas/nicho/madereira/components/QuotationViewDialog.tsx`
10. `src/modules/comercial/vendas/nicho/madereira/components/PropostasManager.tsx`
11. `src/modules/comercial/vendas/nicho/madereira/components/PDFTemplatesManager.tsx`
12. `src/modules/comercial/vendas/nicho/madereira/components/SalesMetrics.tsx`
13. `src/modules/comercial/vendas/nicho/madereira/components/WebhookSettingsCard.tsx`
14. `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationCustomerStep.tsx`
15. `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationDefaultDatesCard.tsx`
16. `src/modules/comercial/vendas/nicho/madereira/components/steps/WoodItemSelectionStep.tsx`
17. `src/modules/comercial/vendas/nicho/madereira/components/UnifiedClientDetailsModal/components/ActionButtons.tsx`
18. `src/modules/comercial/vendas/nicho/madereira/components/SalesQuotationDialog.legacy.tsx`

### Produção Madeiras (4 arquivos)
19. `src/modules/operacional/producao/nicho/madereira/components/ProductionHistoryTimeline.tsx`
20. `src/modules/operacional/producao/nicho/madereira/components/ProductionOrderCard.tsx`
21. `src/modules/operacional/producao/nicho/madereira/components/ProductionPauseDialog.tsx`
22. `src/modules/operacional/producao/nicho/madereira/components/WorkOrderDialog.tsx`

## O que NÃO será alterado
- **CompanySelector.tsx** — Já usa cores por company code (emerald para Madeiras, blue para Móveis) de forma intencional e correta
- **Barão dos Móveis** — Nenhum arquivo de Móveis será tocado
- **Cores semânticas** (green para sucesso, red para erro, yellow para warning) — Mantidas
- **Legacy files** — `SalesQuotationDialog.legacy.tsx` será incluído pois ainda pode ser renderizado

## Garantias
- Apenas substituições de `blue-*` → `primary`-based
- Zero alteração de lógica ou funcionalidade
- Classes `dark:` preservadas com equivalentes dinâmicos
- Build verificado com `tsc --noEmit`
- Quando o usuário está em Madeiras: tudo verde. Quando em Móveis: tudo azul.

