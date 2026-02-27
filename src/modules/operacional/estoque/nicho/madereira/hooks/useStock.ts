import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { StockMovement as RepoStockMovement, stockRepository } from '../repositories/StockRepository';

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
      return stockRepository.getDashboardStats(companyId);
    },
    enabled: !!companyId,
  });

  // 2. Movimentações de Estoque
  const useMovements = (filters: unknown = {}) => useQuery<{ items: StockMovement[], total: number }>({
    queryKey: ['stock-movements', companyId, filters],
    queryFn: async () => {
      if (!companyId) return { items: [], total: 0 };
      const result = await stockRepository.getStockMovements(companyId, filters);
      return { items: result.items as unknown as StockMovement[], total: result.total };
    },
    enabled: !!companyId,
  });

  // 3. Saldos por Produto (Comprimentos)
  const useBalancesByProduct = (productId: string | null) => useQuery<StockBalance[]>({
    queryKey: ['stock-balances', productId, companyId],
    queryFn: async () => {
      if (!companyId || !productId) return [];
      const data = await stockRepository.getBalancesByLength(companyId, productId);
      // Map to expected interface if needed, but getBalancesByLength returns mostly matching structure
      return data.map((d: unknown) => ({
          id: d.id || `${d.product_id}-${d.length}`, 
          length: d.length,
          quantity: d.quantity,
          updated_at: new Date().toISOString() // View might not have updated_at
      }));
    },
    enabled: !!companyId && !!productId,
  });

  // 4. Registrar Movimentação
  const useCreateMovement = () => useMutation({
    mutationFn: async (data: unknown) => {
      if (!companyId) throw new Error("Company ID required");
      // Use repository to create movement (which uses Supabase directly)
      // Note: Repository createMovement takes (companyId, userId, data)
      // We need userId here. Ideally passed or from context.
      // For now, assuming data has it or we can get it.
      // But repo signature is: createMovement(companyId, userId, data)
      // Let's check how to get userId here.
      // We might need to change useStock signature or get session.
      // To keep it simple and fix errors fast:
      // The current data payload in useCreateMovement call usually includes user_id if coming from form?
      // No, form usually doesn't have it.
      // Let's use supabase.auth.getUser() here or adapt repository.
      
      // Checking StockRepository.createMovement signature: (companyId: string, userId: string, data: StockMovementEntry)
      
      const { data: { user } } = await import('@/core/lib/supabase').then(m => m.supabase.auth.getUser());
      if (!user) throw new Error("User not authenticated");

      await stockRepository.createMovement(companyId, user.id, data);
      return { success: true };
    },
    onSuccess: () => {
      // Invalida cache para atualizar UI
      queryClient.invalidateQueries({ queryKey: ['stock-stats', companyId] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements', companyId] });
      queryClient.invalidateQueries({ queryKey: ['stock-balances'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    }
  });

  return {
    useStats,
    useMovements,
    useBalancesByProduct,
    useCreateMovement
  };
};
