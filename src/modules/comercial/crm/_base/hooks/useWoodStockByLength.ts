import { useQuery } from '@tanstack/react-query';
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";

export interface StockByLength {
  length: number;
  quantity: number;
  width?: number;
  thickness?: number;
}

/**
 * Saldo por comprimento do produto.
 * Fonte única: vw_mod_stock_dimension_balances (mesma da tela de Estoque,
 * card "Detalhamento por comprimento"), via StockRepository.
 */
export const useWoodStockByLength = (productId: string, companyId: string) => {
  return useQuery({
    queryKey: ['wood-stock-by-length', productId, companyId],
    queryFn: async () => {
      const rows = await stockRepository.getProductDimensionBalances(companyId, productId);
      return aggregateDimensionBalances(rows);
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
    const previous = byLength.get(length);
    if (previous) {
      previous.quantity += quantity;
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

// Verifica se um produto usa sistema de estoque por tamanho
export const isWoodProductWithLengthStock = (productName: string): boolean => {
  const lowerName = productName?.toLowerCase() || '';
  const woodProducts = [
    'viga', 'tabua', 'tábua', 'sarrafo', 'caibro', 'ripa',
    'coluna', 'cordao', 'cordão', 'deck', 'forro', 'prancha',
    'ripao', 'ripão', 'rodape', 'rodapé'
  ];
  
  return woodProducts.some(word => lowerName.includes(word));
};

// Calcula sugestões de tamanhos alternativos
export const calculateLengthSuggestions = (
  requestedLength: number,
  availableStock: StockByLength[],
  quantityNeeded: number
): {
  exactMatch: StockByLength | null;
  alternatives: {
    stock: StockByLength;
    wastePercent: number;
    piecesNeeded: number;
    canFulfill: boolean;
  }[];
} => {
  // Buscar correspondência exata
  const exactMatch = availableStock.find(s => Math.abs(s.length - requestedLength) < 0.01);
  
  // Buscar alternativas (tamanhos maiores que podem ser cortados)
  const alternatives = availableStock
    .filter(s => s.length >= requestedLength)
    .map(stock => {
      const piecesPerStock = Math.floor(stock.length / requestedLength);
      const wastePercent = ((stock.length - (piecesPerStock * requestedLength)) / stock.length) * 100;
      const stockPiecesNeeded = Math.ceil(quantityNeeded / piecesPerStock);
      
      return {
        stock,
        wastePercent,
        piecesNeeded: stockPiecesNeeded,
        canFulfill: stock.quantity >= stockPiecesNeeded
      };
    })
    .sort((a, b) => {
      // Priorizar: pode cumprir > menor desperdício > menor tamanho
      if (a.canFulfill !== b.canFulfill) return b.canFulfill ? 1 : -1;
      if (Math.abs(a.wastePercent - b.wastePercent) > 1) return a.wastePercent - b.wastePercent;
      return a.stock.length - b.stock.length;
    });

  return {
    exactMatch: exactMatch && exactMatch.quantity >= quantityNeeded ? exactMatch : null,
    alternatives: alternatives.slice(0, 3) // Top 3 alternativas
  };
};

// Deduz estoque de um tamanho específico
export const deductStockByLength = async (
  productId: string,
  companyId: string,
  length: number,
  quantityToDeduct: number,
  userId: string 
): Promise<void> => {
  if (quantityToDeduct <= 0) return;

  await stockRepository.createMovement(companyId, userId, {
    product_id: productId,
    movement_type: 'saida', // Deducting stock is an 'exit'/outflow
    quantity: quantityToDeduct,
    length: length,
    reason: 'Venda/Orçamento'
  });
};
