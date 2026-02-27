// @ts-nocheck
/**
 * useExample - Hook de exemplo do template
 * 
 * Demonstra padrões recomendados para hooks em módulos
 */

import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLogControl } from '@/core/modules/debug-control';

/**
 * Interface de dados de exemplo
 */
export interface ExampleData {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
}

/**
 * Hook exemplo usando React Query e Supabase
 * 
 * @example
 * ```tsx
 * const { data, isLoading, create, update, delete: remove } = useExample();
 * ```
 */
export function useExample() {
  const queryClient = useQueryClient();
  const { shouldLog } = useLogControl();
  const [filter, setFilter] = useState<string>('');

  /**
   * Query para buscar dados
   */
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['template-example', filter],
    queryFn: async () => {
      if (shouldLog('templateModule')) {
        console.log('[Template] Buscando dados...', { filter });
      }

      const query = supabase
        .from('example_table')
        .select('*');
      
      if (filter) {
        query.ilike('name', `%${filter}%`);
      }

      const { data, error } = await query;
      
      if (error) throw error;
      return data as ExampleData[];
    },
    enabled: true
  });

  /**
   * Mutation para criar novo item
   */
  const createMutation = useMutation({
    mutationFn: async (newItem: Partial<ExampleData>) => {
      if (shouldLog('templateModule')) {
        console.log('[Template] Criando item...', newItem);
      }

      const { data, error } = await supabase
        .from('example_table')
        .insert(newItem)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['template-example'] });
    }
  });

  /**
   * Mutation para atualizar item
   */
  const updateMutation = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ExampleData> & { id: string }) => {
      const { data, error } = await supabase
        .from('example_table')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['template-example'] });
    }
  });

  /**
   * Mutation para deletar item
   */
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('example_table')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['template-example'] });
    }
  });

  return {
    // Dados
    data: data || [],
    isLoading,
    error,
    
    // Filtros
    filter,
    setFilter,
    
    // Actions
    refetch,
    create: createMutation.mutateAsync,
    update: updateMutation.mutateAsync,
    delete: deleteMutation.mutateAsync,
    
    // Loading states
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending
  };
}

/**
 * PADRÕES RECOMENDADOS:
 * 
 * 1. Use React Query para cache e sincronização
 * 2. Use useLogControl para debug condicional
 * 3. Retorne estados de loading separados
 * 4. Use TypeScript para types fortes
 * 5. Documente com JSDoc
 * 6. Invalide queries após mutações
 */



