// Hook principal do Kanban
import { useCallback, useMemo, useState } from 'react';
import { KanbanActions, KanbanColumn, KanbanConfig, KanbanItem } from '../types';

export interface UseKanbanOptions {
  initialColumns?: KanbanColumn[];
  initialItems?: KanbanItem[];
  config?: KanbanConfig;
  onDataChange?: (columns: KanbanColumn[], items: KanbanItem[]) => void;
}

export const useKanban = (options: UseKanbanOptions = {}) => {
  const {
    initialColumns = [],
    initialItems = [],
    config = {},
    onDataChange
  } = options;

  // Estados
  const [columns, setColumns] = useState<KanbanColumn[]>(initialColumns);
  const [items, setItems] = useState<KanbanItem[]>(initialItems);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [isColumnEditMode, setIsColumnEditMode] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [draggedItem, setDraggedItem] = useState<string | null>(null);

  // Mapear itens para colunas
  const mappedColumns = useMemo(() => {
    return columns.map(column => ({
      ...column,
      items: items.filter(item => item.stage === column.id)
    }));
  }, [columns, items]);

  // Ações de item
  const createItem = useCallback(async (columnId: string, itemData: Partial<KanbanItem>): Promise<KanbanItem> => {
    const newItem: KanbanItem = {
      id: `item-${Date.now()}`,
      title: itemData.title || 'Novo Item',
      description: itemData.description || '',
      stage: columnId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...itemData
    };

    setItems(prev => [...prev, newItem]);
    onDataChange?.(columns, [...items, newItem]);
    return newItem;
  }, [columns, items, onDataChange]);

  const updateItem = useCallback(async (itemId: string, updates: Partial<KanbanItem>): Promise<KanbanItem> => {
    const updatedItems = items.map(item => 
      item.id === itemId 
        ? { ...item, ...updates, updated_at: new Date().toISOString() }
        : item
    );

    setItems(updatedItems);
    onDataChange?.(columns, updatedItems);
    
    const updatedItem = updatedItems.find(item => item.id === itemId);
    if (!updatedItem) throw new Error('Item não encontrado');
    return updatedItem;
  }, [columns, items, onDataChange]);

  const deleteItem = useCallback(async (itemId: string): Promise<void> => {
    const updatedItems = items.filter(item => item.id !== itemId);
    setItems(updatedItems);
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      newSet.delete(itemId);
      return newSet;
    });
    onDataChange?.(columns, updatedItems);
  }, [columns, items, onDataChange]);

  const moveItem = useCallback(async (
    itemId: string, 
    fromColumnId: string, 
    toColumnId: string, 
    newIndex: number
  ): Promise<void> => {
    const updatedItems = items.map(item => 
      item.id === itemId 
        ? { ...item, stage: toColumnId, updated_at: new Date().toISOString() }
        : item
    );

    setItems(updatedItems);
    onDataChange?.(columns, updatedItems);
  }, [columns, items, onDataChange]);

  // Ações de coluna
  const createColumn = useCallback(async (columnData: Partial<KanbanColumn>): Promise<KanbanColumn> => {
    const newColumn: KanbanColumn = {
      id: `column-${Date.now()}`,
      name: columnData.name || 'Nova Coluna',
      position: columns.length,
      color: columnData.color || '#3B82F6',
      ...columnData
    };

    const updatedColumns = [...columns, newColumn];
    setColumns(updatedColumns);
    onDataChange?.(updatedColumns, items);
    return newColumn;
  }, [columns, items, onDataChange]);

  const updateColumn = useCallback(async (columnId: string, updates: Partial<KanbanColumn>): Promise<KanbanColumn> => {
    const updatedColumns = columns.map(column => 
      column.id === columnId 
        ? { ...column, ...updates }
        : column
    );

    setColumns(updatedColumns);
    onDataChange?.(updatedColumns, items);
    
    const updatedColumn = updatedColumns.find(column => column.id === columnId);
    if (!updatedColumn) throw new Error('Coluna não encontrada');
    return updatedColumn;
  }, [columns, items, onDataChange]);

  const deleteColumn = useCallback(async (columnId: string): Promise<void> => {
    const updatedColumns = columns.filter(column => column.id !== columnId);
    const updatedItems = items.filter(item => item.stage !== columnId);
    
    setColumns(updatedColumns);
    setItems(updatedItems);
    onDataChange?.(updatedColumns, updatedItems);
  }, [columns, items, onDataChange]);

  const reorderColumns = useCallback(async (newColumns: KanbanColumn[]): Promise<void> => {
    const updatedColumns = newColumns.map((column, index) => ({
      ...column,
      position: index
    }));

    setColumns(updatedColumns);
    onDataChange?.(updatedColumns, items);
  }, [items, onDataChange]);

  // Ações de seleção
  const selectItem = useCallback((itemId: string) => {
    setSelectedItems(prev => new Set([...prev, itemId]));
  }, []);

  const deselectItem = useCallback((itemId: string) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      newSet.delete(itemId);
      return newSet;
    });
  }, []);

  const selectAll = useCallback((columnId: string) => {
    const columnItems = items.filter(item => item.stage === columnId);
    const itemIds = columnItems.map(item => item.id);
    setSelectedItems(prev => new Set([...prev, ...itemIds]));
  }, [items]);

  const deselectAll = useCallback((columnId: string) => {
    const columnItems = items.filter(item => item.stage === columnId);
    const itemIds = columnItems.map(item => item.id);
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      itemIds.forEach(id => newSet.delete(id));
      return newSet;
    });
  }, [items]);

  const clearSelection = useCallback(() => {
    setSelectedItems(new Set());
  }, []);

  const toggleItemSelection = useCallback((itemId: string) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  }, []);

  const isItemSelected = useCallback((itemId: string) => {
    return selectedItems.has(itemId);
  }, [selectedItems]);

  const getColumnSelectionCount = useCallback((columnId: string) => {
    const columnItems = items.filter(item => item.stage === columnId);
    return columnItems.filter(item => selectedItems.has(item.id)).length;
  }, [items, selectedItems]);

  // Ações de modo
  const toggleSelectionMode = useCallback(() => {
    setIsSelectionMode(prev => !prev);
    if (isSelectionMode) {
      clearSelection();
    }
  }, [isSelectionMode, clearSelection]);

  const toggleColumnEditMode = useCallback(() => {
    setIsColumnEditMode(prev => !prev);
  }, []);

  // Drag and drop
  const handleDragStart = useCallback((itemId: string) => {
    setDraggedItem(itemId);
  }, []);

  const handleDragEnd = useCallback(() => {
    setDraggedItem(null);
  }, []);

  // Ações consolidadas
  const actions: KanbanActions = {
    createItem,
    updateItem,
    deleteItem,
    moveItem,
    createColumn,
    updateColumn,
    deleteColumn,
    reorderColumns,
    selectItem,
    deselectItem,
    selectAll,
    deselectAll,
    clearSelection
  };

  return {
    // Estado
    columns: mappedColumns,
    items,
    selectedItems: Array.from(selectedItems),
    isColumnEditMode,
    isSelectionMode,
    draggedItem,
    
    // Ações
    actions,
    
    // Ações específicas
    toggleItemSelection,
    isItemSelected,
    getColumnSelectionCount,
    toggleSelectionMode,
    toggleColumnEditMode,
    handleDragStart,
    handleDragEnd,
    
    // Configuração
    config
  };
};
