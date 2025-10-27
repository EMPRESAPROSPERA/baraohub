# Módulo Kanban Reutilizável

Um módulo completo e reutilizável para implementar boards Kanban em React, com suporte a drag & drop, seleção múltipla, edição de colunas e sistema de plugins.

## 🎯 Compact Preset - NOVO

O Kanban agora oferece um **preset compacto otimizado** para máximo aproveitamento de espaço:

```tsx
import { KanbanBoard, KANBAN_COMPACT_CONFIG, COMPACT_KANBAN_CLASSES } from '@/core/kanban';

// Usar preset completo
<KanbanBoard
  columns={columns}
  items={items}
  config={KANBAN_COMPACT_CONFIG}
/>

// Ou usar classes individuais
import { COMPACT_STYLES } from '@/core/ui/design-tokens';
<div className={COMPACT_STYLES.kanban.header}>
  {/* Header otimizado */}
</div>
```

### Benefícios do Compact Preset

- ✅ Altura dinâmica 100% (sem scroll de página)
- ✅ Fontes menores (text-xs, text-[10px])
- ✅ Espaçamentos reduzidos (~160px economizados)
- ✅ Design moderno com gradientes azul-roxo-verde
- ✅ Mais colunas visíveis (2-3 colunas extras)
- ✅ Mais cards por coluna (3-5 cards extras)

### Consulte

- `/src/core/ui/design-tokens/STYLE_GUIDE.md` - Guia completo
- Exemplos abaixo

## 🚀 Características

- **Drag & Drop**: Arraste e solte itens entre colunas
- **Seleção Múltipla**: Selecione múltiplos itens para ações em lote
- **Edição de Colunas**: Reordene colunas e altere cores
- **Sistema de Plugins**: Extensível com plugins customizados
- **Temas**: Suporte a temas customizáveis
- **Presets**: Compact e Default para diferentes necessidades
- **TypeScript**: Totalmente tipado
- **Responsivo**: Funciona em desktop e mobile

## 📦 Instalação

```bash
# Instalar dependências
npm install @hello-pangea/dnd lucide-react

# Copiar o módulo para seu projeto
cp -r src/modules/kanban ./src/modules/
```

## 🎯 Uso Básico

```tsx
import React from 'react';
import { KanbanBoard, createKanbanConfig } from '@/core/kanban';

const MyKanban = () => {
  const columns = [
    {
      id: 'todo',
      name: 'To Do',
      color: '#3B82F6',
      position: 0
    },
    {
      id: 'doing',
      name: 'Doing',
      color: '#F59E0B',
      position: 1
    },
    {
      id: 'done',
      name: 'Done',
      color: '#10B981',
      position: 2
    }
  ];

  const items = [
    {
      id: '1',
      title: 'Tarefa 1',
      description: 'Descrição da tarefa',
      stage: 'todo',
      value: 1000,
      priority: 'high',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z'
    }
  ];

  const config = createKanbanConfig({
    height: '600px',
    allowColumnReorder: true,
    allowItemDrag: true,
    allowSelection: true,
    onItemClick: (item) => console.log('Item clicado:', item),
    onItemCreate: (columnId, columnName) => console.log('Criar item em:', columnName)
  });

  return (
    <KanbanBoard
      columns={columns}
      items={items}
      config={config}
    />
  );
};
```

## ⚙️ Configuração

### KanbanConfig

```tsx
interface KanbanConfig {
  // Dimensões
  height?: string;
  maxHeight?: string;
  width?: string;
  maxWidth?: string;
  
  // Comportamento
  allowColumnReorder?: boolean;
  allowItemDrag?: boolean;
  allowSelection?: boolean;
  allowColumnEdit?: boolean;
  
  // Aparência
  theme?: KanbanTheme;
  showHeader?: boolean;
  showColumnCount?: boolean;
  showItemCount?: boolean;
  
  // Callbacks
  onItemClick?: (item: KanbanItem) => void;
  onItemEdit?: (item: KanbanItem) => void;
  onItemDelete?: (itemId: string) => void;
  onItemCreate?: (columnId: string, columnName: string) => void;
  onColumnReorder?: (columns: KanbanColumn[]) => void;
  onColumnEdit?: (columnId: string, updates: Partial<KanbanColumn>) => void;
  
  // Plugins
  plugins?: KanbanPlugin[];
}
```

### KanbanTheme

```tsx
interface KanbanTheme {
  // Cores
  primaryColor?: string;
  secondaryColor?: string;
  backgroundColor?: string;
  cardBackground?: string;
  borderColor?: string;
  
  // Tipografia
  fontFamily?: string;
  fontSize?: string;
  
  // Espaçamentos
  padding?: string;
  margin?: string;
  gap?: string;
  
  // Bordas
  borderRadius?: string;
  borderWidth?: string;
  
  // Sombras
  shadow?: string;
  hoverShadow?: string;
}
```

## 🎨 Temas

### Tema Padrão

```tsx
import { defaultKanbanTheme } from '@/core/kanban';

const config = createKanbanConfig({
  theme: defaultKanbanTheme
});
```

### Tema Escuro

```tsx
import { darkKanbanTheme } from '@/core/kanban';

const config = createKanbanConfig({
  theme: darkKanbanTheme
});
```

### Tema Customizado

```tsx
const customTheme = {
  primaryColor: '#FF6B6B',
  backgroundColor: '#F8F9FA',
  cardBackground: '#FFFFFF',
  borderColor: '#E9ECEF',
  borderRadius: '12px',
  shadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
};

const config = createKanbanConfig({
  theme: customTheme
});
```

## 🔌 Plugins

### Plugin de Seleção

```tsx
import { SelectionPlugin } from '@/core/kanban';

const config = createKanbanConfig({
  plugins: [
    SelectionPlugin
  ]
});
```

### Plugin de Edição de Colunas

```tsx
import { ColumnEditPlugin } from '@/core/kanban';

const config = createKanbanConfig({
  plugins: [
    ColumnEditPlugin
  ]
});
```

### Plugin de Seletor de Cores

```tsx
import { ColorPickerPlugin } from '@/core/kanban';

const config = createKanbanConfig({
  plugins: [
    ColorPickerPlugin
  ]
});
```

## 🎯 Hooks

### useKanban

```tsx
import { useKanban } from '@/core/kanban';

const MyComponent = () => {
  const {
    columns,
    items,
    selectedItems,
    isColumnEditMode,
    isSelectionMode,
    actions,
    toggleItemSelection,
    isItemSelected,
    getColumnSelectionCount,
    toggleSelectionMode,
    toggleColumnEditMode
  } = useKanban({
    initialColumns: columns,
    initialItems: items,
    config: config
  });

  return (
    // Seu componente
  );
};
```

### useKanbanData

```tsx
import { useKanbanData } from '@/core/kanban';

const MyComponent = () => {
  const {
    items,
    columns,
    loading,
    error,
    refetch,
    createItem,
    updateItem,
    deleteItem,
    moveItem
  } = useKanbanData({
    fetchItems: () => api.getItems(),
    fetchColumns: () => api.getColumns(),
    createItem: (item) => api.createItem(item),
    updateItem: (id, updates) => api.updateItem(id, updates),
    deleteItem: (id) => api.deleteItem(id),
    moveItem: (id, from, to, index) => api.moveItem(id, from, to, index)
  });

  return (
    // Seu componente
  );
};
```

## 🎨 Renderização Customizada

### Renderizar Item Customizado

```tsx
const renderCustomItem = (item: KanbanItem) => (
  <div className="custom-item">
    <h3>{item.title}</h3>
    <p>{item.description}</p>
    <span className="priority">{item.priority}</span>
  </div>
);

<KanbanBoard
  columns={columns}
  items={items}
  config={config}
  renderItem={renderCustomItem}
/>
```

### Renderizar Coluna Customizada

```tsx
const renderCustomColumn = (column: KanbanColumn) => (
  <div className="custom-column">
    <h2>{column.name}</h2>
    <div className="items">
      {column.items?.map(item => (
        <div key={item.id}>{item.title}</div>
      ))}
    </div>
  </div>
);

<KanbanBoard
  columns={columns}
  items={items}
  config={config}
  renderColumn={renderCustomColumn}
/>
```

## 📱 Responsividade

O módulo é totalmente responsivo e se adapta a diferentes tamanhos de tela:

- **Desktop**: Layout horizontal com scroll
- **Tablet**: Layout adaptado com colunas menores
- **Mobile**: Layout vertical com scroll

## 🎯 Exemplos de Uso

### Kanban de Tarefas

```tsx
const TaskKanban = () => {
  const columns = [
    { id: 'backlog', name: 'Backlog', color: '#6B7280' },
    { id: 'todo', name: 'To Do', color: '#3B82F6' },
    { id: 'doing', name: 'Doing', color: '#F59E0B' },
    { id: 'done', name: 'Done', color: '#10B981' }
  ];

  const config = createKanbanConfig({
    onItemCreate: (columnId) => {
      // Criar nova tarefa
      console.log('Criar tarefa em:', columnId);
    }
  });

  return (
    <KanbanBoard
      columns={columns}
      items={tasks}
      config={config}
    />
  );
};
```

### Kanban de Vendas

```tsx
const SalesKanban = () => {
  const columns = [
    { id: 'lead', name: 'Lead', color: '#3B82F6' },
    { id: 'prospect', name: 'Prospect', color: '#F59E0B' },
    { id: 'negotiation', name: 'Negociação', color: '#8B5CF6' },
    { id: 'closed', name: 'Fechado', color: '#10B981' }
  ];

  const config = createKanbanConfig({
    onItemClick: (item) => {
      // Abrir detalhes do cliente
      openClientDetails(item);
    },
    onItemCreate: (columnId, columnName) => {
      // Criar novo lead
      createNewLead(columnId);
    }
  });

  return (
    <KanbanBoard
      columns={columns}
      items={leads}
      config={config}
    />
  );
};
```

## 🔧 Desenvolvimento

### Estrutura do Módulo

```
src/modules/kanban/
├── index.ts                 # Exportações principais
├── types/
│   └── index.ts            # Tipos e interfaces
├── components/
│   ├── KanbanBoard.tsx     # Componente principal
│   ├── KanbanContainer.tsx # Container do board
│   ├── KanbanColumn.tsx    # Coluna individual
│   ├── KanbanCard.tsx      # Card de item
│   └── KanbanHeader.tsx    # Cabeçalho
├── hooks/
│   ├── useKanban.ts        # Hook principal
│   └── useKanbanData.ts    # Hook de dados
├── plugins/
│   ├── SelectionPlugin.ts  # Plugin de seleção
│   ├── ColumnEditPlugin.ts # Plugin de edição
│   └── ColorPickerPlugin.ts # Plugin de cores
├── themes/
│   └── default.ts          # Temas padrão
├── utils/
│   └── config.ts           # Utilitários de configuração
└── README.md               # Documentação
```

### Adicionando um Plugin Customizado

```tsx
// MeuPlugin.ts
import { KanbanPlugin } from '@/modules/kanban/types';

export const MeuPlugin: KanbanPlugin = {
  name: 'meu-plugin',
  version: '1.0.0',
  install: (kanban, options) => {
    // Implementar funcionalidades
    kanban.minhaFuncionalidade = () => {
      console.log('Minha funcionalidade!');
    };
  },
  uninstall: (kanban) => {
    delete kanban.minhaFuncionalidade;
  }
};

// Uso
const config = createKanbanConfig({
  plugins: [MeuPlugin]
});
```

## 📄 Licença

MIT License - veja o arquivo LICENSE para detalhes.

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📞 Suporte

Para suporte, abra uma issue no repositório ou entre em contato através do email: <suporte@exemplo.com>
