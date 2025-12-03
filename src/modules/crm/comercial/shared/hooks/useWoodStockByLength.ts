import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface StockByLength {
  length: number;
  quantity: number;
}

export const useWoodStockByLength = (productId: string, companyId: string) => {
  return useQuery({
    queryKey: ['wood-stock-by-length', productId, companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mod_estoque_produto_comprimento')
        .select('*')
        .eq('product_id', productId)
        .eq('hub_company_id', companyId)
        .gt('quantity', 0)
        .order('length', { ascending: true });
      
      if (error) throw error;
      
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
  quantityToDeduct: number
): Promise<void> => {
  // Buscar estoque atual
  const { data: currentStock, error: fetchError } = await supabase
    .from('mod_estoque_produto_comprimento')
    .select('quantity')
    .eq('product_id', productId)
    .eq('hub_company_id', companyId)
    .eq('length', length)
    .single();

  if (fetchError) throw fetchError;

  const newQuantity = Math.max(0, (currentStock?.quantity || 0) - quantityToDeduct);

  // Atualizar estoque
  const { error: updateError } = await supabase
    .from('mod_estoque_produto_comprimento')
    .update({ quantity: newQuantity })
    .eq('product_id', productId)
    .eq('hub_company_id', companyId)
    .eq('length', length);

  if (updateError) throw updateError;

  // Recalcular e atualizar estoque total do produto
  const { data: allStock } = await supabase
    .from('mod_estoque_produto_comprimento')
    .select('quantity')
    .eq('product_id', productId)
    .eq('hub_company_id', companyId);

  const totalStock = allStock?.reduce((sum, s) => sum + s.quantity, 0) || 0;

  await supabase
    .from('mod_estoque_produto')
    .update({ stock_quantity: totalStock })
    .eq('id', productId);
};
