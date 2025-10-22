# 📋 Usando Kanban no Seu Módulo

O **Kanban** (`@/core/kanban`) fornece um board kanban completo, drag-and-drop, customizável e pronto para usar.

---

## 🎯 Uso Básico

### Exemplo Simples

```typescript
import { KanbanBoard } from '@/core/kanban';
import { useState } from 'react';

export function MeuKanban() {
  const [columns] = useState([
    { id: 'todo', title: 'A Fazer', color: '#ef4444' },
    { id: 'doing', title: 'Fazendo', color: '#f59e0b' },
    { id: 'done', title: 'Concluído', color: '#22c55e' }
  ]);

  const [items] = useState([
    { id: '1', title: 'Tarefa 1', columnId: 'todo' },
    { id: '2', title: 'Tarefa 2', columnId: 'doing' },
    { id: '3', title: 'Tarefa 3', columnId: 'done' }
  ]);

  const handleMove = (itemId: string, newColumnId: string) => {
    console.log(`Item ${itemId} movido para ${newColumnId}`);
    // Atualizar state ou database
  };

  return (
    <KanbanBoard
      columns={columns}
      items={items}
      onItemMove={handleMove}
    />
  );
}
```

---

## 🎨 Customização

### Com Hook useKanban

```typescript
import { KanbanBoard, useKanban } from '@/core/kanban';

export function MeuKanbanAvancado() {
  const {
    columns,
    items,
    moveItem,
    addItem,
    removeItem,
    updateItem
  } = useKanban({
    initialColumns: [...],
    initialItems: [...],
    onMove: async (itemId, columnId) => {
      // Salvar no banco
      await updateItemInDatabase(itemId, { status: columnId });
    }
  });

  return (
    <KanbanBoard
      columns={columns}
      items={items}
      onItemMove={moveItem}
      onItemClick={(item) => console.log('Item clicado:', item)}
      onItemDelete={removeItem}
    />
  );
}
```

### Com Dados do Supabase

```typescript
import { KanbanBoard } from '@/core/kanban';
import { useQuery, useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export function KanbanSupabase() {
  const { data: items = [] } = useQuery({
    queryKey: ['kanban-items'],
    queryFn: async () => {
      const { data } = await supabase
        .from('tasks')
        .select('*');
      return data;
    }
  });

  const moveMutation = useMutation({
    mutationFn: async ({ itemId, columnId }: { itemId: string; columnId: string }) => {
      await supabase
        .from('tasks')
        .update({ status: columnId })
        .eq('id', itemId);
    }
  });

  return (
    <KanbanBoard
      columns={[...]}
      items={items}
      onItemMove={(itemId, columnId) => {
        moveMutation.mutate({ itemId, columnId });
      }}
    />
  );
}
```

---

## 🎨 Props do KanbanBoard

```typescript
interface KanbanBoardProps {
  // OBRIGATÓRIOS
  columns: KanbanColumn[];      // Colunas do board
  items: KanbanItem[];          // Items/cards
  onItemMove: (itemId: string, newColumnId: string) => void;

  // OPCIONAIS
  onItemClick?: (item: KanbanItem) => void;
  onItemDelete?: (itemId: string) => void;
  onItemEdit?: (item: KanbanItem) => void;
  onColumnAdd?: () => void;
  onColumnEdit?: (column: KanbanColumn) => void;
  onColumnDelete?: (columnId: string) => void;
  
  // Customização
  className?: string;
  columnClassName?: string;
  itemClassName?: string;
  
  // Features
  allowAddColumn?: boolean;
  allowEditColumn?: boolean;
  allowDeleteItem?: boolean;
  showItemCount?: boolean;
}
```

---

## 💡 Integrando com Seu Módulo

### Exemplo: CRM com Kanban

```typescript
import { StandardPage } from '@/core/page-system';
import { KanbanBoard } from '@/core/kanban';
import { useDeals } from '../hooks/useDeals';

export function CRMKanban() {
  const { deals, updateDealStatus } = useDeals();

  const columns = [
    { id: 'lead', title: 'Lead', color: '#gray' },
    { id: 'qualified', title: 'Qualificado', color: '#blue' },
    { id: 'proposal', title: 'Proposta', color: '#yellow' },
    { id: 'won', title: 'Ganho', color: '#green' }
  ];

  const items = deals.map(deal => ({
    id: deal.id,
    title: deal.customer_name,
    subtitle: `R$ ${deal.value}`,
    columnId: deal.status,
    metadata: { deal }  // Dados extras
  }));

  return (
    <StandardPage
      variant="dashboard"
      header={{ 
        title: "Pipeline de Vendas",
        icon: Kanban
      }}
    >
      <KanbanBoard
        columns={columns}
        items={items}
        onItemMove={(itemId, newStatus) => {
          updateDealStatus(itemId, newStatus);
        }}
        onItemClick={(item) => {
          // Abrir modal com detalhes
          openDealModal(item.metadata.deal);
        }}
      />
    </StandardPage>
  );
}
```

---

## 🎨 Customização Avançada

### Cores Personalizadas

```typescript
const columns = [
  { 
    id: 'todo', 
    title: 'A Fazer',
    color: '#3b82f6',        // Azul
    bgColor: '#eff6ff',      // Fundo azul claro
    textColor: '#1e40af'     // Texto azul escuro
  }
];
```

### Cards Customizados

```typescript
const items = [
  {
    id: '1',
    title: 'Tarefa Importante',
    subtitle: 'Prazo: Hoje',
    badges: ['Urgente', 'Cliente VIP'],
    avatar: 'https://...',
    color: '#ef4444'  // Card vermelho
  }
];
```

---

## 🔑 Dicas Importantes

### 1. Performance

```typescript
// Use React Query para cache
const { data: items } = useQuery({
  queryKey: ['kanban-items'],
  queryFn: fetchItems,
  refetchInterval: 30000  // Atualiza a cada 30s
});
```

### 2. Realtime Updates

```typescript
// Supabase Realtime
useEffect(() => {
  const channel = supabase
    .channel('kanban-changes')
    .on('postgres_changes', 
      { event: '*', schema: 'public', table: 'tasks' },
      () => {
        queryClient.invalidateQueries(['kanban-items']);
      }
    )
    .subscribe();

  return () => { supabase.removeChannel(channel); };
}, []);
```

### 3. Persistência

```typescript
const handleMove = async (itemId: string, columnId: string) => {
  // Otimistic update (UI atualiza antes)
  setItems(prev => prev.map(item =>
    item.id === itemId ? { ...item, columnId } : item
  ));

  try {
    // Salvar no banco
    await supabase
      .from('tasks')
      .update({ status: columnId })
      .eq('id', itemId);
  } catch (error) {
    // Reverter se falhar
    toast.error('Erro ao mover item');
    refetch();
  }
};
```

---

## 📚 Ver Também

- **Documentação completa:** `src/core/kanban/README.md`
- **Exemplos:** `src/core/kanban/examples/`
- **Temas:** `src/core/kanban/themes/`

---

**Sistema Kanban:** v2.1.0  
**Atualizado:** 2025-01-09


