# Module Structure Standard (Padrão Ouro)

**Status:** ✅ **OFFICIAL STANDARD**
**Date:** 2026-03-05
**Version:** 1.0
**Applies to:** All modules starting March 2026

---

## 🎯 The One Rule: Every Module MUST Follow This Structure

```
src/modules/[SYSTEM]/[AREA]/
├── nicho/
│   ├── madereira/                    ← Niche-specific implementation
│   │   ├── components/               ← React components (required)
│   │   ├── config/                   ← Module config & menu (required)
│   │   ├── hooks/                    ← Custom React hooks (required)
│   │   ├── pages/                    ← Page components (required)
│   │   ├── types/                    ← TypeScript types/interfaces (required)
│   │   ├── utils/                    ← Helper functions (required)
│   │   ├── [AreaName]Module.tsx      ← Entry point (required)
│   │   └── index.ts                  ← Barrel export (required)
│   │
│   └── corretora/                    ← Another niche (same structure)
│
├── _base/                            ← OPTIONAL: Shared between niches
│   ├── components/                   ← Shared components
│   ├── hooks/                        ← Shared hooks
│   └── types/                        ← Shared types
│
└── index.tsx                         ← System/area entry point
```

---

## 📋 Required Folders (ALWAYS)

Every module at `/nicho/[niche]/` MUST have:

| Folder | Purpose | Example Contents |
|--------|---------|------------------|
| **components/** | React UI components | `ProductList.tsx`, `QuotationForm.tsx` |
| **config/** | Module configuration | `menu.config.ts`, `module.config.ts`, `settings.config.tsx` |
| **hooks/** | Custom React hooks | `useFetchData.ts`, `useFormState.ts` |
| **pages/** | Page-level components | `Dashboard.tsx`, `ListPage.tsx` |
| **types/** | TypeScript types | `Domain.ts`, `API.ts`, `Props.ts` |
| **utils/** | Helper functions | `formatters.ts`, `validators.ts` |
| **[AreaName]Module.tsx** | Module entry point | Returns module component |
| **index.ts** | Barrel export | Re-exports all public APIs |

---

## 🟡 Optional Folders (Add ONLY If Needed)

Add these folders ONLY when your module needs them:

| Folder | Use When | Example |
|--------|----------|---------|
| **_base/** | Sharing code between niches in SAME area | Common components for madereira & corretora |
| **database/** | Need database queries/operations | `queries.ts`, `mutations.ts` |
| **repositories/** | Using repository pattern for data access | `CustomerRepository.ts` |
| **schemas/** | Need validation schemas (Zod, etc) | `createProductSchema.ts` |
| **constants/** | Have module-specific constants | `STATUS_OPTIONS`, `DEFAULT_SORT` |
| **lib/** | Internal library/utility modules | `auth/`, `transformers/`, `validators/` |
| **context/** | Using React Context for state | `FormContext.tsx`, `DataContext.tsx` |
| **settings/** | Have custom settings UI | `SettingsPanel.tsx`, `PreferencesForm.tsx` |
| **docs/** | Complex module needing documentation | `README.md`, `ARCHITECTURE.md` |

---

## ❌ NEVER Use These Patterns

| Pattern | Problem | Use Instead |
|---------|---------|-------------|
| **shared/** | Too vague, unclear sharing scope | Use `_base/` for niches, or place in parent area |
| **services/** | Confusing in React context | Use `hooks/` for logic, `utils/` for helpers |
| **store/** | Not used in this architecture | Use `context/` if needed for React state |
| **api/** | Backend concern, not frontend | API calls should be in `hooks/` or `utils/` |
| **middleware/** | Not applicable to frontend modules | Use higher-order components or hooks |

---

## 📁 _base Folder Rules

Use `_base/` when code is shared between niches of the SAME area:

### CORRECT Usage

```
comercial/crm/
├── _base/                           ← Shared between ALL niches
│   ├── components/
│   │   └── ContactForm.tsx          ← Both madereira & corretora use this
│   └── hooks/
│       └── useContactData.ts        ← Shared hook
├── nicho/
│   ├── madereira/
│   │   ├── pages/
│   │   │   └── MadeiraraCRM.tsx     ← Madereira-specific page
│   │   └── index.ts
│   └── corretora/
│       ├── pages/
│       │   └── CorretoraC RM.tsx   ← Corretora-specific page
│       └── index.ts
└── index.tsx
```

### WRONG Usage

```
❌ DON'T create _base at system level:
comercial/_base/           ← NO! Use comercial/[area]/_base instead

❌ DON'T create _base for code used by only 1 niche:
comercial/crm/nicho/madereira/_base/  ← NO! Put in components/, hooks/ directly

❌ DON'T use shared/ folder:
comercial/crm/shared/                 ← NO! Use _base instead
```

---

## 🔧 Naming Files & Folders

### Components
```tsx
// components/
✓ ProductList.tsx          (PascalCase, descriptive)
✓ ProductCard.tsx
✓ QuotationForm.tsx
✓ SalesChart.tsx

// components/shared/  (if grouping related)
✓ components/forms/
✓ components/charts/
✓ components/modals/

❌ components/Comp.tsx     (too short)
❌ components/product-list.tsx (kebab-case wrong for components)
```

### Hooks
```tsx
// hooks/
✓ useProductData.ts        (camelCase, use prefix)
✓ useFetchQuotations.ts
✓ useFormValidation.ts
✓ useSalesMetrics.ts

❌ hooks/ProductData.ts    (no use prefix)
❌ hooks/useProductDataAndLogic.ts (too long)
```

### Utils
```tsx
// utils/
✓ formatters.ts            (plural, specific purpose)
✓ validators.ts
✓ transformers.ts
✓ dateHelpers.ts

// lib/  (for complex utilities)
✓ lib/calculations/
✓ lib/transformers/
✓ lib/validators/

❌ utils/helpers.ts        (too generic)
```

### Types
```tsx
// types/
✓ Product.ts              (singular, domain entity)
✓ API.ts                  (API response types)
✓ Props.ts                (Component prop types)
✓ Domain.ts               (Core domain types)

❌ types/ProductTypes.ts   (redundant)
```

---

## 📦 Folder Structure Examples

### Example 1: Simple Module (CRM)

```
comercial/crm/
├── nicho/
│   ├── madereira/
│   │   ├── components/
│   │   │   ├── KanbanBoard.tsx
│   │   │   ├── DealCard.tsx
│   │   │   └── index.ts
│   │   ├── config/
│   │   │   ├── menu.config.ts
│   │   │   └── module.config.ts
│   │   ├── hooks/
│   │   │   ├── useDeals.ts
│   │   │   ├── useFunnels.ts
│   │   │   └── index.ts
│   │   ├── pages/
│   │   │   ├── CRMPage.tsx
│   │   │   └── index.ts
│   │   ├── types/
│   │   │   ├── Deal.ts
│   │   │   └── API.ts
│   │   ├── utils/
│   │   │   ├── formatters.ts
│   │   │   └── validators.ts
│   │   ├── CRMModule.tsx
│   │   └── index.ts
│   └── corretora/
│       └── (same structure)
│
├── _base/                      ← Shared between niches
│   ├── components/
│   │   └── ContactForm.tsx
│   └── hooks/
│       └── useContactData.ts
│
└── index.tsx
```

### Example 2: Complex Module (Marketing)

```
comercial/marketing/
├── nicho/
│   ├── madereira/
│   │   ├── components/
│   │   │   ├── CampaignForm.tsx
│   │   │   ├── AnalyticsChart.tsx
│   │   │   ├── forms/
│   │   │   │   ├── CreateCampaign.tsx
│   │   │   │   └── EditCampaign.tsx
│   │   │   └── index.ts
│   │   ├── config/
│   │   │   ├── menu.config.ts
│   │   │   ├── module.config.ts
│   │   │   └── settings.config.tsx
│   │   ├── hooks/
│   │   │   ├── useCampaigns.ts
│   │   │   ├── useAnalytics.ts
│   │   │   └── index.ts
│   │   ├── pages/
│   │   │   ├── CampaignsList.tsx
│   │   │   ├── CampaignDetail.tsx
│   │   │   └── index.ts
│   │   ├── types/
│   │   │   ├── Campaign.ts
│   │   │   ├── Analytics.ts
│   │   │   └── API.ts
│   │   ├── utils/
│   │   │   ├── formatters.ts
│   │   │   ├── validators.ts
│   │   │   └── transformers.ts
│   │   ├── lib/                 ← Complex utilities
│   │   │   ├── calculations/
│   │   │   ├── transformers/
│   │   │   └── validators/
│   │   ├── context/             ← State management
│   │   │   └── CampaignContext.tsx
│   │   ├── MarketingModule.tsx
│   │   └── index.ts
│   └── corretora/
│       └── (same structure)
│
├── _base/
│   ├── components/
│   │   └── AnalyticsChart.tsx
│   └── hooks/
│       └── useAnalytics.ts
│
└── index.tsx
```

---

## 🚀 Creating a New Module: Quick Checklist

### Step 1: Create Folder Structure

```bash
mkdir -p src/modules/[system]/[area]/nicho/[niche]/{components,config,hooks,pages,types,utils}
```

### Step 2: Create Required Files

```bash
# Entry point
touch src/modules/[system]/[area]/nicho/[niche]/[AreaName]Module.tsx

# Config files
touch src/modules/[system]/[area]/nicho/[niche]/config/{menu,module,settings}.config.ts

# Index files
touch src/modules/[system]/[area]/nicho/[niche]/index.ts
touch src/modules/[system]/[area]/index.tsx
```

### Step 3: Create Barrel Exports

```typescript
// components/index.ts
export * from './ComponentName';

// hooks/index.ts
export * from './useHookName';

// types/index.ts
export * from './DomainType';

// [AreaName]Module.tsx
export default function [AreaName]Module() {
  return <div>Module content</div>;
}

// index.ts (at nicho/[niche]/)
export * from './components';
export * from './hooks';
export * from './types';
export { default as [AreaName]Module } from './[AreaName]Module';
```

### Step 4: Validation Checklist

- [ ] ✅ `components/` exists with at least 1 component
- [ ] ✅ `config/` exists with `menu.config.ts` and `module.config.ts`
- [ ] ✅ `hooks/` exists (even if empty initially)
- [ ] ✅ `pages/` exists with at least 1 page
- [ ] ✅ `types/` exists with domain types
- [ ] ✅ `utils/` exists (even if empty initially)
- [ ] ✅ `[AreaName]Module.tsx` exists
- [ ] ✅ `index.ts` has all exports
- [ ] ✅ Can import from `@/modules/[system]/[area]/`
- [ ] ✅ No `shared/` folder (use `_base/` instead)
- [ ] ✅ No duplicate `services/` or `store/` folders

---

## 🎯 Rules Summary

### MUST Have
```
✓ components/
✓ config/
✓ hooks/
✓ pages/
✓ types/
✓ utils/
✓ [ModuleName]Module.tsx
✓ index.ts
```

### CAN Have (Optional)
```
? _base/
? database/
? repositories/
? schemas/
? constants/
? lib/
? context/
? settings/
? docs/
```

### MUST NOT Have
```
✗ shared/
✗ services/
✗ store/
✗ api/
✗ middleware/
```

---

## 📚 Related Documentation

- **CLAUDE.md** — Updated with this standard
- **MODULE-INTERNAL-STRUCTURE-ANALYSIS.md** — Analysis of current inconsistencies
- **REFACTORING-EXECUTION-COMPLETE.md** — Past refactoring details

---

**Version 1.0 - Approved March 2026**

*All new modules must follow this structure. Existing modules should be migrated gradually.*
