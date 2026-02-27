/**
 * Hook para gerenciar configuração de unidades de medida
 * Integração com API backend
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import type {
  CreateUnitsConfigDTO,
  UnitsConfig,
  UnitsConfigResponse,
  UpdateUnitsConfigDTO,
} from '../types/units.types';

const UNITS_CONFIG_API = '/api/units-config';

export function useUnitsConfiguration(companyId: string) {
  const queryClient = useQueryClient();

  /**
   * GET /api/units-config — Listar todas as configurações
   */
  const { data, isLoading, error } = useQuery({
    queryKey: ['units-config', companyId],
    queryFn: async () => {
      const response = await fetch(UNITS_CONFIG_API, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch units config: ${response.statusText}`);
      }

      const json = (await response.json()) as UnitsConfigResponse;
      return json.data;
    },
  });

  /**
   * POST /api/units-config — Criar nova configuração
   */
  const createMutation = useMutation({
    mutationFn: async (payload: CreateUnitsConfigDTO) => {
      const session = await supabase.auth.getSession();
      const response = await fetch(UNITS_CONFIG_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.data.session?.access_token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create units config');
      }

      return (await response.json()) as UnitsConfig;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['units-config', companyId] });
    },
  });

  /**
   * PATCH /api/units-config/{id} — Atualizar configuração
   */
  const updateMutation = useMutation({
    mutationFn: async ({ id, ...payload }: UpdateUnitsConfigDTO & { id: string }) => {
      const session = await supabase.auth.getSession();
      const response = await fetch(`${UNITS_CONFIG_API}/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.data.session?.access_token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update units config');
      }

      return (await response.json()) as UnitsConfig;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['units-config', companyId] });
    },
  });

  /**
   * DELETE /api/units-config/{id} — Deletar configuração
   */
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const session = await supabase.auth.getSession();
      const response = await fetch(`${UNITS_CONFIG_API}/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session.data.session?.access_token}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete units config');
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['units-config', companyId] });
    },
  });

  return {
    // Query
    configs: data || [],
    isLoading,
    error,

    // Mutations
    create: createMutation.mutate,
    isCreating: createMutation.isPending,
    update: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
    delete: deleteMutation.mutate,
    isDeleting: deleteMutation.isPending,

    // Errors
    createError: createMutation.error,
    updateError: updateMutation.error,
    deleteError: deleteMutation.error,
  };
}
