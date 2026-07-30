
import { useQuery } from "@tanstack/react-query";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";

export interface StockByLength {
  length: number;
  quantity: number;
  width?: number;
  thickness?: number;
}

/**
 * Saldo por comprimento do produto.
 * Fonte única: vw_mod_stock_dimension_balances (mesma fonte do card
 * "Detalhamento por comprimento" da tela de Estoque).
 */
export const useWoodStockByLength = (productId: string | undefined, companyId: string | undefined) => {
  return useQuery({
    queryKey: ['wood-stock-by-length', productId, companyId],
    queryFn: async () => {
      if (!productId || !companyId) return [] as StockByLength[];
      const data = await stockRepository.getBalancesByLength(companyId, productId);
      return aggregateDimensionBalances(data);
    },
    enabled: !!productId && !!companyId
  });
};

/** Agrupa as linhas de saldo dimensional por comprimento, somando as quantidades. */
export const aggregateDimensionBalances = (rows: unknown): StockByLength[] => {
  const list = Array.isArray(rows) ? (rows as Record<string, unknown>[]) : [];
  const byLength = new Map<number, StockByLength>();

  list.forEach((row) => {
    const length = Number(row.length);
    if (!Number.isFinite(length) || length <= 0) return;
    const quantity = Number(row.quantity) || 0;
    const existing = byLength.get(length);
    if (existing) {
      existing.quantity += quantity;
      return;
    }
    byLength.set(length, {
      length,
      quantity,
      width: Number(row.width) || undefined,
      thickness: Number(row.thickness) || undefined,
    });
  });

  return Array.from(byLength.values()).sort((a, b) => a.length - b.length);
};
