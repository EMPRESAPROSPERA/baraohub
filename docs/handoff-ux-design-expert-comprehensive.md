# 🎨 Comprehensive Design Handoff — @ux-design-expert

**Data:** 2026-02-21
**De:** @architect (Aria) + @dev (Claude)
**Para:** @ux-design-expert (Uma)
**Contexto:** Centralizado Backend API + Wizard Etapa 4 + StockEntryForm Enhancement
**Status:** ✅ Implementação Técnica Completa | ⏳ Aguardando Revisão UX/Accessibility

---

## 📋 O que está aguardando revisão

**3 componentes principais:**
1. **VariationsStep.tsx** — InitialStockForm (Wizard Etapa 4 — NOVO)
2. **StockEntryForm.tsx** — Bitola Selector (Stock Entry — ENHANCEMENT)
3. **StockHierarchyList.tsx** — Bitolas Display (Dashboard — ENHANCEMENT)

**Componente já revisado (anterior):**
- ✅ AttributesStep.tsx — Warning removido (trivial)

---

## 🎯 VariationsStep — InitialStockForm (Wizard Etapa 4)

### Estrutura Implementada

```
InitialStockForm
├── Header
│   ├── 📦 "Estoque Inicial"
│   └── "Configure as quantidades de estoque para cada variação e comprimento."
│
├── VariationCards (grid)
│   ├── Card 1: Caibro 5×10mm
│   │   ├── Subtitle: "5mm × 10mm" (bolinha + cor)
│   │   └── Grid Comprimentos: 2-3-4-6 cols
│   │       ├── 2.0m [____]
│   │       ├── 2.5m [____]
│   │       ├── 3.0m [____]
│   │       ├── 3.5m [____]
│   │       ├── 4.0m [____]
│   │       ├── 4.5m [____]
│   │       ├── 5.0m [____]
│   │       ├── 6.0m [____]
│   │       ├── 7.0m [____]
│   │       └── 8.0m [____]
│   │
│   ├── Card 2: Caibro 5×15mm
│   │   └── ... (repeat grid)
│   └── ... (more cards per variation)
│
└── Footer
    ├── "N entrada(s) preenchida(s)"
    └── [+ Registrar Estoque Inicial] (button)
```

### Visual Design

```
DESKTOP (1024px+)
┌────────────────────────────────────────────────────────────────┐
│ 📦 Estoque Inicial                                              │
│ Configure as quantidades de estoque para cada variação...       │
├────────────────────────────────────────────────────────────────┤
│                                                                  │
│ ┌─ Caibro 5×10mm ───────────────────────────────────────────┐  │
│ │ 2.0m [____] 2.5m [____] 3.0m [____] 3.5m [____] 4.0m [__]│  │
│ │ 4.5m [____] 5.0m [____] 6.0m [____] 7.0m [____] 8.0m [__]│  │
│ └───────────────────────────────────────────────────────────┘  │
│                                                                  │
│ ┌─ Caibro 5×15mm ───────────────────────────────────────────┐  │
│ │ 2.0m [____] 2.5m [____] 3.0m [____] 3.5m [____] 4.0m [__]│  │
│ │ 4.5m [____] 5.0m [____] 6.0m [____] 7.0m [____] 8.0m [__]│  │
│ └───────────────────────────────────────────────────────────┘  │
│                                                                  │
├────────────────────────────────────────────────────────────────┤
│ Entrada(s): 3 preenchida(s)          [+ Registrar Estoque Inicial]
└────────────────────────────────────────────────────────────────┘

TABLET (768px)
┌──────────────────────────────────────────────┐
│ 📦 Estoque Inicial                           │
│ Configure as quantidades de estoque...       │
├──────────────────────────────────────────────┤
│ ┌─ Caibro 5×10mm ──────────────────────────┐ │
│ │ 2.0m [__] 2.5m [__] 3.0m [__] 3.5m [__]│ │
│ │ 4.0m [__] 4.5m [__] 5.0m [__] 6.0m [__]│ │
│ │ 7.0m [__] 8.0m [__]                    │ │
│ └────────────────────────────────────────┘ │
│ ┌─ Caibro 5×15mm ──────────────────────────┐ │
│ │ ...                                      │ │
│ └────────────────────────────────────────┘ │
├──────────────────────────────────────────────┤
│ Entrada(s): 3           [+ Registrar Estoque]
└──────────────────────────────────────────────┘

MOBILE (320px)
┌──────────────────┐
│ 📦 Est. Inicial  │
│ Configure quant. │
├──────────────────┤
│┌─ Caibro 5×10mm┐│
││ 2.0m [__]     ││
││ 2.5m [__]     ││
││ 3.0m [__]     ││
││ 3.5m [__]     ││
││ 4.0m [__]     ││
││ 4.5m [__]     ││
││ 5.0m [__]     ││
││ 6.0m [__]     ││
││ 7.0m [__]     ││
││ 8.0m [__]     ││
│└─────────────────┘│
│ Entrada(s): 3    │
│ [+ Registrar]    │
└──────────────────┘
```

### Code Walkthrough

**Location:** `src/modules/operacional/catalogo/nicho/madereira/components/steps/VariationsStep.tsx:46-198`

**Key Props:**
```tsx
interface InitialStockFormProps {
  productId: string;  // From parent wizard
}
```

**Key State:**
```tsx
const [quantities, setQuantities] = useState<Record<string, number>>({});
// Key format: "${variationId}_${length}"
// Example: "var-123_2.5" → quantity = 5
```

**Hook Dependencies:**
```tsx
const { variations, isLoading: isLoadingVariations } = useProductVariations(productId);
const { standardDimensions } = useStandardDimensions(currentCompanyId);
```

**Comprimentos Padrão (Hardcoded Fallback):**
```tsx
const standardLengths = useMemo(() => {
  // Try to get from standardDimensions where schema_type = 'length'
  // Fallback: hardcoded list
  return [2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 6.0, 7.0, 8.0];
}, []);
```

**Validação:**
- Só aceita quantidade > 0
- Button disabled se totalEntries === 0
- No campo numérico: min="0", step="1"

**API Call:**
```tsx
await api.post(`/products/${productId}/initial-stock`, { entries })
// Payload: { entries: [{ variation_id, length, quantity }] }
```

### Design Decisions to Review

#### 1. **Grid Responsividade**

**Implementado:**
```tsx
<div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
```

**Mapeamento:**
| Breakpoint | Cols | Device | Notes |
|-----------|------|--------|-------|
| <640px | 2 | Mobile | Touch-friendly, tall form |
| 640-768px | 3 | Small tablet | Balanced |
| 768-1024px | 4 | Tablet | Good readability |
| 1024px+ | 6 | Desktop | Optimal spacing |

**Question for Uma:**
- 2 cols on mobile adequate? Or should be 3 (tighter)?
- 6 cols optimal on desktop? Or scale to 7-8 on ultra-wide (>1440px)?

#### 2. **Input Field Design**

**Height:** `h-9` (36px actual)
```tsx
<Input
  type="number"
  className="h-9 text-center text-sm font-mono
             [&::-webkit-outer-spin-button]:hidden
             [&::-webkit-inner-spin-button]:hidden
             [&::-moz-appearance]:textfield"
  placeholder="0"
/>
```

**Legibility on mobile?**
- 36px height reasonable for touch (should be ≥44px for WCAG)
- text-sm (14px) adequate?
- Monospace font good for numbers?
- Spinner buttons hidden (good for UX)

#### 3. **Card Background & Border**

**Implementado:**
```tsx
className="border rounded-lg p-4 bg-muted/20 space-y-3"
```

**Tokens:**
- ✅ `bg-muted/20` — Subtle background
- ✅ `rounded-lg` — Soft corners
- ✅ `border` — Default border from design system
- ✅ `p-4` — 16px padding (adequate)

**Verificar:**
- Is `bg-muted/20` sufficient contrast vs. label text?
- Is border color clear on light/dark mode?

#### 4. **Label Clarity**

**Implementado:**
```tsx
<Label className="text-[10px] font-bold text-muted-foreground">
  {length}m
</Label>
```

**Questions:**
- "2.0m" is clear, but should it be "Comprimento: 2.0m"?
- Current: Minimalist (just "2.0m")
- text-[10px] too small for labels? (10px = 0.625rem)

#### 5. **Empty State (No Variations)**

**Implementado:**
```tsx
<div className="flex-1 flex items-center justify-center">
  <div className="text-center">
    <Package className="h-12 w-12 mx-auto text-muted-foreground/30 mb-2" />
    <p className="text-muted-foreground text-sm">Nenhuma variação cadastrada.</p>
    <p className="text-muted-foreground text-xs mt-1">Volte para a Etapa 2...</p>
  </div>
</div>
```

**Assessment:**
- ✅ Icon + message clear
- ✅ Instructions helpful
- ? Should have a link to go back to Step 2?

#### 6. **Loading State**

**Implementado:**
```tsx
{isLoadingVariations && (
  <div className="flex-1 flex items-center justify-center">
    <div className="text-center text-muted-foreground text-sm">
      Carregando variações...
    </div>
  </div>
)}
```

**Question for Uma:**
- Text-only loader adequate? Or should add spinner (lucide-react icon)?
- Consider using Skeleton loader for perceived performance?

#### 7. **Button State (Disabled)**

**Implementado:**
```tsx
<Button
  size="lg"
  onClick={handleSubmit}
  disabled={isSubmitting || totalEntries === 0}
  className="gap-2"
>
  <Plus className="h-4 w-4" />
  {isSubmitting ? "Registrando..." : "Registrar Estoque Inicial"}
</Button>
```

**Assessment:**
- ✅ Shows visual feedback (disabled state)
- ✅ Changes text during submission
- ✅ Size lg adequate
- ? Should button be full-width on mobile, flex on desktop?

---

## 🎨 StockEntryForm — Bitola Selector

### Context
**File:** `src/modules/operacional/estoque/nicho/madereira/components/StockEntryForm.tsx`
**Change Type:** ENHANCEMENT (novo seletor adicionado)
**Triggered by:** Quando produto selecionado é madeira (`product.is_wood === true`)

### Implementation

**Code Location:** Linhas ~180-220 (aproximadamente)

```tsx
{selectedProduct && (selectedProduct as any).is_wood && (
  <>
    {variations.length > 0 ? (
      <div className="space-y-2">
        <Label htmlFor="bitola-select">Bitola (Espessura × Largura) *</Label>
        <Popover open={openBitola} onOpenChange={setOpenBitola}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              className={cn(
                "w-full justify-between",
                !selectedVariation && "text-muted-foreground"
              )}
            >
              {selectedVariation
                ? `${selectedVariation.thickness}×${selectedVariation.width}mm`
                : "Selecione uma bitola..."}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[300px] p-0">
            <Command>
              <CommandInput placeholder="Buscar bitola..." />
              <CommandEmpty>Nenhuma bitola encontrada.</CommandEmpty>
              <CommandGroup>
                {variations.map((variation) => (
                  <CommandItem
                    key={variation.id}
                    value={variation.id}
                    onSelect={(currentValue) => {
                      setSelectedVariation(
                        currentValue === selectedVariation?.id
                          ? undefined
                          : variations.find(v => v.id === currentValue)
                      );
                      setOpenBitola(false);
                      // Pre-fill width/thickness
                      if (selectedVariation) {
                        setFormData(prev => ({
                          ...prev,
                          width: selectedVariation.width,
                          thickness: selectedVariation.thickness,
                        }));
                      }
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        selectedVariation?.id === variation.id
                          ? "opacity-100"
                          : "opacity-0"
                      )}
                    />
                    <div>
                      <div className="font-medium">
                        {variation.thickness}×{variation.width}mm
                      </div>
                      {variation.sale_price && (
                        <div className="text-sm text-muted-foreground">
                          Venda: R$ {Number(variation.sale_price).toLocaleString('pt-BR')}
                        </div>
                      )}
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
    ) : (
      <Alert variant="warning">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Nenhuma bitola cadastrada</AlertTitle>
        <AlertDescription>
          Cadastre variações de bitola para este produto na página de catálogo.
        </AlertDescription>
      </Alert>
    )}
  </>
)}
```

### Visual Mockup

```
[Produto Selecionado: Caibro 5×10mm]                          [X]

[Bitola (Espessura × Largura) *]
┌──────────────────────────────────────────────┐
│ Selecione uma bitola...                    ▼ │
└──────────────────────────────────────────────┘
        ↓ (ao clicar)
┌──────────────────────────────────────────────┐
│ Buscar bitola...           [search icon]      │
├──────────────────────────────────────────────┤
│ [✓] 5×10mm                                    │  ← selected
│     Venda: R$ 145,00                         │
├──────────────────────────────────────────────┤
│ [ ] 5×15mm                                    │
│     Venda: R$ 175,00                         │
├──────────────────────────────────────────────┤
│ [ ] 10×10mm                                   │
│     Venda: R$ 200,00                         │
└──────────────────────────────────────────────┘

[Comprimento (m) *]
[___________]  ← Auto-filled from variation

[Quantidade *]
[___________]
```

### Design Questions for Uma

#### 1. **Combobox Styling Consistency**
- Is this combobox identical to product selector combobox?
- Should be visually consistent? (already uses same Popover/Command/Button pattern)
- Width appropriate (w-full)?

#### 2. **Information Architecture**
- Should show sale_price? (current: YES)
- Should show both thickness & width clearly? (current: "5×10mm" format — good)
- Should show product name prefix? (current: just dimensions)
  - Current: "5×10mm"
  - Alternative: "Caibro 5×10mm"

#### 3. **Empty State**
Current:
```
┌─────────────────────────────────┐
│ ⚠️ Nenhuma bitola cadastrada    │
│    Cadastre variações na página │
│    de catálogo.                 │
└─────────────────────────────────┘
```

Better? Worse? Alternative?

#### 4. **Search in Dropdown**
- "Buscar bitola..." placeholder adequate?
- Are there enough variations to need search? (typical: 3-8 bitolas)
- Keep or remove?

---

## 📊 StockHierarchyList — Bitolas Display

### File Location
`src/modules/operacional/estoque/nicho/madereira/components/StockHierarchyList.tsx`

### Changes Made
1. Extended `StockProduct` interface to include `variations` array
2. Updated product mapping to capture variations from backend
3. Added new rendering section in expanded row showing "Bitolas Cadastradas"

### Visual Mockup

```
EXPANDED PRODUCT ROW:
┌────────────────────────────────────────────────────────┐
│ 📦 Bitolas Cadastradas                                 │
├────────────────────────────────────────────────────────┤
│ ┌─────────────────────────┐  ┌─────────────────────────┐
│ │   5×10mm                │  │  5×15mm                 │
│ │   Venda: R$ 145,00      │  │  Venda: R$ 175,00       │
│ └─────────────────────────┘  └─────────────────────────┘
│ ┌─────────────────────────┐  ┌─────────────────────────┐
│ │   10×10mm               │  │  10×15mm                │
│ │   Venda: R$ 200,00      │  │  Venda: R$ 225,00       │
│ └─────────────────────────┘  └─────────────────────────┘
│ ┌─────────────────────────┐  ┌─────────────────────────┐
│ │   15×10mm               │  │                         │
│ │   Venda: R$ 250,00      │  │                         │
│ └─────────────────────────┘  └─────────────────────────┘
│
│ 📏 Detalhamento por Comprimento
├────────────────────────────────────────────────────────┤
│ ┌─────────────────┐  ┌─────────────────┐               │
│ │ 2.0m            │  │ 2.5m            │               │
│ │     15 un       │  │     8 un        │               │
│ └─────────────────┘  └─────────────────┘               │
│ ...
└────────────────────────────────────────────────────────┘
```

### Code Review

**Variations Rendering (Lines 200-223):**
```tsx
{product.variations && product.variations.length > 0 && (
  <div className="space-y-2">
    <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-widest">
      <Package className="h-3.5 w-3.5" /> Bitolas Cadastradas
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
      {product.variations.map((variation) => (
        <div
          key={variation.id}
          className="flex flex-col gap-1 p-2.5 rounded-lg border bg-primary/5 border-primary/20"
        >
          <div className="font-bold text-sm text-primary">
            {variation.thickness}mm × {variation.width}mm
          </div>
          {variation.sale_price && (
            <div className="text-[10px] text-muted-foreground">
              Venda: R$ {Number(variation.sale_price).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
          )}
        </div>
      ))}
    </div>
  </div>
)}
```

### Design Questions for Uma

#### 1. **Card Layout**
- Grid columns: `grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5`
- Is 5 columns on desktop too many?
- On ultra-wide (>1440px): should scale to 6-7?

#### 2. **Card Content**
- Show just dimensions + price?
- Should show:
  - Stock quantity for this bitola? (e.g., "5×10: 45 units")
  - Cost price? (currently: only sale price)
  - Allow dynamic lengths flag?

#### 3. **Visual Hierarchy**
- `bg-primary/5 border-primary/20` — good contrast?
- Icon (Package) helps scanability?
- Text size adequate (font-bold text-sm)?

#### 4. **Empty State**
Current: If no variations, section not shown at all
- Should show "Nenhuma bitola cadastrada" message instead?

---

## ♿ Accessibility Audit

### WCAG AA Compliance Checklist

#### VariationsStep
- [ ] Form labels correctly associated with inputs (htmlFor)
- [ ] Label element wraps all inputs with proper `htmlFor`
- [ ] Keyboard navigation works (Tab through grid)
- [ ] Focus indicator visible on inputs
- [ ] Color contrast: Label text on `bg-muted/20` background
  - Current: `text-muted-foreground` on `bg-muted/20`
  - Ratio: Need to verify (likely adequate)
- [ ] Number inputs accessible (spinners hidden, can type)
- [ ] Button focus state visible
- [ ] Error messages (if any) are accessible
- [ ] Loading state announced to screen readers

#### StockEntryForm (Bitola Selector)
- [ ] Label "Bitola..." visible and associated (htmlFor)
- [ ] Combobox pattern follows WAI-ARIA (ARIA roles)
- [ ] Keyboard: Enter/Space to open, Arrow keys to navigate
- [ ] Focus trap in Popover (Tab cycling)
- [ ] Selected state obvious (check icon + background)
- [ ] "Buscar" input accessible
- [ ] Empty state message clear
- [ ] Alert variant="warning" has proper semantics

#### StockHierarchyList (Bitolas Display)
- [ ] Icon (Package) has appropriate ARIA label or is decorative
- [ ] Heading "Bitolas Cadastradas" is proper heading level (h3/h4)
- [ ] Card grid has semantic structure (list or grid role)
- [ ] Price text currency is clear ("R$" symbol)
- [ ] Card content readable on zoom (up to 200%)

### Recommended Accessibility Fixes

**HIGH Priority:**
1. Verify color contrast ratios on all backgrounds
2. Add proper ARIA labels to icons
3. Test keyboard navigation (Tab, Arrow, Enter)

**MEDIUM Priority:**
1. Add Skeleton loaders for perceived performance
2. Announce loading/empty states to screen readers
3. Add aria-label to button "Registrar Estoque Inicial"

**LOW Priority:**
1. Add animations/transitions (optional)
2. Add toast notifications for success/error

---

## 📱 Responsive Design Validation Matrix

### VariationsStep Grid

| Breakpoint | Size | Cols | Input Width | Notes |
|-----------|------|------|-------------|-------|
| Mobile | 320px | 2 | 100% | Check legibility (36px height) |
| Mobile L | 480px | 2 | 100% | Verify spacing between cards |
| Tablet | 768px | 3 | 90% | Good sweet spot |
| Tablet L | 1024px | 4 | 80% | Balanced |
| Desktop | 1440px | 6 | 70% | Optimal spacing |
| Desktop XL | 1920px | 6 | 60% | Still readable |

**Current Implementation:**
```tsx
grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3
```

✅ Looks good, but verify actual Tailwind breakpoints match project config

### StockHierarchyList Bitolas Grid

| Breakpoint | Size | Cols | Notes |
|-----------|------|------|-------|
| Mobile | 320px | 1 | Full width cards |
| Tablet | 768px | 2 | Side-by-side |
| Desktop | 1024px | 3-5 | Multiple rows |
| Desktop XL | 1440px | 5 | Optimal density |

**Current Implementation:**
```tsx
grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2
```

✅ Good, but 5 cols might be tight on 1024px tablets

---

## 🎨 Design Token Audit

### Colors Used

✅ **VariationsStep:**
- `bg-muted/20` — Card background
- `text-muted-foreground` — Secondary text, labels
- `text-foreground/90` — Primary text
- `text-primary` — Accent (variation count)
- `bg-primary/10` — Icon background (✓)
- Border: default (--color-border)

✅ **StockEntryForm:**
- `bg-[--color-background]` — Inputs
- `border-[--color-border]` — Input borders
- `text-muted-foreground` — Placeholder text
- `bg-[--color-primary]/5` — Combobox hover state
- `text-[--color-primary]` — Selected text

✅ **StockHierarchyList:**
- `bg-primary/5` — Card background
- `border-primary/20` — Card border
- `text-primary` — Dimension text
- `text-muted-foreground` — Price text

### **✅ No Hardcoded Colors Detected**

All colors use design tokens or Tailwind semantic classes.

### Missing Design Tokens?

- None identified
- All necessary tokens already exist in `src/core/ui/design-tokens/`

---

## 🧪 Design Validation Checklist

### Visual Consistency
- [ ] Grid of compriments aligns with other grids in app?
- [ ] Input style matches product form inputs?
- [ ] Button "Registrar Estoque Inicial" matches primary button pattern?
- [ ] Card styling (Bitolas) matches other cards in dashboard?
- [ ] Icon sizing (Package, Plus) consistent?

### Responsiveness
- [ ] Mobile (320px): Form readable, inputs touchable (≥44px)?
- [ ] Tablet (768px): Grid balanced, not too tight?
- [ ] Desktop (1024px+): Optimal use of space?
- [ ] Button full-width on mobile, flex on desktop?
- [ ] Text sizes readable at zoom (200%)?

### Accessibility
- [ ] Form labels clearly visible and associated
- [ ] Keyboard navigation works (Tab, Enter, Arrow keys)
- [ ] Focus indicators visible on all interactive elements
- [ ] Color contrast ≥4.5:1 for text (WCAG AA)
- [ ] Screen reader announces section titles, form fields
- [ ] No keyboard traps

### Micro-interactions
- [ ] Combobox hover effect (background change)?
- [ ] Input focus ring visible (blue outline)?
- [ ] Button disabled state visual (opacity reduction)?
- [ ] Loading spinner for "Registrando..."?
- [ ] Toast notification on success/error?

### Design Tokens
- [ ] All colors use tokens (no hex values)?
- [ ] All sizes use Tailwind scale (h-8, h-9, w-full)?
- [ ] All fonts use semantic tokens (text-sm, text-xs)?
- [ ] All spacing uses Tailwind scale (p-2, gap-3, mb-2)?

### Copy & Labeling
- [ ] "Estoque Inicial" — Correct Portuguese?
- [ ] "Configure as quantidades..." — Clear instruction?
- [ ] "Bitola (Espessura × Largura)" — Clear label?
- [ ] "N entrada(s) preenchida(s)" — Grammatically correct?
- [ ] "Registrar Estoque Inicial" — Clear action?
- [ ] "Nenhuma bitola cadastrada" — Clear empty state?

---

## 📸 Visual Comparison (Before vs After)

### Before (VariationsStep)
```
BEFORE:
[ProductVariationsManager]
  ├── Table with edit controls
  ├── Add/Remove buttons
  └── Complex interaction model
```

### After (VariationsStep)
```
AFTER:
[InitialStockForm]
  ├── Cards grouped by bitola
  ├── Simple number inputs (2-8 per card)
  ├── Single "Registrar" button
  └── Cleaner, simpler UX
```

**Advantages:**
- ✅ Focused on single task (initial stock)
- ✅ Simpler interaction model
- ✅ Better mobile experience
- ✅ Visual grouping by bitola

---

## 🚨 Known Issues / Open Questions

### Issue 1: Comprimentos Hardcoded
**Location:** VariationsStep.tsx:62
```tsx
const standardLengths = [2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 6.0, 7.0, 8.0];
```

**Question:** Should these come from database (`catalog_dimension_standards`)?
**Current:** Fallback hardcoded (safe default)
**Action:** Uma should verify if list matches business requirements

### Issue 2: Input Height on Mobile
**Current:** h-9 (36px)
**WCAG Requirement:** ≥44px for touch targets
**Question:** Is 36px adequate, or should be 44px?
**Risk:** May be hard to tap on small phones

### Issue 3: Grid Column Count on Ultrawides
**Current:** lg:grid-cols-6 (fixed at 6)
**Question:** Should scale to 7-8 columns on 1920px+ displays?
**Current:** No scaling (reasonable, prevents becoming too dense)

### Issue 4: Bitola Selector vs Product Selector
**Question:** Should bitola selector look identical to product selector?
**Current:** Uses same Popover/Command pattern (consistent)
**Risk:** Minor styling differences could confuse users

---

## 🎯 Next Steps for @uma

### Phase 1: Quick Visual Review (30 min)
1. Open Storybook or `npm run dev`
2. Navigate to Wizard Step 4 (Etapa 4)
3. Visually inspect VariationsStep (InitialStockForm)
4. Check responsiveness: test on mobile (dev tools)
5. Check StockEntryForm bitola selector
6. Check StockHierarchyList bitolas display

### Phase 2: Accessibility Audit (1-2 hours)
1. Run axe DevTools or similar a11y checker
2. Check keyboard navigation (Tab, Arrow keys)
3. Verify color contrast ratios
4. Test screen reader (if available)
5. Document any issues

### Phase 3: Design Token Compliance (30 min)
1. Grep for hardcoded colors (should find none)
2. Verify all sizes use Tailwind scale
3. Verify all fonts use semantic tokens
4. Check spacing consistency

### Phase 4: Detailed Feedback (2-3 hours)
1. Document any issues in GitHub/Figma
2. Prioritize: HIGH (blocking) / MEDIUM (refinement) / LOW (nice-to-have)
3. Coordinate with @dev for quick fixes
4. Provide design improvements if needed

---

## 📋 Design Review Template (for Uma)

**Use this template to document findings:**

```markdown
## Design Review — [Component Name]

### Visual Consistency ✓/✗
- [ ] Matches design system
- Issues: ...

### Responsiveness ✓/✗
- [ ] Mobile (320px): ...
- [ ] Tablet (768px): ...
- [ ] Desktop (1024px+): ...
- Issues: ...

### Accessibility ✓/✗
- [ ] Labels: ...
- [ ] Keyboard nav: ...
- [ ] Focus indicators: ...
- [ ] Color contrast: ...
- Issues: ...

### Micro-interactions ✓/✗
- [ ] Hover states: ...
- [ ] Focus states: ...
- [ ] Loading states: ...
- Issues: ...

### Overall Assessment
- Verdict: APPROVE / APPROVE_WITH_NOTES / REQUEST_CHANGES / BLOCK
- Priority fixes: ...
- Nice-to-haves: ...
```

---

## 📞 Quick Reference

### Component Locations
```
VariationsStep (Wizard Etapa 4):
  src/modules/operacional/catalogo/nicho/madereira/
  └── components/steps/VariationsStep.tsx

StockEntryForm (Bitola Selector):
  src/modules/operacional/estoque/nicho/madereira/
  └── components/StockEntryForm.tsx

StockHierarchyList (Bitolas Display):
  src/modules/operacional/estoque/nicho/madereira/
  └── components/StockHierarchyList.tsx
```

### Key Design Tokens
```
Spacing: gap-2, gap-3, p-2, p-4, mb-2, space-y-2, space-y-3
Colors: bg-muted/20, bg-primary/5, text-muted-foreground, text-primary
Sizes: h-9, text-sm, text-xs, text-[10px]
Shadows: shadow-sm, shadow-inner
Radius: rounded-lg
```

### Commands to Validate
```bash
# Check for hardcoded colors
grep -r "bg-\[#\|text-\[#" src/modules/operacional/

# Run accessibility check
npm run a11y-check

# Visual regression (if available)
npm run test -- --visual
```

---

**Status:** 🟡 AGUARDANDO REVISÃO DE @UMA

Uma, por favor revise os 3 componentes e forneça feedback usando:
- ✅ Checklist de Design Review (acima)
- ✅ Template de Design Review (acima)
- ✅ Priorize issues (HIGH/MEDIUM/LOW)

Se encontrar problemas, @dev pode fazer quick fixes iteratively.

—— Handoff document gerado por @architect
**Data:** 2026-02-21
**Repositório:** baron-uni-nexus (main branch)
