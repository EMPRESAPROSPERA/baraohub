// Componente principal do Kanban
import React from 'react';
import { KanbanBoardProps } from '../types';
import { KanbanContainer } from './KanbanContainer';
import { KanbanHeader } from './KanbanHeader';
import { useKanban } from '../hooks/useKanban';

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  columns: initialColumns = [],
  items: initialItems = [],
  config = {},
  loading = false,
  error,
  onConfigChange,
  onDataChange,
  actions,
  renderItem,
  renderColumn,
  renderHeader,
  className = '',
  columnClassName = '',
  itemClassName = ''
}) => {
  // Hook principal do Kanban
  const kanban = useKanban({
    initialColumns,
    initialItems,
    config,
    onDataChange
  });

  const {
    columns,
    items,
    selectedItems,
    isColumnEditMode,
    isSelectionMode,
    draggedItem,
    actions: kanbanActions,
    toggleItemSelection,
    isItemSelected,
    getColumnSelectionCount,
    toggleSelectionMode,
    toggleColumnEditMode,
    handleDragStart,
    handleDragEnd
  } = kanban;

  // Usar ações customizadas se fornecidas
  const finalActions = actions ? { ...kanbanActions, ...actions } : kanbanActions;

  // Handler para movimento de item
  const handleItemMove = (itemId: string, fromColumnId: string, toColumnId: string, newIndex: number) => {
    if (finalActions.moveItem) {
      finalActions.moveItem(itemId, fromColumnId, toColumnId, newIndex);
    }
  };

  // Handlers
  const handleItemClick = (item: unknown) => {
    config.onItemClick?.(item);
  };

  const handleItemEdit = (item: unknown) => {
    config.onItemEdit?.(item);
  };

  const handleItemDelete = (itemId: string) => {
    config.onItemDelete?.(itemId);
    finalActions.deleteItem(itemId);
  };

  const handleItemCreate = (columnId: string, columnName: string) => {
    config.onItemCreate?.(columnId, columnName);
  };

  const handleColumnReorder = (newColumns: unknown[]) => {
    config.onColumnReorder?.(newColumns);
    finalActions.reorderColumns(newColumns);
  };

  const handleColumnEdit = (columnId: string, updates: unknown) => {
    config.onColumnEdit?.(columnId, updates);
    finalActions.updateColumn(columnId, updates);
  };

  // Renderização de erro
  if (error) {
    return (
      <div className="flex items-center justify-center h-64 bg-red-50 border border-red-200 rounded-lg">
        <div className="text-center">
          <div className="text-red-600 font-semibold mb-2">Erro ao carregar Kanban</div>
          <div className="text-red-500 text-sm">{error}</div>
        </div>
      </div>
    );
  }

  // Renderização de loading
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 bg-muted/30 dark:bg-muted/20 border border-border/60 dark:border-border/40 rounded-lg">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <div className="text-muted-foreground dark:text-muted-foreground/80">Carregando Kanban...</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`kanban-board flex flex-col h-full w-full overflow-hidden ${className}`}>
      {/* Header */}
      {config.showHeader && (
        <div className="flex-shrink-0 mb-1.5">
          {renderHeader ? (
            renderHeader()
          ) : (
            <KanbanHeader
              columns={columns}
              isSelectionMode={isSelectionMode}
              selectedCount={selectedItems.length}
              onToggleSelectionMode={toggleSelectionMode}
              onToggleColumnEditMode={toggleColumnEditMode}
              isColumnEditMode={isColumnEditMode}
              config={config}
            />
          )}
        </div>
      )}

      {/* Container principal */}
      <div className="flex-1 min-h-0 w-full">
        <KanbanContainer
          columns={columns}
          items={items}
          isSelectionMode={isSelectionMode}
          isColumnEditMode={isColumnEditMode}
          draggedItem={draggedItem}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onItemClick={handleItemClick}
          onItemEdit={handleItemEdit}
          onItemDelete={handleItemDelete}
          onItemCreate={handleItemCreate}
          onColumnReorder={handleColumnReorder}
          onColumnEdit={handleColumnEdit}
          onToggleItemSelection={toggleItemSelection}
          isItemSelected={isItemSelected}
          getColumnSelectionCount={getColumnSelectionCount}
          onItemMove={handleItemMove}
          renderItem={renderItem}
          renderColumn={renderColumn}
          columnClassName={columnClassName}
          itemClassName={itemClassName}
          config={config}
        />
      </div>
    </div>
  );
};
