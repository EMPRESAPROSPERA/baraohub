import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";

export interface StockByLength {
  length: number;
  quantity: number;
}

export const useWoodStockByLength = (productId: string, companyId: string) => {
  return useQuery({
    queryKey: ['wood-stock-by-length', productId, companyId],
    queryFn: async () => {
      const data = await stockRepository.getBalancesByLength(companyId, productId);
      
      return data.map(d => ({
        length: parseFloat(d.length.toString()),
        quantity: d.quantity
      })) as StockByLength[];
    },
    enabled: !!productId && !!companyId
  });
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
