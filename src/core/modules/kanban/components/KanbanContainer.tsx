// Container principal do Kanban
import React from 'react';
import { DragDropContext, DropResult, Droppable } from '@hello-pangea/dnd';
import { KanbanColumn } from './KanbanColumn';
import { KanbanColumn as KanbanColumnType, KanbanConfig, KanbanItem } from '../types';

export interface KanbanContainerProps {
  columns: KanbanColumnType[];
  items: KanbanItem[];
  isSelectionMode: boolean;
  isColumnEditMode: boolean;
  draggedItem: string | null;
  
  // Handlers
  onDragStart: (itemId: string) => void;
  onDragEnd: () => void;
  onItemClick: (item: KanbanItem) => void;
  onItemEdit?: (item: KanbanItem) => void;
  onItemDelete: (itemId: string) => void;
  onItemCreate: (columnId: string, columnName: string) => void;
  onColumnReorder: (columns: KanbanColumnType[]) => void;
  onColumnEdit: (columnId: string, updates: Partial<KanbanColumnType>) => void;
  onToggleItemSelection: (itemId: string) => void;
  isItemSelected: (itemId: string) => boolean;
  getColumnSelectionCount: (columnId: string) => number;
  onItemMove?: (itemId: string, fromColumnId: string, toColumnId: string, newIndex: number) => void;
  
  // Renderização customizada
  renderItem?: (item: KanbanItem) => React.ReactNode;
  renderColumn?: (column: KanbanColumnType) => React.ReactNode;
  
  // Classes CSS
  columnClassName?: string;
  itemClassName?: string;
  
  // Configuração
  config: KanbanConfig;
}

export const KanbanContainer: React.FC<KanbanContainerProps> = ({
  columns,
  items,
  isSelectionMode,
  isColumnEditMode,
  draggedItem,
  onDragStart,
  onDragEnd,
  onItemClick,
  onItemEdit,
  onItemDelete,
  onItemCreate,
  onColumnReorder,
  onColumnEdit,
  onToggleItemSelection,
  isItemSelected,
  getColumnSelectionCount,
  onItemMove,
  renderItem,
  renderColumn,
  columnClassName = '',
  itemClassName = '',
  config
}) => {
  // Handler para drag start
  const handleDragStart = (start: unknown) => {
    onDragStart((start as any).draggableId);
  };

  // Handler para drag end
  const handleDragEnd = (result: DropResult) => {
    onDragEnd();
    
    if (!result.destination) return;

    const { source, destination, draggableId } = result;

    // Se moveu para a mesma posição, não faz nada
    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      return;
    }

    // Se moveu entre colunas
    if (source.droppableId !== destination.droppableId) {
      const item = items.find(item => item.id === draggableId);
      if (item) {
        // Atualizar o stage do item
        const updatedItem = { ...item, stage: destination.droppableId };
        // Chamar callback de movimento se fornecido
        onItemMove?.(draggableId, source.droppableId, destination.droppableId, destination.index);
      }
    }

    // Se moveu dentro da mesma coluna
    if (source.droppableId === destination.droppableId) {
      // Reordenar itens dentro da coluna
      const column = columns.find(col => col.id === source.droppableId);
      if (column && column.items) {
        const newItems = Array.from(column.items);
        const [removed] = newItems.splice(source.index, 1);
        newItems.splice(destination.index, 0, removed);
        
        // Atualizar posições
        const updatedItems = newItems.map((item, index) => ({
          ...item,
          position: index
        }));
        
        // Aqui você pode chamar a função de reordenação
        // onColumnItemsReorder?.(source.droppableId, updatedItems);
      }
    }
  };

  // Mapear itens para colunas
  const mappedColumns = columns.map(column => ({
    ...column,
    items: items.filter(item => item.stage === column.id)
  }));

  return (
    <DragDropContext onDragEnd={handleDragEnd} onDragStart={handleDragStart}>
      <Droppable droppableId="board" type="COLUMN" direction="horizontal">
        {(provided) => (
          <div
            {...provided.droppableProps}
            ref={provided.innerRef}
            className="kanban-scroll-container flex gap-3 overflow-x-auto overflow-y-hidden h-full pb-1 px-2"
            style={{
              height: config.height || '100%',
              width: config.width || '100%',
              maxWidth: config.maxWidth || '100%',
              position: 'relative',
              overflow: 'auto'
            }}
          >
            {mappedColumns.map((column, index) => (
              <div key={column.id}>
                {renderColumn ? (
                  renderColumn(column)
                ) : (
                  <KanbanColumn
                    column={column}
                    index={index}
                    isSelectionMode={isSelectionMode}
                    isColumnEditMode={isColumnEditMode}
                    selectedCount={getColumnSelectionCount(column.id)}
                    onItemClick={onItemClick}
                    onItemEdit={onItemEdit}
                    onItemDelete={onItemDelete}
                    onItemCreate={onItemCreate}
                    onColumnEdit={onColumnEdit}
                    onToggleItemSelection={onToggleItemSelection}
                    isItemSelected={isItemSelected}
                    renderItem={renderItem}
                    columnClassName={columnClassName}
                    itemClassName={itemClassName}
                    config={config}
                  />
                )}
              </div>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
};
