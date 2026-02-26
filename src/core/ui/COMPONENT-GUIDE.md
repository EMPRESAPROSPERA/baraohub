# Barão Hub: Consolidated Components Usage Guide

**Version:** 1.0
**Last Updated:** Feb 25, 2026
**Maintained By:** @dev (Dex)

---

## 📚 Table of Contents

1. [Quick Start](#quick-start)
2. [Loading & State Components](#loading--state-components)
3. [Form Components](#form-components)
4. [Data Display Components](#data-display-components)
5. [Feedback Components](#feedback-components)
6. [Icon System](#icon-system)
7. [Migration Guide](#migration-guide)
8. [Common Patterns](#common-patterns)
9. [Performance Tips](#performance-tips)

---

## 🚀 Quick Start

### Single Import, Many Uses

```tsx
// ✅ New way: Import from @/core/ui/components
import {
  Skeleton,
  EmptyState,
  LoadingSpinner,
  AlertBanner,
  FormInput,
  DataTable,
  FilterPanel
} from '@/core/ui/components';

// ✅ Icons: Single source of truth
import { Menu, CheckCircle2, MaterialIcon } from '@/core/ui/components/icons';
```

---

## 📊 Loading & State Components

### 1. Skeleton (Loading Placeholder)

**When to use:** While data is loading (tables, lists, cards)

```tsx
import { Skeleton } from '@/core/ui/components/loading/Skeleton';

// Basic usage
<Skeleton className="w-full h-4 mb-2" />

// Variants
<Skeleton variant="text" className="w-3/4 h-4 mb-3" />
<Skeleton variant="circle" className="h-12 w-12" />
<Skeleton variant="rect" className="h-20 w-full" />

// Responsive in grid
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  {Array(6).fill(0).map((_, i) => (
    <Skeleton key={i} className="h-40 w-full" />
  ))}
</div>

// Loading state component
function DataListSkeleton() {
  return (
    <div className="space-y-2">
      {Array(5).fill(0).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}
```

**Migration from old:**
```tsx
// ❌ OLD: Custom CSS + divs
<div className="animate-pulse bg-gray-200 h-4 rounded mb-2" />

// ✅ NEW: Unified component
<Skeleton className="h-4 mb-2" />
```

---

### 2. LoadingSpinner (Full-Screen or Inline)

**When to use:** Async operations, page transitions, loading overlay

```tsx
import { LoadingSpinner } from '@/core/ui/components/loading/LoadingSpinner';

// Inline spinner
<LoadingSpinner size="sm" />
<LoadingSpinner size="md" />
<LoadingSpinner size="lg" />

// With message
<LoadingSpinner size="md" message="Carregando dados..." />

// Full-screen overlay
<LoadingSpinner fullScreen size="lg" message="Processando..." />

// In async function
async function handleSave() {
  setIsLoading(true);
  try {
    await saveData();
  } finally {
    setIsLoading(false);
  }
}

// Render
{isLoading && <LoadingSpinner fullScreen message="Salvando..." />}
```

**Migration:**
```tsx
// ❌ OLD: Custom spinner JSX
<div className="flex items-center justify-center">
  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
</div>

// ✅ NEW: Unified component
<LoadingSpinner size="md" />
```

---

### 3. EmptyState (No Data Message)

**When to use:** Empty search results, no items in list, first-time user

```tsx
import { EmptyState } from '@/core/ui/components/states/EmptyState';

// Basic
<EmptyState
  icon="📭"
  title="Nenhum resultado"
  description="Tente ajustar seus filtros"
/>

// With action
<EmptyState
  icon="🎯"
  title="Comece agora"
  description="Crie seu primeiro cliente"
  action={{
    label: "Criar cliente",
    onClick: () => openCreateModal()
  }}
/>

// Compact mode (for modals/sidebars)
<EmptyState
  icon="❌"
  title="Sem dados"
  compact
  action={{
    label: "Adicionar",
    onClick: () => {}
  }}
/>

// With secondary action
<EmptyState
  icon="🔍"
  title="Nenhum resultado encontrado"
  description="Verifique a soletração ou tente novos termos"
  action={{
    label: "Pesquisar novamente",
    onClick: () => {}
  }}
  secondaryAction={{
    label: "Limpar filtros",
    onClick: () => clearFilters()
  }}
/>

// Responsive sizes
<EmptyState
  icon="📊"
  iconSize="lg"
  title="Relatório vazio"
  className="py-20"
/>
```

**Migration:**
```tsx
// ❌ OLD: Custom empty state markup
<div className="text-center py-16">
  <div className="text-6xl mb-4">📭</div>
  <h3 className="font-semibold text-lg">Nenhum resultado</h3>
  <p className="text-muted-foreground">Tente ajustar</p>
  <button className="mt-4">Ação</button>
</div>

// ✅ NEW: Unified component
<EmptyState
  icon="📭"
  title="Nenhum resultado"
  description="Tente ajustar"
  action={{ label: "Ação", onClick: () => {} }}
/>
```

---

## 📝 Form Components

### 4. FormInput (Label + Input + Validation)

**When to use:** Every form field (text, email, password, number, etc.)

```tsx
import { FormInput } from '@/core/ui/components/forms/FormInput';

// Text input
<FormInput
  label="Nome completo"
  name="fullName"
  type="text"
  placeholder="João Silva"
  required
/>

// Email
<FormInput
  label="Email"
  name="email"
  type="email"
  placeholder="joao@example.com"
  error="Email inválido"
/>

// Password
<FormInput
  label="Senha"
  name="password"
  type="password"
  helperText="Mínimo 8 caracteres"
/>

// Number
<FormInput
  label="Quantidade"
  name="quantity"
  type="number"
  min={1}
  max={999}
/>

// Textarea
<FormInput
  label="Observações"
  name="notes"
  type="textarea"
  rows={4}
  placeholder="Adicione detalhes importantes"
/>

// Select dropdown
<FormInput
  label="Status"
  name="status"
  type="select"
  options={[
    { value: 'draft', label: 'Rascunho' },
    { value: 'published', label: 'Publicado' },
    { value: 'archived', label: 'Arquivado' }
  ]}
/>

// Date input
<FormInput
  label="Data de início"
  name="startDate"
  type="date"
  required
/>

// Form integration with validation
function CreateClientForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    status: 'draft'
  });
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    // Validate and submit
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormInput
        label="Nome da empresa"
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        error={errors.name}
        required
      />
      <FormInput
        label="Email"
        type="email"
        value={formData.email}
        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        error={errors.email}
      />
      <FormInput
        label="Status"
        type="select"
        value={formData.status}
        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
        options={[
          { value: 'draft', label: 'Rascunho' },
          { value: 'active', label: 'Ativo' }
        ]}
      />
      <button type="submit" className="btn-primary">
        Salvar
      </button>
    </form>
  );
}
```

**Migration:**
```tsx
// ❌ OLD: Repetitive Label + Input pattern
<div className="mb-4">
  <label className="block text-sm font-medium mb-1">Nome</label>
  <input
    type="text"
    className="w-full px-3 py-2 border rounded-lg"
    placeholder="João"
  />
</div>

// ✅ NEW: Single component
<FormInput
  label="Nome"
  type="text"
  placeholder="João"
/>
```

---

## 📊 Data Display Components

### 5. DataTable (Sortable, Paginated Tables)

**When to use:** Lists of data with sorting, filtering, pagination

```tsx
import { DataTable } from '@/core/ui/components/tables/DataTable';

// Basic table
<DataTable
  columns={[
    { key: 'name', label: 'Nome', sortable: true },
    { key: 'email', label: 'Email' },
    { key: 'status', label: 'Status' }
  ]}
  data={clients}
  sortable={true}
  paginated={true}
  pageSize={10}
/>

// With custom rendering
<DataTable
  columns={[
    {
      key: 'name',
      label: 'Cliente',
      render: (value, row) => (
        <div className="font-semibold">{value}</div>
      )
    },
    {
      key: 'status',
      label: 'Status',
      render: (value) => (
        <Badge variant={value === 'active' ? 'success' : 'default'}>
          {value}
        </Badge>
      )
    },
    {
      key: 'actions',
      label: '',
      render: (_, row) => (
        <div className="flex gap-2">
          <button onClick={() => editClient(row.id)}>Editar</button>
          <button onClick={() => deleteClient(row.id)}>Deletar</button>
        </div>
      )
    }
  ]}
  data={clients}
  loading={isLoading}
  onSort={(column, direction) => fetchClients(column, direction)}
/>

// Responsive columns (hide on mobile)
<DataTable
  columns={[
    { key: 'name', label: 'Nome' }, // Always visible
    { key: 'email', label: 'Email', responsive: 'md' }, // Hidden on mobile
    { key: 'phone', label: 'Telefone', responsive: 'lg' } // Hidden on tablet
  ]}
  data={data}
/>
```

**Migration:**
```tsx
// ❌ OLD: Custom table with repeated markup
<table className="w-full">
  <thead>
    <tr className="border-b">
      <th className="text-left py-2">Nome</th>
      <th className="text-left py-2">Email</th>
    </tr>
  </thead>
  <tbody>
    {clients.map(client => (
      <tr key={client.id} className="border-b">
        <td className="py-2">{client.name}</td>
        <td className="py-2">{client.email}</td>
      </tr>
    ))}
  </tbody>
</table>

// ✅ NEW: DataTable component
<DataTable
  columns={[
    { key: 'name', label: 'Nome' },
    { key: 'email', label: 'Email' }
  ]}
  data={clients}
/>
```

---

### 6. FilterPanel (Reusable Filters)

**When to use:** Lists with multiple filter options

```tsx
import { FilterPanel } from '@/core/ui/components/filters/FilterPanel';

// Basic filters
<FilterPanel
  filters={[
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'active', label: 'Ativo' },
        { value: 'inactive', label: 'Inativo' }
      ]
    },
    {
      key: 'createdFrom',
      label: 'Data de início',
      type: 'date'
    },
    {
      key: 'createdTo',
      label: 'Data de fim',
      type: 'date'
    }
  ]}
  onApply={(filters) => applyFilters(filters)}
  onClear={() => clearFilters()}
/>

// Advanced: Multiple filter types
<FilterPanel
  filters={[
    {
      key: 'search',
      label: 'Buscar',
      type: 'text',
      placeholder: 'Nome, email...'
    },
    {
      key: 'status',
      label: 'Status',
      type: 'multiselect', // Multiple selection
      options: statuses
    },
    {
      key: 'dateRange',
      label: 'Período',
      type: 'daterange'
    },
    {
      key: 'hasNotes',
      label: 'Com observações',
      type: 'checkbox'
    }
  ]}
  inline={false} // Panel mode
  onApply={(filters) => {
    fetchClients({ ...filters, limit: 10, offset: 0 });
  }}
/>

// Integration with DataTable
function ClientsList() {
  const [filters, setFilters] = useState({});
  const [clients, setClients] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchClients = async (appliedFilters) => {
    setIsLoading(true);
    try {
      const response = await api.getClients(appliedFilters);
      setClients(response.data);
      setFilters(appliedFilters);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <FilterPanel
        filters={filterConfig}
        onApply={fetchClients}
      />
      <DataTable
        columns={columns}
        data={clients}
        loading={isLoading}
      />
    </div>
  );
}
```

---

## 💬 Feedback Components

### 7. AlertBanner (Status Messages)

**When to use:** Success/warning/error notifications, inline alerts

```tsx
import { AlertBanner } from '@/core/ui/components/feedback/AlertBanner';

// Success
<AlertBanner
  variant="success"
  title="Sucesso!"
  message="Dados salvos com sucesso"
  closeable
/>

// Warning
<AlertBanner
  variant="warning"
  title="Atenção"
  message="Você está prestes a deletar este item"
  action={{
    label: "Deletar mesmo assim",
    onClick: () => deleteItem()
  }}
/>

// Error
<AlertBanner
  variant="error"
  title="Erro ao salvar"
  message="Tente novamente em alguns momentos"
  closeable
/>

// Info
<AlertBanner
  variant="info"
  message="Dica: Use os filtros para refinar sua busca"
  closeable
/>

// With multiple actions
<AlertBanner
  variant="warning"
  title="Confirmar ação"
  message="Tem certeza que deseja continuar?"
  action={{
    label: "Confirmar",
    onClick: () => confirm()
  }}
/>

// Form validation
function MyForm() {
  const [errors, setErrors] = useState([]);

  return (
    <div>
      {errors.length > 0 && (
        <AlertBanner
          variant="error"
          title="Erros de validação"
          message={errors.join(', ')}
        />
      )}
      {/* Form fields */}
    </div>
  );
}
```

**Migration:**
```tsx
// ❌ OLD: Custom alert markup
<div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded">
  <div className="font-semibold">Sucesso!</div>
  <div>Dados salvos</div>
</div>

// ✅ NEW: AlertBanner component
<AlertBanner
  variant="success"
  title="Sucesso!"
  message="Dados salvos"
/>
```

---

## 🎨 Icon System

### 8. Unified Icon Registry

**When to use:** All icons in the application

```tsx
// Direct lucide-react import (recommended for most icons)
import { Menu, CheckCircle2, Plus, Trash2 } from '@/core/ui/components/icons';

// Function component
<Menu className="h-6 w-6" />
<CheckCircle2 className="h-5 w-5 text-green-500" />

// With conditional rendering
{isDone ? <CheckCircle2 /> : <Circle />}

// Domain-specific material icons
import { MaterialIcon } from '@/core/ui/components/icons';

// Material icons
<MaterialIcon type="wood" className="h-6 w-6" />
<MaterialIcon type="board" />
<MaterialIcon type="metal" className="text-blue-500" />

// Icon registry for organization
import { IconRegistry } from '@/core/ui/components/icons';

// Access by category
const navigationIcons = IconRegistry.navigation; // { menu, close, home, ... }
const actionIcons = IconRegistry.actions; // { add, edit, delete, ... }

// Usage
const MoreIcon = IconRegistry.actions.moreVertical;
<MoreIcon className="h-4 w-4" />
```

**Migration:**
```tsx
// ❌ OLD: Custom SVG icons
const CheckIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className}>
    <path d="..." />
  </svg>
);

// ✅ NEW: Lucide-react
import { Check } from '@/core/ui/components/icons';
<Check className="h-6 w-6" />
```

---

## 🔄 Migration Guide

### Replacing Old Patterns

#### Pattern 1: Modal Wrappers

```tsx
// ❌ OLD: Each module had its own implementation
// src/modules/crm/components/ClientDetailsModal.tsx (180 lines)
// src/modules/sales/components/ClientDetailsModal.tsx (185 lines) [duplicate!]
// src/modules/inventory/components/ClientDetailsModal.tsx (180 lines) [duplicate!]

// ✅ NEW: One master, thin wrappers
import UnifiedClientDetailsModal from '@/core/modules/modals/UnifiedClientDetailsModal';

// Each module uses:
export const ClientDetailsModal = UnifiedClientDetailsModal;
```

#### Pattern 2: Form Layouts

```tsx
// ❌ OLD: Repetitive Label + Input in every form
<div className="mb-4">
  <label className="block text-sm font-medium mb-2">Email</label>
  <input type="email" className="w-full px-3 py-2 border rounded" />
</div>
<div className="mb-4">
  <label className="block text-sm font-medium mb-2">Telefone</label>
  <input type="tel" className="w-full px-3 py-2 border rounded" />
</div>

// ✅ NEW: FormInput component
<FormInput label="Email" type="email" />
<FormInput label="Telefone" type="tel" />
```

#### Pattern 3: Loading States

```tsx
// ❌ OLD: Custom loading markup in every component
<div className="flex justify-center items-center py-8">
  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
</div>

// ✅ NEW: LoadingSpinner component
<LoadingSpinner size="md" />
```

#### Pattern 4: Empty States

```tsx
// ❌ OLD: Custom empty state in each list
<div className="text-center py-12">
  <div className="text-4xl mb-4">📭</div>
  <h3 className="font-semibold">Nenhum resultado</h3>
  <p className="text-muted-foreground">Tente pesquisar</p>
</div>

// ✅ NEW: EmptyState component
<EmptyState
  icon="📭"
  title="Nenhum resultado"
  description="Tente pesquisar"
/>
```

---

## 🎯 Common Patterns

### Loading Data Pattern

```tsx
function DataList() {
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const response = await api.getData();
      setData(response);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <Skeleton className="h-12 w-full" />;
  if (error) return <AlertBanner variant="error" message={error} />;
  if (data.length === 0) return <EmptyState icon="📭" title="Sem dados" />;

  return <DataTable columns={columns} data={data} />;
}
```

### Form with Validation Pattern

```tsx
function CreateClientForm({ onSuccess }) {
  const [formData, setFormData] = useState(initialState);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await api.createClient(formData);
      onSuccess?.();
    } catch (err) {
      setErrors(err.validationErrors || {});
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {Object.keys(errors).length > 0 && (
        <AlertBanner
          variant="error"
          message="Verifique os erros abaixo"
        />
      )}

      <FormInput
        label="Nome"
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        error={errors.name}
        required
      />

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Salvando...' : 'Salvar'}
      </button>
    </form>
  );
}
```

---

## ⚡ Performance Tips

### 1. Use Skeleton for Faster Perceived Load

```tsx
// Show skeleton while loading
{isLoading ? (
  <Skeleton className="h-40 w-full" />
) : (
  <DataCard data={data} />
)}
```

### 2. Lazy-Load DataTable for Large Lists

```tsx
// Pagination instead of infinite scroll
<DataTable
  data={clients}
  pageSize={10}
  paginated={true}
  onPageChange={(page) => fetchPage(page)}
/>
```

### 3. Memoize Filter Callbacks

```tsx
const handleFilterApply = useCallback((filters) => {
  fetchClients(filters);
}, []);

<FilterPanel filters={config} onApply={handleFilterApply} />
```

### 4. Use Responsive Images

```tsx
// With DataTable rendering
<DataTable
  columns={[
    {
      key: 'avatar',
      label: '',
      render: (_, row) => (
        <img
          src={row.avatarUrl}
          alt={row.name}
          className="h-8 w-8 rounded-full"
          loading="lazy"
        />
      )
    }
  ]}
/>
```

---

## ✅ Checklist: Using Consolidated Components

Before creating new components:

- [ ] Check if `Skeleton`, `LoadingSpinner`, or `EmptyState` can be used
- [ ] Use `FormInput` instead of custom Label + Input
- [ ] Use `DataTable` instead of custom table markup
- [ ] Use `FilterPanel` for any filtering UI
- [ ] Use `AlertBanner` for all notifications
- [ ] Import icons from `@/core/ui/components/icons`
- [ ] Use `MaterialIcon` for domain-specific icons
- [ ] Check [`IconRegistry`](./icons/IconRegistry.tsx) for available icons

---

## 📞 Need Help?

- **Component API questions?** Check the component's JSDoc in source
- **Missing feature?** File an issue in the design system backlog
- **Migration questions?** Refer to the "Migration Guide" section above
- **New pattern?** Discuss with @dev (Dex) or @ux-design-expert (Uma)

---

**Last Updated:** Feb 25, 2026
**Maintained By:** @dev (Dex), @ux-design-expert (Uma)
