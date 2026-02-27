
import { useQuery } from "@tanstack/react-query";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";

export interface StockByLength {
  length: number;
  quantity: number;
}

export const useWoodStockByLength = (productId: string, companyId: string) => {
  return useQuery({
    queryKey: ['wood-stock-by-length', productId, companyId],
    queryFn: async () => {
      if (!productId || !companyId) return [];
      const data = await stockRepository.getBalancesByLength(companyId, productId);
      
      return data.map((d: unknown) => ({
        length: parseFloat(d.length.toString()),
        quantity: d.quantity
      })) as StockByLength[];
    },
    enabled: !!productId && !!companyId
  });
};
