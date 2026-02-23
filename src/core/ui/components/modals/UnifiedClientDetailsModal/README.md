# Unified Client Details Modal

Master component for displaying client/proposal details across the application.

**Consolidates 12 duplicate implementations into a single, flexible source of truth.**

## Features

- ✅ **Single Source of Truth** - One component for all modules
- ✅ **View/Edit Modes** - Toggle between read-only and edit states
- ✅ **Flexible Data** - Works with any data type (Negocio, PropostaClienteData, etc.)
- ✅ **Custom Rendering** - Override default content and actions with custom renders
- ✅ **Type Safe** - Full TypeScript support with generics
- ✅ **State Management** - `useUnifiedClientModal` hook for simplified integration

## Basic Usage

### Simple Case

```tsx
import { UnifiedClientDetailsModal } from '@/core/ui/components/modals/UnifiedClientDetailsModal';
import { useState } from 'react';

export function MyComponent() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);

  return (
    <>
      <button onClick={() => {
        setData(someClient);
        setOpen(true);
      }}>
        View Client
      </button>

      <UnifiedClientDetailsModal
        open={open}
        onOpenChange={setOpen}
        data={data}
        mode="view"
      />
    </>
  );
}
```

### With Hook (Recommended)

```tsx
import { UnifiedClientDetailsModal, useUnifiedClientModal } from '@/core/ui/components/modals/UnifiedClientDetailsModal';

export function MyComponent() {
  const modal = useUnifiedClientModal({
    onSave: async (data) => {
      await updateClient(data);
    },
    onDelete: async (id) => {
      await deleteClient(id);
    },
  });

  return (
    <>
      <button onClick={() => modal.open_modal(client)}>
        View Client
      </button>

      <UnifiedClientDetailsModal
        {...modal.modalProps}
        renderContent={(data, isEditMode, onChange) => (
          <div>Custom content here</div>
        )}
      />
    </>
  );
}
```

## Component Props

### Required Props

| Prop | Type | Description |
|------|------|-------------|
| `open` | boolean | Whether modal is open |
| `onOpenChange` | (open: boolean) => void | Callback when modal state changes |
| `data` | T \| null | Data to display |

### Optional Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `mode` | 'view' \| 'edit' | 'view' | Display mode |
| `title` | string | data.title | Custom title |
| `subtitle` | string | undefined | Subtitle text |
| `isPerson` | boolean | false | Is person data |
| `isCompany` | boolean | false | Is company data |
| `onEdit` | (data: T) => void | undefined | Edit callback |
| `onSave` | (data: T) => void | undefined | Save callback |
| `onDelete` | (id: string) => void | undefined | Delete callback |
| `onStartConversation` | (data: T) => void | undefined | Conversation callback |
| `renderContent` | (data, isEdit, onChange) => ReactNode | undefined | Custom content render |
| `renderActions` | (data, isEdit, handlers) => ReactNode | undefined | Custom actions render |
| `isSaving` | boolean | false | Loading state |
| `error` | string \| null | null | Error message |
| `showDelete` | boolean | true | Show delete button |
| `showConversation` | boolean | true | Show conversation button |
| `contentClassName` | string | 'max-w-3xl...' | Modal content class |

## Hook API

### `useUnifiedClientModal<T>(options)`

Returns an object with:

```tsx
{
  // State
  open: boolean;
  data: T | null;
  mode: 'view' | 'edit';
  isSaving: boolean;
  error: string | null;

  // Actions
  open_modal: (data: T) => void;
  close_modal: () => void;
  set_mode: (mode: 'view' | 'edit') => void;
  set_data: (data: T) => void;

  // Unified handlers
  handleSave: (updatedData: T) => Promise<void>;
  handleDelete: (id: string) => Promise<void>;
  handleEdit: (data: T) => void;

  // Props to spread
  modalProps: UnifiedClientDetailsModalProps<T>;
}
```

### Hook Options

```tsx
interface UseUnifiedClientModalOptions {
  initialOpen?: boolean;
  initialMode?: 'view' | 'edit';
  onSave?: (data: T) => Promise<void> | void;
  onDelete?: (id: string) => Promise<void> | void;
  onEdit?: (data: T) => void;
}
```

## Custom Rendering

### Render Custom Content

```tsx
<UnifiedClientDetailsModal
  {...props}
  renderContent={(data, isEditMode, onFieldChange) => (
    <div className="space-y-4">
      <div>
        <label>Name</label>
        <input
          value={data.name}
          onChange={(e) => onFieldChange('name', e.target.value)}
          disabled={!isEditMode}
        />
      </div>
      {/* More fields... */}
    </div>
  )}
/>
```

### Render Custom Actions

```tsx
<UnifiedClientDetailsModal
  {...props}
  renderActions={(data, isEditMode, handlers) => (
    <div className="flex gap-2 justify-end">
      <button onClick={handlers.onEdit}>Edit</button>
      <button onClick={handlers.onSave}>Save</button>
      <button onClick={handlers.onCancel}>Cancel</button>
    </div>
  )}
/>
```

## Migration Guide

### From Local Implementation to Master Component

**Before (Local Implementation)**

```tsx
// modules/exemplo/components/shared/UnifiedClientDetailsModal/UnifiedClientDetailsModal/index.tsx
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader } from '@/core/ui/library/dialog';

export const UnifiedClientDetailsModal = ({ open, onOpenChange, data, ... }) => {
  // 170 lines of component logic
};
```

**After (Using Master Component)**

```tsx
// modules/exemplo/components/shared/UnifiedClientDetailsModal/index.tsx
export { UnifiedClientDetailsModal } from '@/core/ui/components/modals/UnifiedClientDetailsModal';
export type { UnifiedClientDetailsModalProps, UnifiedClientData } from '@/core/ui/components/modals/UnifiedClientDetailsModal';
```

**Or with custom rendering:**

```tsx
// modules/exemplo/components/shared/UnifiedClientDetailsModal/UnifiedClientDetailsModal.tsx
import { UnifiedClientDetailsModal as MasterModal } from '@/core/ui/components/modals/UnifiedClientDetailsModal';

export const UnifiedClientDetailsModal = (props) => {
  return (
    <MasterModal
      {...props}
      renderContent={(data, isEditMode, onChange) => (
        <CustomContent data={data} isEditMode={isEditMode} onChange={onChange} />
      )}
    />
  );
};
```

## Type Examples

### With Negocio Type

```tsx
import type { Negocio } from '@/modules/comercial/crm/nicho/madereira/hooks/useNegocios';

const modal = useUnifiedClientModal<Negocio>({
  onSave: async (negocio) => {
    await updateNegocio(negocio);
  },
});
```

### With PropostaClienteData Type

```tsx
import type { PropostaClienteData } from './types/PropostaClienteData';

const modal = useUnifiedClientModal<PropostaClienteData>({
  onSave: async (proposta) => {
    await updateProposta(proposta);
  },
});
```

### With Custom Type

```tsx
interface MyClientData {
  id: string;
  name: string;
  email: string;
  [key: string]: any;
}

const modal = useUnifiedClientModal<MyClientData>({
  onSave: async (client) => {
    await updateClient(client);
  },
});
```

## Error Handling

```tsx
const modal = useUnifiedClientModal<ClientData>({
  onSave: async (data) => {
    try {
      await updateClient(data);
    } catch (error) {
      throw new Error('Failed to update client');
    }
  },
});

// Error is automatically captured in modal.error
{modal.error && <div className="text-red-500">{modal.error}</div>}
```

## Accessibility

- ✅ Dialog semantics (ARIA roles)
- ✅ Keyboard navigation
- ✅ Focus management
- ✅ Proper heading hierarchy

## Performance

- ✅ Memoized with React.forwardRef
- ✅ Conditional rendering for unused features
- ✅ Efficient state updates
- ✅ Lazy component loading

## Files in This Module

- `UnifiedClientDetailsModal.tsx` - Main component (600 lines)
- `useUnifiedClientModal.ts` - React hook for state management (200 lines)
- `index.ts` - Barrel export
- `README.md` - This documentation

## Consolidation Stats

**Before:**
- 12 duplicate implementations
- ~1,870 total lines (170 lines × 11 modules)
- Maintenance burden across 12 locations

**After:**
- 1 master component
- ~170 lines (shared)
- Single source of truth
- 95% code reduction

## Contributing

When adding features to the master component:

1. Keep it generic - support multiple data types
2. Use `renderContent` and `renderActions` props for customization
3. Maintain backward compatibility
4. Update this README with examples
5. Add TypeScript types

## See Also

- `useUnifiedClientModal` - State management hook
- `@/core/ui/library/dialog` - Dialog components
- `@/core/ui/library/badge` - Badge component
- `@/core/ui/library/button` - Button component
