import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface DofStockByProduct {
  product_id: string;
  product_name: string;
  sku: string;
  dof_lote_id: string;
  dof_number: string;
  color_tag: string;
  dof_entry_date: string;
  total_quantity: number;
  remaining_quantity: number;
  total_volume_m3: number;
  first_entry_date: string;
  last_entry_date: string;
  hub_company_id: string;
}

/**
 * Hook para buscar estoque de um produto agrupado por DOF
 * Usa a view v_stock_by_dof
 */
export function useDofStockByProduct(productId: string, companyId: string) {
  return useQuery<DofStockByProduct[]>({
    queryKey: ['v-stock-by-dof', companyId, productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_stock_by_dof')
        .select('*')
        .eq('product_id', productId)
        .eq('hub_company_id', companyId)
        .order('first_entry_date', { ascending: true }); // FIFO order

      if (error) {
        console.error('Erro ao buscar estoque por DOF:', error);
        throw error;
      }

      return data || [];
    },
    enabled: !!productId && !!companyId,
    staleTime: 30 * 1000, // 30 segundos
  });
}

/**
 * Hook para buscar todos os estoques DOF disponíveis (com remaining_quantity > 0)
 */
export function useDofStockAvailable(companyId: string) {
  return useQuery<DofStockByProduct[]>({
    queryKey: ['v-stock-by-dof', companyId, 'available'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_stock_by_dof')
        .select('*')
        .eq('hub_company_id', companyId)
        .gt('remaining_quantity', 0)
        .order('first_entry_date', { ascending: true });

      if (error) {
        console.error('Erro ao buscar estoque DOF disponível:', error);
        throw error;
      }

      return data || [];
    },
    enabled: !!companyId,
    staleTime: 30 * 1000,
  });
}


