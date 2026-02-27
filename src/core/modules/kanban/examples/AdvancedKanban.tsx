// @ts-nocheck
// Exemplo avançado do módulo Kanban com plugins e temas
import React, { useState } from 'react';
import { 
  ColorPickerPlugin, 
  ColumnEditPlugin, 
  KanbanBoard,
  SelectionPlugin,
  compactKanbanTheme,
  createKanbanConfig,
  darkKanbanTheme,
  useKanban
} from '../index';

export const AdvancedKanban: React.FC = () => {
  const [theme, setTheme] = useState('default');

  const columns = [
    {
      id: 'backlog',
      name: 'Backlog',
      color: '#6B7280',
      position: 0
    },
    {
      id: 'todo',
      name: 'To Do',
      color: '#3B82F6',
      position: 1
    },
    {
      id: 'doing',
      name: 'Doing',
      color: '#F59E0B',
      position: 2
    },
    {
      id: 'review',
      name: 'Review',
      color: '#8B5CF6',
      position: 3
    },
    {
      id: 'done',
      name: 'Done',
      color: '#10B981',
      position: 4
    }
  ];

  const items = [
    {
      id: '1',
      title: 'Implementar autenticação',
      description: 'Criar sistema de login e registro com JWT',
      stage: 'backlog',
      value: 1500,
      priority: 'high',
      assigned_to: 'João Silva',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z'
    },
    {
      id: '2',
      title: 'Criar dashboard',
      description: 'Interface principal com gráficos e métricas',
      stage: 'todo',
      value: 2500,
      priority: 'high',
      assigned_to: 'Maria Santos',
      created_at: '2024-01-02T00:00:00Z',
      updated_at: '2024-01-02T00:00:00Z'
    },
    {
      id: '3',
      title: 'API de usuários',
      description: 'Endpoints para CRUD de usuários',
      stage: 'doing',
      value: 1200,
      priority: 'medium',
      assigned_to: 'Pedro Costa',
      created_at: '2024-01-03T00:00:00Z',
      updated_at: '2024-01-03T00:00:00Z'
    },
    {
      id: '4',
      title: 'Testes unitários',
      description: 'Cobertura de testes para componentes principais',
      stage: 'review',
      value: 800,
      priority: 'medium',
      assigned_to: 'Ana Oliveira',
      created_at: '2024-01-04T00:00:00Z',
      updated_at: '2024-01-04T00:00:00Z'
    },
    {
      id: '5',
      title: 'Documentação',
      description: 'Documentar APIs e componentes',
      stage: 'done',
      value: 600,
      priority: 'low',
      assigned_to: 'Carlos Lima',
      created_at: '2024-01-05T00:00:00Z',
      updated_at: '2024-01-05T00:00:00Z'
    }
  ];

  const getTheme = () => {
    switch (theme) {
      case 'dark': return darkKanbanTheme;
      case 'compact': return compactKanbanTheme;
      default: return undefined;
    }
  };

  const config = createKanbanConfig({
    height: '700px',
    allowColumnReorder: true,
    allowItemDrag: true,
    allowSelection: true,
    allowColumnEdit: true,
    theme: getTheme(),
    showHeader: true,
    showColumnCount: true,
    showItemCount: true,
    plugins: [
      SelectionPlugin,
      ColumnEditPlugin,
      ColorPickerPlugin
    ],
    onItemClick: (item) => {
      console.log('Item clicado:', item);
      // Abrir modal de detalhes
    },
    onItemCreate: (columnId, columnName) => {
      console.log('Criar item em:', columnName);
      // Abrir modal de criação
    },
    onItemEdit: (item) => {
      console.log('Editar item:', item);
      // Abrir modal de edição
    },
    onItemDelete: (itemId) => {
      console.log('Deletar item:', itemId);
      // Confirmar e deletar
    },
    onColumnReorder: (columns) => {
      console.log('Colunas reordenadas:', columns);
      // Salvar nova ordem
    },
    onColumnEdit: (columnId, updates) => {
      console.log('Coluna editada:', columnId, updates);
      // Salvar alterações
    }
  });

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Kanban Avançado</h1>
        
        {/* Seletor de tema */}
        <div className="flex gap-2">
          <button
            onClick={() => setTheme('default')}
            className={`px-3 py-1 rounded text-sm ${
              theme === 'default' 
                ? 'bg-blue-500 text-white' 
                : 'bg-muted dark:bg-muted/50 text-gray-700'
            }`}
          >
            Padrão
          </button>
          <button
            onClick={() => setTheme('dark')}
            className={`px-3 py-1 rounded text-sm ${
              theme === 'dark' 
                ? 'bg-blue-500 text-white' 
                : 'bg-muted dark:bg-muted/50 text-gray-700'
            }`}
          >
            Escuro
          </button>
          <button
            onClick={() => setTheme('compact')}
            className={`px-3 py-1 rounded text-sm ${
              theme === 'compact' 
                ? 'bg-blue-500 text-white' 
                : 'bg-muted dark:bg-muted/50 text-gray-700'
            }`}
          >
            Compacto
          </button>
        </div>
      </div>

      <KanbanBoard
        columns={columns}
        items={items}
        config={config}
      />
    </div>
  );
};
