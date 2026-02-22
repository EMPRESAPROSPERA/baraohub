# UX Improvement Spec: AttributesStep (Wood Niche - Phase 2)

**Created by:** Uma (UX-Design-Expert)
**Date:** 2026-02-21
**Status:** Ready for Development
**Story ID:** [Reference in your story tracker]
**Complexity:** Medium (2-3 hours)

---

## 📋 Executive Summary

### Problems Identified
1. **State Reset Bug (CRITICAL)** — Active variations reset when switching wood species
2. **Layout Inefficiency (MEDIUM)** — Right panel (active variations) wastes horizontal space

### Solution Overview
1. **Implement per-species dimension state** — Allow users to maintain selections across species
2. **Convert right panel to 2-column grid** — Better space utilization and visual density
3. **Improve card density** — Compact variation cards with better visual hierarchy

### Expected Outcomes
- ✅ Users can switch between species without losing selected dimensions
- ✅ Right panel shows variations more compactly (2 columns instead of 1)
- ✅ Better comparison experience when evaluating multiple wood species

---

## 🔍 Current State Analysis

### Problem 1: State Reset on Species Switch

**Location:** `src/modules/operacional/catalogo/nicho/madereira/components/steps/AttributesStep.tsx:272`

**Current Code:**
```tsx
onClick={() => {
  setSelectedSpeciesId(selectedSpeciesId === s.id ? null : s.id);
  setSelectedDimensionIds([]); // ← ZEROS SELECTIONS
}}
```

**What Happens:**
1. User selects dimensions for Ipê (25×150, 25×200)
2. User clicks Jatobá
3. `selectedDimensionIds` immediately becomes `[]`
4. Variations list disappears from right panel
5. User has no context of what was previously selected

**Root Cause:** Single shared state for all species dimensions

**User Impact:** Cannot compare species side-by-side; loses context frequently

### Problem 2: Single-Column Layout

**Location:** `src/modules/operacional/catalogo/nicho/madereira/components/steps/AttributesStep.tsx:465-490`

**Current Rendering:**
```
Variações Ativas (5)

│ [1] 25 × 150 cm
│ Venda: R$ 50.00 | Custo: R$ 30.00
│ [Delete]
│
│ [2] 25 × 200 cm
│ Venda: R$ 60.00 | Custo: R$ 35.00
│ [Delete]
│ ... (continues vertically)
```

**Problem:** Wastes horizontal space on larger screens

---

## ✅ Solution Design

### Solution 1: Per-Species Dimension State

**Approach:** Replace single `selectedDimensionIds: string[]` with a record mapping:

```typescript
// BEFORE (line 71)
const [selectedDimensionIds, setSelectedDimensionIds] = useState<string[]>([]);

// AFTER
const [dimensionsBySpecies, setDimensionsBySpecies] = useState<Record<string, string[]>>({});
```

**Benefits:**
- Each species maintains independent selections
- User context is preserved when switching
- Smooth workflow for comparing multiple species

### Solution 2: Two-Column Right Panel

**Approach:** Update grid layout from 1 to 2 columns

```tsx
// BEFORE (line 467 in rightPanel map)
<div className="divide-y relative">
  {currentSpeciesVariations.map((v, idx) => (

// AFTER
<div className="grid grid-cols-2 gap-3 p-4 auto-rows-max">
  {currentSpeciesVariations.map((v, idx) => (
```

**Visual Result:**
```
┌─────────────────────────┐
│ [1] 25×150cm    │ [2] 25×200cm    │
│ R$ 50.00        │ R$ 60.00        │
└─────────────────────────┘
┌─────────────────────────┐
│ [3] 32×150cm    │ [4] 32×200cm    │
│ R$ 70.00        │ R$ 80.00        │
└─────────────────────────┘
```

---

## 🛠️ Implementation Steps

### Step 1: Update State Declaration

**File:** `AttributesStep.tsx` (around line 71)

**Change:**
```tsx
// OLD
const [selectedDimensionIds, setSelectedDimensionIds] = useState<string[]>([]);

// NEW
const [dimensionsBySpecies, setDimensionsBySpecies] = useState<Record<string, string[]>>({});
```

### Step 2: Create Helper Functions

**Add after state declarations (around line 75):**

```tsx
/**
 * Get selected dimensions for current species
 * Returns empty array if species has no selections
 */
const getSelectedDimensions = (speciesId: string | null): string[] => {
  if (!speciesId) return [];
  return dimensionsBySpecies[speciesId] ?? [];
};

/**
 * Update dimensions for a specific species
 * Creates entry if species not yet in record
 */
const setSelectedDimensionsForSpecies = (speciesId: string, dimensionIds: string[]) => {
  setDimensionsBySpecies(prev => ({
    ...prev,
    [speciesId]: dimensionIds
  }));
};

/**
 * Get current species dimensions from state
 * Used to replace selectedDimensionIds wherever it was used
 */
const currentSelectedDimensions = getSelectedDimensions(selectedSpeciesId);
```

### Step 3: Fix Species Selection Click Handler

**Location:** Line 272

**Change:**
```tsx
// OLD
onClick={() => {
  setSelectedSpeciesId(selectedSpeciesId === s.id ? null : s.id);
  setSelectedDimensionIds([]); // ← REMOVE THIS LINE
}}

// NEW
onClick={() => {
  setSelectedSpeciesId(selectedSpeciesId === s.id ? null : s.id);
  // ✓ DO NOT reset dimensions here - they're now per-species
}}
```

### Step 4: Replace All `selectedDimensionIds` References

Search and replace in the file:

| Old Reference | New Reference | Context |
|--------------|---------------|---------|
| `selectedDimensionIds` | `currentSelectedDimensions` | Display/read operations |
| `setSelectedDimensionIds(...)` | `setSelectedDimensionsForSpecies(selectedSpeciesId, ...)` | Update operations |
| `selectedDimensionIds.includes(dim.id)` | `currentSelectedDimensions.includes(dim.id)` | Checkbox state |
| `selectedDimensionIds.length` | `currentSelectedDimensions.length` | Button text/counter |

**Specific locations:**

1. **Line 178** (handleAddBitola):
```tsx
// OLD
setSelectedDimensionIds(p => [...p, result.id]);

// NEW
if (selectedSpeciesId) {
  setSelectedDimensionsForSpecies(selectedSpeciesId, [...currentSelectedDimensions, result.id]);
}
```

2. **Line 191** (handleGenerateVariations):
```tsx
// OLD
const targetDims = standardDimensions.filter(d => selectedDimensionIds.includes(d.id));

// NEW
const targetDims = standardDimensions.filter(d => currentSelectedDimensions.includes(d.id));
```

3. **Line 412** (dimension card):
```tsx
// OLD
const isSel = selectedDimensionIds.includes(dim.id);

// NEW
const isSel = currentSelectedDimensions.includes(dim.id);
```

4. **Line 417** (onClick handler):
```tsx
// OLD
onClick={() => setSelectedDimensionIds(p =>
  p.includes(dim.id) ? p.filter(x => x !== dim.id) : [...p, dim.id]
)}

// NEW
onClick={() => {
  if (!selectedSpeciesId) return;
  setSelectedDimensionsForSpecies(
    selectedSpeciesId,
    currentSelectedDimensions.includes(dim.id)
      ? currentSelectedDimensions.filter(x => x !== dim.id)
      : [...currentSelectedDimensions, dim.id]
  );
}}
```

5. **Line 395** (Select All button):
```tsx
// OLD
<Button ... onClick={() => setSelectedDimensionIds(standardDimensions.map(d => d.id))}>Todas</Button>

// NEW
<Button ... onClick={() => {
  if (!selectedSpeciesId) return;
  setSelectedDimensionsForSpecies(selectedSpeciesId, standardDimensions.map(d => d.id));
}}>Todas</Button>
```

6. **Line 396** (Counter display):
```tsx
// OLD
<div ... >{selectedDimensionIds.length} selecionadas</div>

// NEW
<div ... >{currentSelectedDimensions.length} selecionadas</div>
```

7. **Line 456** (Generate button):
```tsx
// OLD
disabled={selectedDimensionIds.length === 0}
{selectedDimensionIds.length} {selectedDimensionIds.length === 1 ? 'Variação' : 'Variações'}

// NEW
disabled={currentSelectedDimensions.length === 0}
{currentSelectedDimensions.length} {currentSelectedDimensions.length === 1 ? 'Variação' : 'Variações'}
```

### Step 5: Update Right Panel Layout

**Location:** Lines 466-490 (rightPanel prop)

**Change the container:**
```tsx
// OLD
<div className="divide-y relative">
  {currentSpeciesVariations.map((v, idx) => (
    <div key={v.id} className="p-3 hover:bg-muted/10 flex gap-4 group relative items-center">

// NEW
<div className="grid grid-cols-2 gap-3 p-4 auto-rows-max overflow-y-auto">
  {currentSpeciesVariations.map((v, idx) => (
    <div key={v.id} className="bg-background border border-border/60 rounded-lg p-3 hover:bg-muted/10 group relative transition-colors">
```

### Step 6: Adjust Card Content for 2-Column Layout

Update the card content structure to be more compact:

```tsx
// OLD (inside the flex gap-4 container)
<div className="h-6 w-6 flex items-center justify-center bg-muted/30 rounded-md text-[10px] font-mono text-muted-foreground">{idx + 1}</div>
<div className="flex-1 min-w-0">
  <div className="font-bold text-sm truncate">{displayValue(v.thickness)} x {displayValue(v.width)} {activeUnit}</div>
  <div className="text-[10px] text-muted-foreground flex gap-3 mt-0.5">
    <span className="font-mono text-green-700 font-bold">Venda: {formatCurrency(v.sale_price)}</span>
    <span className="font-mono">Custo: {formatCurrency(v.cost_price)}</span>
  </div>
</div>
<Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 h-8 w-8 text-red-500" onClick={() => deleteVariation.mutate(v.id)}>
  <Trash2 className="h-4 w-4" />
</Button>

// NEW (compact card for 2-column)
<div className="space-y-2">
  <div className="flex items-start justify-between gap-2">
    <div>
      <div className="font-bold text-xs">{displayValue(v.thickness)} × {displayValue(v.width)} {activeUnit}</div>
      <div className="text-[9px] text-muted-foreground mt-1">
        <div className="text-green-700 font-bold">V: {formatCurrency(v.sale_price)}</div>
        <div className="text-muted-foreground">C: {formatCurrency(v.cost_price)}</div>
      </div>
    </div>
    <Button
      variant="ghost"
      size="icon"
      className="opacity-0 group-hover:opacity-100 h-6 w-6 text-red-500 shrink-0"
      onClick={() => deleteVariation.mutate(v.id)}
    >
      <Trash2 className="h-3 w-3" />
    </Button>
  </div>
</div>
```

### Step 7: Update Empty State

**Location:** Lines 483-488

```tsx
// OLD
<div className="h-full flex flex-col items-center justify-center p-8 text-center text-muted-foreground/40 text-[10px] min-h-[150px]">

// NEW (adjusts to new grid layout)
<div className="col-span-2 flex flex-col items-center justify-center p-8 text-center text-muted-foreground/40 text-[10px] min-h-[150px]">
```

---

## 🧪 Testing Checklist

- [ ] **State Persistence**
  - [ ] Select Ipê + choose dimensions (25×150, 25×200)
  - [ ] Click Jatobá
  - [ ] Verify dimensions counter shows "0 selecionadas"
  - [ ] Click back to Ipê
  - [ ] Verify dimensions counter shows "2 selecionadas" (restored)

- [ ] **Generate Variations**
  - [ ] Generate variations for Ipê
  - [ ] Right panel shows 2 variations (2 columns)
  - [ ] Switch to Jatobá
  - [ ] Right panel is empty (correct)
  - [ ] Generate variations for Jatobá
  - [ ] Right panel shows 2 columns with new variations

- [ ] **Delete Variations**
  - [ ] Click delete button on a variation
  - [ ] Variation disappears from both layouts
  - [ ] Counter updates correctly

- [ ] **Visual Regression**
  - [ ] Left panel (species list) unchanged
  - [ ] Middle panel (bitolas) unchanged
  - [ ] Right panel renders in 2 columns on desktop
  - [ ] Cards remain readable (no text overflow)
  - [ ] Hover states work on delete buttons

- [ ] **Edge Cases**
  - [ ] No species selected → rightPanel shows empty state
  - [ ] 1 variation → displays in left column only
  - [ ] 5 variations → grid shows 2/2/1 layout correctly
  - [ ] Very long prices → truncate/format appropriately

---

## 📐 CSS/Tailwind Changes Summary

```tailwind
/* Right panel container */
FROM: divide-y relative
TO:   grid grid-cols-2 gap-3 p-4 auto-rows-max overflow-y-auto

/* Empty state */
FROM: h-full flex flex-col items-center...
TO:   col-span-2 flex flex-col items-center...

/* Variation card */
FROM: p-3 hover:bg-muted/10 flex gap-4 group relative items-center
TO:   bg-background border border-border/60 rounded-lg p-3 hover:bg-muted/10 group relative transition-colors
```

---

## 🎯 Acceptance Criteria

✅ **AC1:** Users can switch wood species without losing selected dimensions
- When species A has dimensions selected, switching to species B and back to species A restores selections

✅ **AC2:** Right panel displays variations in 2-column grid
- On desktop (≥768px), variations show 2 per row
- Cards are equally sized and readable

✅ **AC3:** All interactions work correctly
- Delete buttons remove variations
- Generate button creates new variations
- Unit switcher still works (MM/CM/M)

✅ **AC4:** No visual regressions
- Left panel (species) unchanged
- Middle panel (bitolas) unchanged
- All existing functionality preserved

✅ **AC5:** Responsive behavior maintained
- Adapt grid to `grid-cols-1 md:grid-cols-2` if needed for mobile

---

## 📚 Files to Modify

- `src/modules/operacional/catalogo/nicho/madereira/components/steps/AttributesStep.tsx` (primary file)

## 📊 Estimated Effort

- **Code Changes:** 1-1.5 hours
- **Testing:** 0.5 hours
- **Refinement:** 0.5 hours
- **Total:** ~2.5 hours

---

## 🔗 Related Documentation

- [MasterDetailLayout](../../core/ui/Layout/MasterDetailLayout.tsx) — Component reference
- [Design Tokens](../../core/ui/design-tokens/) — For any styling needs
- [useProductVariations Hook](../hooks/useProductVariations.ts) — No changes needed

---

## 📝 Notes for Developer

1. **State Shape Change:** This is a breaking change in how dimension selections are stored. Make sure to test thoroughly.
2. **Performance:** The new state shape (`Record<string, string[]>`) scales better with many species than the old approach.
3. **No Backend Changes:** This is purely a frontend UX improvement. API calls remain unchanged.
4. **Backwards Compatibility:** Not applicable (internal state only).

---

**Ready for @dev to execute!** 🚀

— Uma, desenhando com empatia 💝
