/**
 * Hook para mutations de negócios/deals
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Negocio } from './useNegocios';

export const useNegocioMutations = () => {
  const queryClient = useQueryClient();

  const createNegocio = useMutation({
    mutationFn: async (data: Partial<Negocio>) => {
      // Placeholder
      return data as Negocio;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
    }
  });

  const updateNegocio = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Negocio> }) => {
      // Placeholder
      return { id, ...data } as Negocio;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
    }
  });

  const deleteNegocio = useMutation({
    mutationFn: async (id: string) => {
      // Placeholder
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
    }
  });

  return {
    createNegocio,
    updateNegocio,
    deleteNegocio
  };
};

// Named export for compatibility
export const useUpdateNegocio = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Negocio> }) => {
      return { id, ...data } as Negocio;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
    }
  });
};

export default useNegocioMutations;
