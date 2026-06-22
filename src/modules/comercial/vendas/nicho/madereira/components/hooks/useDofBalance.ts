import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";

export interface DofBalanceInfo {
  total_remaining: number; // Soma de remaining_quantity de todos os lotes ativos
  lote_count: number;      // Quantidade de lotes com estoque
}

/**
 * Hook para consultar o saldo DOF disponível por produto
 * Soma o remaining_quantity de todas as dof_cargas para um produto específico
 */
export const useDofBalance = (productId: string | undefined, companyId: string | undefined) => {
  return useQuery({
    queryKey: ['dof-balance', productId, companyId],
    queryFn: async () => {
      if (!productId || !companyId) return null;

      try {
        const { data, error } = await supabase
          .from(TABLES.DOF_CARGAS_ERP)
          .select('remaining_quantity, volume_m3')
          .eq('product_id', productId)
          .eq('hub_company_id', companyId)
          .gt('remaining_quantity', 0); // Apenas lotes com saldo

        if (error) {
          console.error('Erro ao buscar saldo DOF:', error);
          return null;
        }

        if (!data || data.length === 0) {
          return {
            total_remaining: 0,
            lote_count: 0
          };
        }

        const total_remaining = data.reduce((sum, item) => sum + (Number(item.volume_m3) || 0), 0);

        return {
          total_remaining,
          lote_count: data.length
        } as DofBalanceInfo;
      } catch (err) {
        console.error('Erro ao consultar DOF:', err);
        return null;
      }
    },
    enabled: !!productId && !!companyId,
    staleTime: 30000, // Cache por 30 segundos (dados críticos)
  });
};
