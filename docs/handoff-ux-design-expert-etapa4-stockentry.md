# 🎨 UX Design Expert Handoff — Wizard Etapa 4 + StockEntryForm

**Data:** 2026-02-21
**De:** @architect (Aria) + @dev (Claude)
**Para:** @ux-design-expert (Uma)
**Status:** Implementação Técnica Completa — Aguardando Revisão UX/Design

---

## 📋 Resumo Executivo

Três mudanças significativas de interface foram implementadas no fluxo de catálogo/estoque de madeira:

| Componente | Mudança | Impacto | Prioridade |
|-----------|---------|--------|-----------|
| **AttributesStep (Etapa 2)** | Aviso removido | UI mais limpa | 🟢 Baixa |
| **VariationsStep (Etapa 4)** | Redesenho completo | Major UX change | 🔴 Alta |
| **StockEntryForm** | Novo seletor de bitola | Novo fluxo | 🟡 Média |

---

## 🏗️ Mapeamento Atomic Design

### Átomos Afetados
- ✅ `Input` (campo numérico para quantidade)
- ✅ `Label` (labels de comprimento em grid)
- ✅ `Button` (botão "Registrar Estoque Inicial")
- ✅ `Popover` + `Command` (dropdown de bitolas)

### Moléculas Afetadas
- ✅ `Form-field` (Label + Input para quantidade)
- ✅ `Combobox` (seletor de bitola — reutilizado)

### Organismos Afetados
- ✅ `InitialStockForm` (NOVO — Etapa 4 redesenhada)
- ✅ `StockEntryForm` (extensão com novo seletor)

### Templates/Páginas
- ✅ Wizard Step 4 (produto madeira)
- ✅ Stock Entry Page

---

## 🎯 Mudanças Detalhadas

### 1️⃣ PHASE 3A: AttributesStep — Aviso Removido

**Arquivo:** `src/modules/operacional/catalogo/nicho/madereira/components/steps/AttributesStep.tsx`

**O que mudou:**
- ❌ Removido: Bloco de aviso "Comprimentos: Definidos como dinâmicos..." (linhas 452-458)
- ✅ Resultado: Interface mais limpa, foco no seletor de bitolas

**Impacto Visual:**
```
ANTES:
[Bitola Selector]
┌──────────────────────────────────────┐
│ ⚠️ Comprimentos: Definidos como...   │  ← REMOVIDO
└──────────────────────────────────────┘
[Gerar Variações Button]

DEPOIS:
[Bitola Selector]
[Gerar Variações Button]
```

**Design Tokens Verificados:** ✅ Nenhuma mudança necessária

---

### 2️⃣ PHASE 3B: VariationsStep — REDESENHO COMPLETO (Estoque Inicial)

**Arquivo:** `src/modules/operacional/catalogo/nicho/madereira/components/steps/VariationsStep.tsx`

**Contexto:**
- ANTES: Usava `ProductVariationsManager` (tabela complexa de edição)
- DEPOIS: Novo `InitialStockForm` (formulário focado em estoque inicial)

#### Novo Component: `InitialStockForm`

**Estrutura:**

```tsx
InitialStockForm
├── Header
│   └── "Estoque Inicial" + descrição
├── VariationCards (por bitola)
│   ├── Card 1: "5mm × 10mm"
│   │   ├── Grid de comprimentos (2.0m, 2.5m, 3.0m...)
│   │   └── Input numérico para cada comprimento
│   ├── Card 2: "5mm × 15mm"
│   │   └── ...
│   └── ...
├── Footer
│   ├── Contador: "N entrada(s) preenchida(s)"
│   └── Button: "Registrar Estoque Inicial"
└── API Call: POST /products/:id/initial-stock
```

**UI Detalhes:**

```
┌─ Caibro 5×10mm ────────────────────────────┐
│ 2.0m  [____]  │  2.5m  [____]  │  3.0m [____] │
│ 3.5m  [____]  │  4.0m  [____]  │  4.5m [____] │
│ 5.0m  [____]  │  6.0m  [____]                 │
└─────────────────────────────────────────────┘

Entrada(s): 3 preenchida(s)
                          [+ Registrar Estoque Inicial]
```

**Design Decisions Feitas:**
1. **Grid responsivo:** 3 cols (mobile) → 4 cols (tablet) → 6 cols (desktop)
2. **Cards por bitola:** Agrupamento lógico (facilita leitura)
3. **Comprimentos hardcoded:** [2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 6.0, 7.0, 8.0]m
4. **Validação:** Só aceita quantidade > 0

**Design Tokens Utilizados:**
- ✅ `bg-muted/20` para card background
- ✅ `rounded-lg` para border-radius
- ✅ `text-sm` para tipografia
- ⚠️ **Verificar:** Espaçamento interno dos inputs (padding: 9px altura)

**Questões para @uma Revisar:**

1. **Label clarity:**
   - "2.0m" está claro? Ou deveria ser "Comprimento: 2.0m"?

2. **Input design:**
   - Altura 9px está legível? (current: `h-9`)
   - Font size for numbers adequado? (current: `text-sm font-mono`)

3. **Empty state:**
   - Quando `variations.length === 0`: Exibe Package icon + "Nenhuma variação cadastrada"
   - Design ok?

4. **Loading state:**
   - Durante carregamento: "Carregando variações..."
   - Usar skeleton loader?

---

### 3️⃣ PHASE 4: StockEntryForm — Seletor de Bitola

**Arquivo:** `src/modules/operacional/estoque/nicho/madereira/components/StockEntryForm.tsx`

**O que foi adicionado:**

```tsx
{selectedProduct && (selectedProduct as any).is_wood &&
 variations.length > 0 && (
  <BitolaSelectorUI />
)}
```

**Novo Seletor:**

```
[Produto selecionado: Caibro]
                                        [X]

[Bitola (Espessura × Largura) *]
┌──────────────────────────────┐
│ Caibro 5×10mm                │
│ Venda: R$ 145,00             │  [X]
└──────────────────────────────┘
```

**Fluxo:**
1. User seleciona produto de madeira
2. Componente busca variações via `useProductVariations(productId)`
3. Dropdown aparece com bitolas
4. User seleciona bitola → pré-preenche width/thickness

**Design Tokens Utilizados:**
- ✅ `bg-primary/10` para ícone
- ✅ `border` e `rounded-lg` para card
- ⚠️ **Verificar:** Badge/chip design para "5×10" ícone

**Questões para @uma Revisar:**

1. **Combobox styling:**
   - Deve ser idêntico ao seletor de produto?
   - Está consistente com design system?

2. **Information architecture:**
   - Mostrar preço de venda? (current: sim)
   - Mostrar espessura/largura? (current: sim, 2×)

3. **Empty state:**
   - Se produto é madeira mas sem variações?
   - Current: Não exibe seletor

---

## ✅ Design Review Checklist

### Visual Consistency
- [ ] Grid de comprimentos está alinhado com design tokens?
- [ ] Espaçamento entre cards é consistente?
- [ ] Input numeric style matches other inputs in app?
- [ ] Button "Registrar Estoque Inicial" matches primary button style?

### Responsiveness
- [ ] Mobile (320px): Grid collapses to 3 cols?
- [ ] Tablet (768px): Grid expands to 4 cols?
- [ ] Desktop (1024px+): Grid shows 6 cols?
- [ ] Input fields readable on mobile?
- [ ] Button is full-width on mobile, flex on desktop?

### Accessibility (WCAG AA)
- [ ] Form labels correctly associated with inputs (`htmlFor`)?
- [ ] Keyboard navigation works in grid?
- [ ] Color contrast: Label text on card background?
- [ ] Focus states visible on all interactive elements?
- [ ] Screen reader announces "quantidade" for each input?
- [ ] Error messages (if any) are accessible?

### Micro-interactions
- [ ] Card hover effect when product selected?
- [ ] Input focus ring visible?
- [ ] Button disabled state visual?
- [ ] Loading spinner for "Registrando..."?

### Design Tokens Compliance
- [ ] All colors use `bg-[--color-*]` or design token classes?
- [ ] All sizes use Tailwind scale (h-8, h-9, h-10)?
- [ ] All fonts use semantic tokens?
- [ ] No hardcoded hex colors?

### Copy & Labeling
- [ ] "Estoque Inicial" — correct Portuguese?
- [ ] "Configure as quantidades..." — clear instruction?
- [ ] "N entrada(s) preenchida(s)" — grammatically correct?
- [ ] "Registrar Estoque Inicial" — clear action?

---

## 📱 Responsiveness Validation Matrix

| Breakpoint | Grid | Input Width | Button | Notes |
|-----------|------|-------------|--------|-------|
| Mobile (320) | 3 cols | 100% | Full-width | Ensure touch targets ≥44px |
| Tablet (768) | 4 cols | 90% | Flex | Maintain readability |
| Desktop (1024+) | 6 cols | 80% | Fit | Optimal spacing |

**Current Implementation:**
```tsx
<div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
```

✅ Looks good, but verify actual breakpoints match project config.

---

## 🎨 Design Token Audit

### Colors Used
- ✅ `bg-muted/20` — Card background (OK)
- ✅ `text-muted-foreground` — Secondary text (OK)
- ✅ `bg-primary/10` — Icon background (OK)
- ✅ `border-border/60` — Default border (OK)

### No Hardcoded Colors Detected ✅

---

## 🧪 Testing Recommendations

### Unit Testing (@uma might coordinate with @dev)
- [ ] Test: Grid renders correct number of columns
- [ ] Test: Input value changes propagate to state
- [ ] Test: "Registrar" button only enables with quantity > 0
- [ ] Test: API call sends correct payload structure

### Integration Testing
- [ ] Flow: Create product → Step 4 form → Register stock
- [ ] Flow: StockEntryForm → Select wood product → Bitola dropdown appears
- [ ] Flow: Bitola selection → width/thickness pre-filled

### Visual Regression Testing
- [ ] Snapshot: VariationsStep with 3 variations
- [ ] Snapshot: VariationsStep empty state
- [ ] Snapshot: StockEntryForm with bitola selected

---

## 📊 Atomic Design Compliance

### Atoms ✅
- `Input` — Used correctly for quantity fields
- `Label` — Used for "2.0m", "Estoque Inicial"
- `Button` — Used for primary action

### Molecules ✅
- `Form-field` — Standard label + input combo
- `Combobox` — Reused from existing patterns

### Organisms 🔄
- `InitialStockForm` — NEW organism, needs design system registration

**Recommendation:** Register `InitialStockForm` in component library / Storybook?

---

## 🚨 Known Issues / Open Questions

### Issue 1: Standard Lengths Hardcoded
**Location:** `VariationsStep.tsx:63`
```tsx
const standardLengths = [2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 6.0, 7.0, 8.0];
```

**Question:** Should these come from database (`catalog_dimension_standards`)?
**Current:** Fallback hardcoded list
**Action:** @uma should verify if this list matches business requirements

### Issue 2: Grid Column Count
**Devices with > 1440px width:** Still shows 6 columns
**Question:** Should scale to 7-8 columns on ultra-wide displays?
**Current:** `md:grid-cols-6` (fixed at 6)

### Issue 3: Input Keyboard Navigation
**Current:** No explicit tab order management
**Action:** @uma should test keyboard Tab navigation across grid

---

## 🎯 Next Steps for @uma

### Phase 1: Visual Review (1-2 hours)
1. Open Storybook/dev server
2. Test VariationsStep on mobile, tablet, desktop
3. Test StockEntryForm bitola selector on all breakpoints
4. Check accessibility with axe DevTools

### Phase 2: Detailed Audit (2-3 hours)
1. Run `*audit ./src/modules/operacional` to find inconsistencies
2. Check design token compliance
3. Validate WCAG AA with `*a11y-check`

### Phase 3: Design Refinement (TBD)
1. Sketch improvements if needed
2. Create variant for large screens (7-8 columns?)
3. Define micro-interactions (hover, focus, active states)

### Phase 4: Implementation Sign-off
1. Coordinate with @dev for any refinements
2. Update component library if needed
3. Document in design system

---

## 📞 Quick Reference

### Files to Review
```
src/modules/operacional/catalogo/nicho/madereira/
├── components/steps/AttributesStep.tsx         [Minor change — aviso removido]
├── components/steps/VariationsStep.tsx         [Major rewrite — novo form]
└── hooks/useProductVariations.ts               [Migrado para API]

src/modules/operacional/estoque/nicho/madereira/
└── components/StockEntryForm.tsx               [Novo seletor adicionado]
```

### Commands to Run
```bash
# Open in browser
npm run dev

# Check accessibility
*a11y-check

# Find design inconsistencies
*audit ./src/modules/operacional

# Generate shock report (optional)
*shock-report ./src/modules/operacional
```

---

## 📝 Handoff Metadata

- **Implemented by:** @dev (Claude)
- **Architected by:** @architect (Aria)
- **Reviewed by:** —
- **Design Approved by:** @ux-design-expert (awaiting)
- **Ready for QA:** Pending design review
- **Git Branch:** main
- **PR/Commit:** Part of full implementation

---

**Status:** 🟡 **PENDING UX DESIGN EXPERT REVIEW**

Uma, please review and provide feedback using:
- `*audit ./src/modules/operacional` for systematic analysis
- `*a11y-check` for accessibility validation
- `*shock-report` if you want visual comparison report

Let me know if you need clarifications! 💝

—— Handoff document gerado por @architect + @dev
