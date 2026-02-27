import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

interface Material {
  id: string;
  name: string;
  material_type: string;
  description?: string;
  cost_per_unit: number;
  unit_of_measure: string;
  supplier_id?: string;
  hub_company_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface ListResponse {
  data: Material[];
  meta: {
    total: number;
    page: number;
    limit: number;
    pages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

interface ListFilters {
  material_type?: string;
  supplier_id?: string;
  search?: string;
}

/**
 * Hook para gerenciar lista de materiais com paginação e filtros
 */
export function useMaterialsList() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<ListFilters>({});

  // Query: listar materiais
  const { data, isLoading, error } = useQuery({
    queryKey: ['materials', { page, ...filters }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...(filters.material_type && { material_type: filters.material_type }),
        ...(filters.supplier_id && { supplier_id: filters.supplier_id }),
        ...(filters.search && { search: filters.search }),
      });

      const response = await fetch(`/api/stock/materials?${params}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('supabase-token')}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch materials: ${response.statusText}`);
      }

      return response.json() as Promise<ListResponse>;
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
    gcTime: 15 * 60 * 1000, // 15 minutos
  });

  // Mutation: criar material
  const createMutation = useMutation({
    mutationFn: async (newMaterial: Omit<Material, 'id' | 'hub_company_id' | 'created_at' | 'updated_at'>) => {
      const response = await fetch('/api/stock/materials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('supabase-token')}`,
        },
        body: JSON.stringify(newMaterial),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create material');
      }

      return response.json() as Promise<Material>;
    },
    onSuccess: () => {
      // Invalidar query para refrescar a lista
      queryClient.invalidateQueries({ queryKey: ['materials'] });
    },
  });

  // Mutation: atualizar material
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Material> }) => {
      const response = await fetch(`/api/stock/materials/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('supabase-token')}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to update material');
      }

      return response.json() as Promise<Material>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['materials'] });
    },
  });

  // Mutation: deletar material
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/stock/materials/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('supabase-token')}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to delete material');
      }

      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['materials'] });
    },
  });

  // Callbacks
  const handleCreate = useCallback(
    (material: Omit<Material, 'id' | 'hub_company_id' | 'created_at' | 'updated_at'>) => {
      return createMutation.mutateAsync(material);
    },
    [createMutation]
  );

  const handleUpdate = useCallback(
    (id: string, material: Partial<Material>) => {
      return updateMutation.mutateAsync({ id, data: material });
    },
    [updateMutation]
  );

  const handleDelete = useCallback(
    (id: string) => {
      return deleteMutation.mutateAsync(id);
    },
    [deleteMutation]
  );

  return {
    materials: data?.data || [],
    meta: data?.meta,
    isLoading,
    error: error as Error | null,
    page,
    setPage,
    filters,
    setFilters,
    createMaterial: handleCreate,
    updateMaterial: handleUpdate,
    deleteMaterial: handleDelete,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}
