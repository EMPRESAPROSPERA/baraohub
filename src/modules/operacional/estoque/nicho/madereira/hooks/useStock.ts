/**
 * Hook centralizado para dados de estoque
 *
 * Suporta dois modos:
 * - API Backend (quando VITE_API_URL configurada)
 * - Supabase direto (fallback quando backend não disponível)
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, HAS_BACKEND } from '@/services/api';
import { supabase } from '@/integrations/supabase/client';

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
        if (HAS_BACKEND) {
          const { data } = await api.get('/stock/stats', { params: { companyId } });
          return data as StockStats;
        }

        // Fallback Supabase: agregar de vw_mod_stock_catalog_items
        const { data: items, error } = await supabase
          .from('vw_mod_stock_catalog_items')
          .select('id, cost_price, sell_price, current_stock, min_stock')
          .eq('hub_company_id', companyId);

        if (error) throw error;

        const totalProducts = items?.length || 0;
        const totalCost = items?.reduce((sum, i) => sum + ((i.cost_price || 0) * (i.current_stock || 0)), 0) || 0;
        const totalSell = items?.reduce((sum, i) => sum + ((i.sell_price || 0) * (i.current_stock || 0)), 0) || 0;
        const criticalProducts = items?.filter(i => (i.current_stock || 0) <= (i.min_stock || 0)).length || 0;

        return { totalProducts, totalCost, totalSell, criticalProducts };
      } catch (err) {
        console.error('[useStock.useStats] Erro:', err);
        return { totalProducts: 0, totalCost: 0, totalSell: 0, criticalProducts: 0 };
      }
    },
    enabled: !!companyId,
    staleTime: 60000,
  });

  // 2. Movimentações de Estoque
  const useMovements = (filters: Record<string, unknown> = {}) =>
    useQuery<{ items: StockMovement[]; total: number }>({
      queryKey: ['stock-movements', companyId, filters],
      queryFn: async () => {
        if (!companyId) return { items: [], total: 0 };

        try {
          if (HAS_BACKEND) {
            const { data } = await api.get('/stock/movements', { params: { companyId, ...filters } });
            return {
              items: (data?.items || data || []) as StockMovement[],
              total: data?.total || 0,
            };
          }

          // Fallback Supabase
          const { data, error, count } = await supabase
            .from('vw_mod_stock_movements')
            .select('*', { count: 'exact' })
            .eq('hub_company_id', companyId)
            .order('created_at', { ascending: false })
            .limit(100);

          if (error) throw error;

          return {
            items: (data || []) as unknown as StockMovement[],
            total: count || 0,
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
          if (HAS_BACKEND) {
            const { data } = await api.get(`/stock/balances/${productId}`, { params: { companyId } });
            return (data || []).map((d: Record<string, unknown>) => ({
              id: (d.id as string) || `${d.product_id}-${d.length}`,
              length: d.length as number,
              quantity: d.quantity as number,
              updated_at: (d.updated_at as string) || new Date().toISOString(),
            })) as StockBalance[];
          }

          // Fallback Supabase
          const { data, error } = await supabase
            .from('vw_mod_stock_dimension_balances')
            .select('*')
            .eq('hub_company_id', companyId)
            .eq('product_id', productId);

          if (error) throw error;

          return (data || []).map((d) => ({
            id: d.id || `${d.product_id}-${d.length}`,
            length: d.length || 0,
            quantity: d.quantity || 0,
            updated_at: d.updated_at || new Date().toISOString(),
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

        if (HAS_BACKEND) {
          const { data: response } = await api.post('/stock/movements', { ...data, companyId });
          return response;
        }

        // Fallback Supabase
        const { data: response, error } = await supabase
          .from('vw_mod_stock_movements')
          .insert({
            hub_company_id: companyId,
            product_id: data.product_id,
            movement_type: data.movement_type || 'entrada',
            quantity: data.quantity,
            reason: data.reason || null,
            order_reference: data.order_reference || null,
            user_id: data.user_id || null,
          })
          .select()
          .single();

        if (error) throw error;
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
