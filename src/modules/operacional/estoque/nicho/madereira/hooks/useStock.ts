/**
 * Hook centralizado para dados de estoque
 *
 * MIGRADO: StockRepository (Supabase direto) → API Backend (/stock/*)
 * Padrão API-First — ver: docs/architecture/API-FIRST-PATTERN.md
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';

export interface StockStats {
  totalProducts: number;
  totalCost: number;
  totalSell: number;
  criticalProducts: number;
}

export interface StockMovement {
  id: string;
  product_id: string;
  movement_type: string;
  quantity: number;
  reason: string;
  order_reference: string;
  created_at: string;
  catalog_items: {
    name: string;
    sku: string;
    unit_of_measure: string;
  };
}

export interface StockBalance {
  id: string;
  length: number;
  quantity: number;
  updated_at: string;
}

/**
 * Hook centralizado para dados de estoque
 */
export const useStock = (companyId: string | null) => {
  const queryClient = useQueryClient();

  // 1. Estatísticas do Dashboard
  const useStats = () => useQuery<StockStats>({
    queryKey: ['stock-stats', companyId],
    queryFn: async () => {
      if (!companyId) return { totalProducts: 0, totalCost: 0, totalSell: 0, criticalProducts: 0 };

      try {
        const { data } = await api.get('/stock/stats', {
          params: { companyId },
        });
        return data as StockStats;
      } catch (err) {
        console.error('[useStock.useStats] Erro:', err);
        return { totalProducts: 0, totalCost: 0, totalSell: 0, criticalProducts: 0 };
      }
    },
    enabled: !!companyId,
    staleTime: 60000, // 1 minute
  });

  // 2. Movimentações de Estoque
  const useMovements = (filters: Record<string, unknown> = {}) =>
    useQuery<{ items: StockMovement[]; total: number }>({
      queryKey: ['stock-movements', companyId, filters],
      queryFn: async () => {
        if (!companyId) return { items: [], total: 0 };

        try {
          const { data } = await api.get('/stock/movements', {
            params: { companyId, ...filters },
          });
          return {
            items: (data?.items || data || []) as StockMovement[],
            total: data?.total || 0,
          };
        } catch (err) {
          console.error('[useStock.useMovements] Erro:', err);
          return { items: [], total: 0 };
        }
      },
      enabled: !!companyId,
      staleTime: 30000,
    });

  // 3. Saldos por Produto (Comprimentos)
  const useBalancesByProduct = (productId: string | null) =>
    useQuery<StockBalance[]>({
      queryKey: ['stock-balances', productId, companyId],
      queryFn: async () => {
        if (!companyId || !productId) return [];

        try {
          const { data } = await api.get(`/stock/balances/${productId}`, {
            params: { companyId },
          });
          return (data || []).map((d: Record<string, unknown>) => ({
            id: (d.id as string) || `${d.product_id}-${d.length}`,
            length: d.length as number,
            quantity: d.quantity as number,
            updated_at: (d.updated_at as string) || new Date().toISOString(),
          })) as StockBalance[];
        } catch (err) {
          console.error('[useStock.useBalancesByProduct] Erro:', err);
          return [];
        }
      },
      enabled: !!companyId && !!productId,
      staleTime: 30000,
    });

  // 4. Registrar Movimentação
  const useCreateMovement = () =>
    useMutation({
      mutationFn: async (data: Record<string, unknown>) => {
        if (!companyId) throw new Error('Company ID required');

        const { data: response } = await api.post('/stock/movements', {
          ...data,
          companyId,
        });
        return response;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['stock-stats', companyId] });
        queryClient.invalidateQueries({ queryKey: ['stock-movements', companyId] });
        queryClient.invalidateQueries({ queryKey: ['stock-balances'] });
        queryClient.invalidateQueries({ queryKey: ['products'] });
      },
    });

  return {
    useStats,
    useMovements,
    useBalancesByProduct,
    useCreateMovement,
  };
};
