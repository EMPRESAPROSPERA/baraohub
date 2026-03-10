# 🏛️ Refatoração Arquitetura Financeiro = Produtos

**Data:** 10 de Março de 2026
**Agente:** @architect (Aria)
**Objetivo:** Alinhar estrutura e design visual de `/financeiro` com `/produtos` (Catalogo)
**Status:** PLANEJAMENTO → EXECUÇÃO

---

## 📊 ETAPA 1: MAPEAMENTO ARQUIVO POR ARQUIVO

### ✅ DIAGRAMA DE TRANSFORMAÇÃO

```
ANTES (desalinhado):
financeiro/contas/
├── components/                    (30+ arquivos mistos)
│   ├── AssistenteFinanceiro.tsx
│   ├── CommissionRulesManager.tsx
│   ├── DashboardGerencial.tsx
│   ├── financial/                 (8 arquivos)
│   │   ├── CashFlowChart.tsx
│   │   ├── CategoryManager.tsx
│   │   ├── CostCenterManager.tsx
│   │   ├── DREReport.tsx
│   │   ├── ExportUtils.ts
│   │   ├── FinancialChart.tsx
│   │   ├── FinancialFilters.tsx
│   │   ├── FinancialMetricCard.tsx
│   │   └── TransactionForm.tsx
│   ├── shared/                    (5 componentes)
│   │   └── UnifiedClientDetailsModal/
│   └── [múltiplos soltos]
├── config/                        (3 arquivos)
├── constants/ ❌ FALTA
├── hooks/                         (11 custom hooks)
├── lib/                           (caótico, 7 arquivos)
│   ├── auth/
│   ├── users/
│   └── debug.ts
├── nicho/madereira/
│   └── FinancialModule.tsx        (diferente de CatalogoModule.tsx)
├── pages/ ❌ VAZIO
├── settings/                      (3 arquivos, nível errado)
├── types/
├── utils/
├── precificacao/
└── index.tsx ❌ (deveria ser index.ts)

DEPOIS (alinhado com Catalogo):
financeiro/contas/
├── comum/                         ← NOVO: Código compartilhado
│   ├── components/
│   │   ├── financial/             (mover daqui)
│   │   │   ├── CashFlowChart.tsx
│   │   │   ├── DREReport.tsx
│   │   │   ├── FinancialChart.tsx
│   │   │   ├── FinancialMetricCard.tsx
│   │   │   └── index.ts
│   │   └── shared/                (mover daqui)
│   │       └── UnifiedClientDetailsModal/
│   ├── hooks/
│   │   └── index.ts
│   ├── types/
│   │   └── index.ts
│   └── utils/
│       └── index.ts
├── nicho/
│   ├── madereira/
│   │   ├── components/            (29 arquivos)
│   │   │   ├── AssistenteFinanceiro.tsx
│   │   │   ├── CommissionRulesManager.tsx
│   │   │   ├── DashboardGerencial.tsx
│   │   │   ├── DREGerencial.tsx
│   │   │   ├── DREProjetada.tsx
│   │   │   ├── ImportadorExtratoBancario.tsx
│   │   │   ├── ImportadorFinanceiroCompleto.tsx
│   │   │   ├── PlanejamentoFinanceiro.tsx
│   │   │   └── index.ts
│   │   ├── config/                ← PADRONIZADO
│   │   │   ├── module.config.ts
│   │   │   ├── settings.config.tsx
│   │   │   └── index.ts
│   │   ├── constants/             ← NOVO
│   │   │   └── index.ts
│   │   ├── hooks/                 (11 hooks)
│   │   │   ├── useCostCenters.ts
│   │   │   ├── useExcelExport.ts
│   │   │   ├── useFinanceDomain.ts
│   │   │   ├── [9 mais]
│   │   │   └── index.ts
│   │   ├── pages/                 ← NOVO
│   │   │   ├── Financeiro.tsx
│   │   │   └── index.ts
│   │   ├── types/
│   │   │   ├── PropostaClienteData.ts
│   │   │   └── index.ts
│   │   ├── utils/
│   │   │   ├── formatters.ts
│   │   │   ├── stageNormalizer.ts
│   │   │   └── index.ts
│   │   ├── ContasModule.tsx       ← RENOMEADO (era FinancialModule.tsx)
│   │   └── index.ts
│   └── corretora/                 ← Mesma estrutura
├── precificacao/                  ← Mantém estrutura paralela
│   └── nicho/madereira/
│       ├── components/
│       ├── config/
│       ├── constants/             ← NOVO
│       ├── hooks/                 ← NOVO
│       ├── pages/                 ← NOVO
│       ├── types/
│       ├── utils/
│       ├── PrecificacaoModule.tsx ← NOVO
│       └── index.ts
└── index.ts                       ← CONVERTIDO (era index.tsx)
```

---

## 📊 ETAPA 2: AUDITORIA VISUAL & DESIGN TOKENS

### 🎨 ANÁLISE DE COMPONENTES

| Componente | Catalogo | Financeiro | Status | Ação |
|-----------|----------|-----------|--------|------|
| FilterPanel | ✅ CatalogFilters.tsx | ✅ FinancialFilters.tsx | DUPLICADO | Padronizar para comum/ |
| DataTable | ✅ src/core/ui | ✅ Referenciado | OK | Manter |
| Card/Tabs | ✅ Shadcn/UI | ✅ Shadcn/UI | OK | Manter |
| Modal | ✅ Referenciado | ✅ UnifiedClientDetailsModal | REUTILIZADO | Movê-lo para comum/ |
| Charts | ✅ CatalogForm | ✅ FinancialChart.tsx | DIFERENTE | Alinhar padrão |
| Forms | ✅ ProductEditForm | ✅ TransactionForm.tsx | SIMILAR | Padronizar base |

### 🎯 DESIGN TOKENS VERIFICADOS

✅ Ambos usam:
- `src/core/ui/design-tokens/` (CSS variables)
- Cores semânticas: `--color-primary`, `--color-success`, etc
- Spacing: `--spacing-xs` a `--spacing-lg`
- Typography: `--font-size-base`, `--font-weight-bold`
- Shadcn/UI para componentes: Button, Card, Select, Tabs, Badge

**RECOMENDAÇÃO:** Documentar uso de tokens em ambos os módulos (README no comune/)

---

## 📁 ETAPA 3: CHECKLIST DE REFATORAÇÃO

### FASE A: Preparação (5 min)
- [ ] Criar `financeiro/contas/comum/` (nova pasta)
- [ ] Criar estrutura de subpastas em `comum/`
- [ ] Criar `financeiro/contas/nicho/madereira/pages/`
- [ ] Criar `financeiro/contas/nicho/madereira/constants/`
- [ ] Criar `financeiro/precificacao/` com nova estrutura

### FASE B: Movimento de Arquivos (15 min)
- [ ] Mover `components/financial/*` → `comum/components/financial/`
- [ ] Mover `components/shared/*` → `comum/components/shared/`
- [ ] Mover hooks do raiz → `comum/hooks/` (se compartilhados)
- [ ] Mover tipos compartilhados → `comum/types/`
- [ ] Mover utils compartilhadas → `comum/utils/`

### FASE C: Refatoração de Nicho (20 min)
- [ ] Renomear `FinancialModule.tsx` → `ContasModule.tsx`
- [ ] Mover `index.tsx` → `index.ts` (root)
- [ ] Criar `pages/Financeiro.tsx` com main content
- [ ] Criar `constants/` com enum e valores
- [ ] Adicionar barrel exports (`index.ts`) em cada pasta

### FASE D: Alinhamento de Design (10 min)
- [ ] Verificar todas as importações de componentes (usar core/ui)
- [ ] Documentar design tokens usados em README
- [ ] Criar `comum/README.md` com guidelines
- [ ] Validar estilos: nenhuma cor hardcoded (apenas tokens)

### FASE E: Precificacao (10 min)
- [ ] Aplicar mesma estrutura a `precificacao/`
- [ ] Criar `PrecificacaoModule.tsx`
- [ ] Mover componentes duplicados para estrutura padrão

### FASE F: Validação Final (5 min)
- [ ] Verify imports (use `@/` alias everywhere)
- [ ] Run `npm run lint` (check for broken imports)
- [ ] Run `npm run typecheck` (no TS errors)
- [ ] Commit: "refactor: align financeiro architecture with produtos pattern"

---

## 🎯 RESULTADO ESPERADO

✅ **Antes:** 30+ componentes desorganizados, estrutura inconsistente
✅ **Depois:** Estrutura idêntica a Catalogo, design system alinhado

```
financeiro/contas/
├── comum/          ← Compartilhado entre niches
├── nicho/
│   ├── madereira/
│   │   ├── components/  ← 29 componentes bem organizados
│   │   ├── config/
│   │   ├── constants/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── ContasModule.tsx ✅ Alinhado
│   │   └── index.ts
│   └── corretora/ (mesma estrutura)
└── precificacao/ (estrutura paralela)
```

---

## 📝 NOTAS DE IMPLEMENTAÇÃO

1. **Imports:** Usar `@/` alias (não `../../../`)
2. **Barrel Exports:** Toda pasta tem `index.ts` com exports
3. **Design Tokens:** Nenhuma cor hardcoded — usar CSS variables
4. **Componentes Duplicados:** `FinancialFilters` + `CatalogFilters` → consolidar em `comum/`?
5. **Settings:** Mover `settings/` → `nicho/madereira/config/settings.config.tsx`

---

**Próximo:** Iniciar ETAPA 3 → Refatoração estrutural + Design audit
