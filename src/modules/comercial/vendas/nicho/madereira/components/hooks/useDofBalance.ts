Exit code: 0
Wall time: 0.9 seconds
Output:
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";

export interface DofBalanceInfo {
  total_remaining: number; // Soma do volume m3 disponível de todos os lotes ativos
  total_remaining_pieces: number; // Saldo físico que autoriza a venda/baixa
  lote_count: number;      // Quantidade de lotes com estoque
}

/**
 * Hook para consultar o saldo DOF disponível por produto
 * Soma o volume m3 proporcional ao remaining_quantity de cada carga.
 * remaining_quantity representa peças, não m3.
 */
export const useDofBalance = (productId: string | undefined, companyId: string | undefined) => {
  return useQuery({
    queryKey: ['dof-balance', productId, companyId],
    queryFn: async () => {
      if (!productId || !companyId) return null;

      try {
        const { data, error } = await supabase
          .from(TABLES.DOF_CARGAS_ERP)
          .select('quantity, remaining_quantity, volume_m3')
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
            total_remaining_pieces: 0,
            lote_count: 0
          };
        }

        const total_remaining = data.reduce((sum, item) => {
          const totalPieces = Number(item.quantity) || 0;
          const remainingPieces = Number(item.remaining_quantity) || 0;
          const totalVolume = Number(item.volume_m3) || 0;
          const availableVolume = totalPieces > 0
            ? totalVolume * (remainingPieces / totalPieces)
            : totalVolume;
          return sum + availableVolume;
        }, 0);
        const total_remaining_pieces = data.reduce(
          (sum, item) => sum + Math.max(0, Number(item.remaining_quantity) || 0),
          0,
        );

        return {
          total_remaining,
          total_remaining_pieces,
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

