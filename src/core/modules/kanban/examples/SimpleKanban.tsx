// @ts-nocheck
// Exemplo de uso simples do módulo Kanban
import React from 'react';
import { KanbanBoard, createKanbanConfig } from '../index';

export const SimpleKanban: React.FC = () => {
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
      title: 'Implementar autenticação',
      description: 'Criar sistema de login e registro',
      stage: 'todo',
      value: 1000,
      priority: 'high',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z'
    },
    {
      id: '2',
      title: 'Criar dashboard',
      description: 'Interface principal do sistema',
      stage: 'doing',
      value: 2000,
      priority: 'medium',
      created_at: '2024-01-02T00:00:00Z',
      updated_at: '2024-01-02T00:00:00Z'
    },
    {
      id: '3',
      title: 'Testes unitários',
      description: 'Cobertura de testes para componentes',
      stage: 'done',
      value: 500,
      priority: 'low',
      created_at: '2024-01-03T00:00:00Z',
      updated_at: '2024-01-03T00:00:00Z'
    }
  ];

  const config = createKanbanConfig({
    height: '600px',
    allowColumnReorder: true,
    allowItemDrag: true,
    allowSelection: true,
    onItemClick: (item) => {
      console.log('Item clicado:', item);
    },
    onItemCreate: (columnId, columnName) => {
      console.log('Criar item em:', columnName);
    },
    onItemEdit: (item) => {
      console.log('Editar item:', item);
    },
    onItemDelete: (itemId) => {
      console.log('Deletar item:', itemId);
    }
  });

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Kanban Simples</h1>
      <KanbanBoard
        columns={columns}
        items={items}
        config={config}
      />
    </div>
  );
};
