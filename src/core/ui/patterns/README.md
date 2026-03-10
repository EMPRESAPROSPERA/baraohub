# 🎨 Module Page Patterns — Design System

Standard, reusable patterns for all module pages across **Barão Hub**.

Ensures **visual and functional consistency** across:
- ✅ Comercial (CRM, Vendas, Marketing)
- ✅ Operacional (Catálogo, Estoque, Logística)
- ✅ Financeiro (Contas, Precificação)
- ✅ Gestão (RH, Direcionamento, Parceiros)
- ✅ Plataforma (Atendimento, Configurações)

---

## 📦 What's Included

### Components

#### `ModulePageLayout`
Standard wrapper that provides the unified structure for ALL module pages.

**Includes:**
- `ModuleSidebar` — Navigation sidebar
- `ModuleHeader` — Title, subtitle, icon
- `ModuleDataToolbar` — Filters, search, actions
- `ModuleTabList` — Section tabs/navigation
- Content area

**Visual Structure:**
```
┌─────────────────────────────────────┐
│ ◀ Header (Title + Icon)             │
├────────┬──────────────────────────┐
│ Sidebar│ Toolbar (Search/Filters) │
│        ├──────────────────────────┤
│        │ Tabs (Sections)          │
│        ├──────────────────────────┤
│        │                          │
│        │ Content Area             │
│        │                          │
│        └──────────────────────────┘
└────────────────────────────────────┘
```

**Props:**
```tsx
<ModulePageLayout
  // Header
  title="Gestão Financeira"
  subtitle="Madeireira"
  icon={<DollarSign />}

  // Sections/Tabs
  sections={[
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart /> },
    { id: 'contas', label: 'Contas', icon: <FileText /> },
  ]}
  activeSection={activeSection}
  onSectionChange={setActiveSection}

  // Layout Components
  sidebar={<YourSidebar />}
  toolbar={<YourToolbar />}

  // Content
  children={/* Your content */}
/>
```

---

### Hooks

#### `useModulePageState`
Manages common module page state.

**Returns:**
```tsx
{
  activeSection: string;           // Current active tab
  setActiveSection: (s) => void;   // Change active section
  viewMode: 'grid' | 'list';       // Table view mode
  setViewMode: (m) => void;        // Change view mode
  isCollapsed: boolean;            // Sidebar collapsed state
  setIsCollapsed: (c) => void;     // Toggle sidebar
  isModalOpen: Record<string, boolean>;  // Modal states
  openModal: (id) => void;         // Open specific modal
  closeModal: (id) => void;        // Close specific modal
  toggleModal: (id) => void;       // Toggle modal
}
```

**Usage:**
```tsx
const {
  activeSection,
  setActiveSection,
  viewMode,
  setViewMode,
  isModalOpen,
  openModal,
  closeModal,
} = useModulePageState('dashboard');
```

---

#### `useModuleFilters`
Manages search, filters, and pagination with debounced search.

**Returns:**
```tsx
{
  search: string;                       // Raw search value
  setSearch: (s) => void;              // Update search
  debouncedSearch: string;             // 300ms debounced search
  filters: Record<string, any>;        // Current filters
  setFilters: (f) => void;             // Replace filters
  addFilter: (key, value) => void;     // Add/update filter
  removeFilter: (key) => void;         // Remove filter
  page: number;                        // Current page
  setPage: (p) => void;                // Change page
  pageSize: number;                    // Items per page
  setPageSize: (s) => void;            // Change page size
  isFiltersOpen: boolean;              // Filter panel open state
  setIsFiltersOpen: (o) => void;       // Toggle filter panel
  resetFilters: () => void;            // Clear all filters & search
  activeFilterCount: number;           // Number of active filters
}
```

**Usage:**
```tsx
const {
  search,
  setSearch,
  debouncedSearch,
  filters,
  addFilter,
  removeFilter,
  page,
  pageSize,
  activeFilterCount,
  resetFilters,
} = useModuleFilters(50); // 50 items per page
```

---

## 🚀 Usage Examples

### Basic Module Page

```tsx
import { DollarSign, BarChart, FileText, X } from 'lucide-react';
import { ModulePageLayout, useModulePageState, useModuleFilters } from '@/core/ui/patterns';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';

export function FinanceiroPage() {
  const pageState = useModulePageState('dashboard');
  const filters = useModuleFilters(50);

  const sections = [
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart className="h-4 w-4" /> },
    { id: 'contas', label: 'Contas', icon: <FileText className="h-4 w-4" /> },
    { id: 'relatorios', label: 'Relatórios', icon: <FileText className="h-4 w-4" /> },
  ];

  return (
    <ModulePageLayout
      title="Gestão Financeira"
      subtitle="Madeireira"
      icon={<DollarSign className="h-6 w-6" />}
      sections={sections}
      activeSection={pageState.activeSection}
      onSectionChange={pageState.setActiveSection}
      toolbar={
        <div className="flex gap-3">
          <Input
            placeholder="Buscar..."
            value={filters.search}
            onChange={(e) => filters.setSearch(e.target.value)}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => filters.setIsFiltersOpen(!filters.isFiltersOpen)}
          >
            Filtros ({filters.activeFilterCount})
          </Button>
          {filters.activeFilterCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={filters.resetFilters}
              startIcon={<X className="h-4 w-4" />}
            >
              Limpar
            </Button>
          )}
        </div>
      }
    >
      {/* Content based on activeSection */}
      {pageState.activeSection === 'dashboard' && <DashboardContent />}
      {pageState.activeSection === 'contas' && <ContasContent />}
      {pageState.activeSection === 'relatorios' && <RelatoriosContent />}
    </ModulePageLayout>
  );
}
```

---

### With Sidebar

```tsx
import { ModulePageLayout } from '@/core/ui/patterns';

function CustomSidebar() {
  return (
    <div className="p-4 space-y-3">
      <h3 className="font-semibold">Navegação</h3>
      <nav className="space-y-2">
        <a href="#" className="block text-sm text-blue-600 hover:underline">Dashboard</a>
        <a href="#" className="block text-sm text-gray-600 hover:text-blue-600">Configurações</a>
      </nav>
    </div>
  );
}

export function MyModulePage() {
  const pageState = useModulePageState('overview');

  return (
    <ModulePageLayout
      title="Meu Módulo"
      sections={sections}
      activeSection={pageState.activeSection}
      onSectionChange={pageState.setActiveSection}
      sidebar={<CustomSidebar />}
    >
      {/* Content */}
    </ModulePageLayout>
  );
}
```

---

## ✅ Design Standards

All module pages using these patterns automatically inherit:

- ✅ **Consistent Layout** — Same header, sidebar, toolbar structure
- ✅ **Design Tokens** — CSS variables for colors, spacing, typography
- ✅ **Dark Mode** — Automatic dark mode support
- ✅ **Responsive** — Works on mobile, tablet, desktop
- ✅ **Accessibility** — WCAG compliant components
- ✅ **Performance** — Optimized re-renders, debounced search

---

## 📋 Modules Using This Pattern

- ✅ `operacional/catalogo/pages/Catalogo.tsx` — Products catalog
- ✅ `financeiro/contas/pages/Financeiro.tsx` — Financial management
- (Add more as they adopt the pattern)

---

## 🔄 Adding to a New Module

1. **Import patterns:**
   ```tsx
   import { ModulePageLayout, useModulePageState, useModuleFilters } from '@/core/ui/patterns';
   ```

2. **Use the hooks:**
   ```tsx
   const pageState = useModulePageState('defaultSection');
   const filters = useModuleFilters(25);
   ```

3. **Wrap with ModulePageLayout:**
   ```tsx
   <ModulePageLayout
     title="Your Module"
     sections={[...]}
     activeSection={pageState.activeSection}
     onSectionChange={pageState.setActiveSection}
     toolbar={<YourToolbar />}
   >
     {children}
   </ModulePageLayout>
   ```

4. **Done!** You now have consistent design across all modules.

---

**Status:** ✅ Ready to use
**Last Updated:** March 10, 2026
