// Hook para gerenciamento de dados do Kanban
import { useCallback, useEffect, useState } from 'react';
import { KanbanColumn, KanbanItem } from '../types';

export interface UseKanbanDataOptions<T = KanbanItem, C = KanbanColumn> {
  // Funções de busca de dados
  fetchItems?: () => Promise<T[]>;
  fetchColumns?: () => Promise<C[]>;
  
  // Funções de mutação
  createItem?: (item: Partial<T>) => Promise<T>;
  updateItem?: (id: string, updates: Partial<T>) => Promise<T>;
  deleteItem?: (id: string) => Promise<void>;
  moveItem?: (id: string, fromColumnId: string, toColumnId: string, newIndex: number) => Promise<void>;
  
  createColumn?: (column: Partial<C>) => Promise<C>;
  updateColumn?: (id: string, updates: Partial<C>) => Promise<C>;
  deleteColumn?: (id: string) => Promise<void>;
  reorderColumns?: (columns: C[]) => Promise<void>;
  
  // Configurações
  autoFetch?: boolean;
  refetchInterval?: number;
  onError?: (error: Error) => void;
  onSuccess?: (data: { items: T[], columns: C[] }) => void;
}

export const useKanbanData = <T extends KanbanItem, C extends KanbanColumn>(
  options: UseKanbanDataOptions<T, C> = {}
) => {
  const {
    fetchItems,
    fetchColumns,
    createItem,
    updateItem,
    deleteItem,
    moveItem,
    createColumn,
    updateColumn,
    deleteColumn,
    reorderColumns,
    autoFetch = true,
    refetchInterval,
    onError,
    onSuccess
  } = options;

  // Estados
  const [items, setItems] = useState<T[]>([]);
  const [columns, setColumns] = useState<C[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetch, setLastFetch] = useState<Date | null>(null);

  // Função para buscar dados
  const fetchData = useCallback(async () => {
    if (!fetchItems || !fetchColumns) return;

    try {
      setLoading(true);
      setError(null);

      const [itemsData, columnsData] = await Promise.all([
        fetchItems(),
        fetchColumns()
      ]);

      setItems(itemsData);
      setColumns(columnsData);
      setLastFetch(new Date());
      
      onSuccess?.({ items: itemsData, columns: columnsData });
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro desconhecido');
      setError(error.message);
      onError?.(error);
    } finally {
      setLoading(false);
    }
  }, [fetchItems, fetchColumns, onError, onSuccess]);

  // Função para recarregar dados
  const refetch = useCallback(() => {
    return fetchData();
  }, [fetchData]);

  // Função para criar item
  const handleCreateItem = useCallback(async (itemData: Partial<T>): Promise<T> => {
    if (!createItem) throw new Error('Função createItem não fornecida');

    try {
      const newItem = await createItem(itemData);
      setItems(prev => [...prev, newItem]);
      return newItem;
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao criar item');
      setError(error.message);
      onError?.(error);
      throw error;
    }
  }, [createItem, onError]);

  // Função para atualizar item
  const handleUpdateItem = useCallback(async (id: string, updates: Partial<T>): Promise<T> => {
    if (!updateItem) throw new Error('Função updateItem não fornecida');

    try {
      const updatedItem = await updateItem(id, updates);
      setItems(prev => prev.map(item => item.id === id ? updatedItem : item));
      return updatedItem;
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao atualizar item');
      setError(error.message);
      onError?.(error);
      throw error;
    }
  }, [updateItem, onError]);

  // Função para deletar item
  const handleDeleteItem = useCallback(async (id: string): Promise<void> => {
    if (!deleteItem) throw new Error('Função deleteItem não fornecida');

    try {
      await deleteItem(id);
      setItems(prev => prev.filter(item => item.id !== id));
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao deletar item');
      setError(error.message);
      onError?.(error);
      throw error;
    }
  }, [deleteItem, onError]);

  // Função para mover item
  const handleMoveItem = useCallback(async (
    id: string,
    fromColumnId: string,
    toColumnId: string,
    newIndex: number
  ): Promise<void> => {
    if (!moveItem) throw new Error('Função moveItem não fornecida');

    try {
      await moveItem(id, fromColumnId, toColumnId, newIndex);
      setItems(prev => prev.map(item => 
        item.id === id 
          ? { ...item, stage: toColumnId, updated_at: new Date().toISOString() }
          : item
      ));
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao mover item');
      setError(error.message);
      onError?.(error);
      throw error;
    }
  }, [moveItem, onError]);

  // Função para criar coluna
  const handleCreateColumn = useCallback(async (columnData: Partial<C>): Promise<C> => {
    if (!createColumn) throw new Error('Função createColumn não fornecida');

    try {
      const newColumn = await createColumn(columnData);
      setColumns(prev => [...prev, newColumn]);
      return newColumn;
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao criar coluna');
      setError(error.message);
      onError?.(error);
      throw error;
    }
  }, [createColumn, onError]);

  // Função para atualizar coluna
  const handleUpdateColumn = useCallback(async (id: string, updates: Partial<C>): Promise<C> => {
    if (!updateColumn) throw new Error('Função updateColumn não fornecida');

    try {
      const updatedColumn = await updateColumn(id, updates);
      setColumns(prev => prev.map(column => column.id === id ? updatedColumn : column));
      return updatedColumn;
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao atualizar coluna');
      setError(error.message);
      onError?.(error);
      throw error;
    }
  }, [updateColumn, onError]);

  // Função para deletar coluna
  const handleDeleteColumn = useCallback(async (id: string): Promise<void> => {
    if (!deleteColumn) throw new Error('Função deleteColumn não fornecida');

    try {
      await deleteColumn(id);
      setColumns(prev => prev.filter(column => column.id !== id));
      setItems(prev => prev.filter(item => item.stage !== id));
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao deletar coluna');
      setError(error.message);
      onError?.(error);
      throw error;
    }
  }, [deleteColumn, onError]);

  // Função para reordenar colunas
  const handleReorderColumns = useCallback(async (newColumns: C[]): Promise<void> => {
    if (!reorderColumns) throw new Error('Função reorderColumns não fornecida');

    try {
      await reorderColumns(newColumns);
      setColumns(newColumns);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao reordenar colunas');
      setError(error.message);
      onError?.(error);
      throw error;
    }
  }, [reorderColumns, onError]);

  // Auto-fetch
  useEffect(() => {
    if (autoFetch) {
      fetchData();
    }
  }, [autoFetch, fetchData]);

  // Refetch interval
  useEffect(() => {
    if (refetchInterval && refetchInterval > 0) {
      const interval = setInterval(fetchData, refetchInterval);
      return () => clearInterval(interval);
    }
  }, [refetchInterval, fetchData]);

  return {
    // Estado
    items,
    columns,
    loading,
    error,
    lastFetch,
    
    // Ações
    refetch,
    createItem: handleCreateItem,
    updateItem: handleUpdateItem,
    deleteItem: handleDeleteItem,
    moveItem: handleMoveItem,
    createColumn: handleCreateColumn,
    updateColumn: handleUpdateColumn,
    deleteColumn: handleDeleteColumn,
    reorderColumns: handleReorderColumns,
    
    // Utilitários
    clearError: () => setError(null),
    setItems: (newItems: T[]) => setItems(newItems),
    setColumns: (newColumns: C[]) => setColumns(newColumns)
  };
};
