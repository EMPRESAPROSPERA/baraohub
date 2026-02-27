import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Product {
  id: string;
  name: string;
  sku: string;
  description?: string;
  price: number;
  cost_price: number;
  sale_price?: number;
  is_active: boolean;
  category_name?: string;
  min_stock?: number;
  hub_company_id?: string;
  [key: string]: unknown;
}

export const useProductDetail = (productId: string | null, companyId: string | null) => {
  const queryClient = useQueryClient();

  // Fetch product details
  const { data: product, isLoading, error, refetch } = useQuery({
    queryKey: ['product-detail', productId, companyId],
    queryFn: async () => {
      if (!productId || !companyId) return null;

      try {
        const session = await supabase.auth.getSession();
        const token = session.data.session?.access_token;

        if (!token) throw new Error('Not authenticated');

        const response = await fetch(`/api/stock/catalog/${productId}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          if (response.status === 404) throw new Error('Produto não encontrado');
          if (response.status === 401) throw new Error('Não autorizado');
          throw new Error('Erro ao carregar produto');
        }

        return response.json() as Promise<Product>;
      } catch (error) {
        console.error('Error fetching product detail:', error);
        throw error;
      }
    },
    enabled: !!productId && !!companyId,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  // Update product mutation
  const updateMutation = useMutation({
    mutationFn: async (updates: Partial<Product>) => {
      if (!productId) throw new Error('No product ID');

      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;

      if (!token) throw new Error('Not authenticated');

      // Filter out fields that shouldn't be sent to API
      const { id, hub_company_id, ...updateData } = updates;

      const response = await fetch(`/api/stock/catalog/${productId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        if (response.status === 404) throw new Error('Produto não encontrado');
        if (response.status === 401) throw new Error('Não autorizado');
        if (response.status === 400) throw new Error('Dados inválidos');
        throw new Error('Erro ao atualizar produto');
      }

      return response.json() as Promise<Product>;
    },
    onSuccess: (updatedProduct) => {
      // Update cache with new product data
      queryClient.setQueryData(['product-detail', productId, companyId], updatedProduct);
      // Invalidate product list to sync changes
      queryClient.invalidateQueries({ queryKey: ['product-list-api'] });
    },
    onError: (error) => {
      console.error('Error updating product:', error);
    },
  });

  return {
    product,
    isLoading,
    error: error instanceof Error ? error.message : 'Unknown error',
    refetch,
    updateProduct: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
    updateError: updateMutation.error instanceof Error ? updateMutation.error.message : null,
  };
};
