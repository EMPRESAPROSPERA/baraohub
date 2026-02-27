import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface InventoryCountItem {
  id: string;
  cycle_id: string;
  product_id: string;
  expected_quantity: number;
  counted_quantity: number | null;
  variance: number | null;
  product?: {
    id: string;
    name: string;
    sku?: string;
    unit_of_measure?: string;
  };
}

export const useInventoryCount = (companyId: string, cycleId?: string) => {
  const queryClient = useQueryClient();

  // 1. Fetch Cycle Items
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['inventory-count-items', cycleId],
    queryFn: async () => {
      if (!cycleId) return [];
      
      const { data, error } = await supabase
        .from('inventory_count_items')
        .select(`
          *,
          product:product_id (
            id,
            name,
            sku
          )
        `)
        .eq('cycle_id', cycleId)
        .order('product(name)', { ascending: true }); // Order by product name if possible, else we sort in JS

      if (error) throw error;
      
      // Supabase join sorting can be tricky, let's ensure JS sort for consistent UX
      return (data as unknown[]).sort((a, b) => 
        (a.product?.name || '').localeCompare(b.product?.name || '')
      );
    },
    enabled: !!cycleId,
  });

  // 2. Update Counted Quantity
  const updateQuantity = useMutation({
    mutationFn: async (payload: { itemId: string; quantity: number | null }) => {
      const { itemId, quantity } = payload;
      
      const { data, error } = await supabase
        .from('inventory_count_items')
        .update({ 
          counted_quantity: quantity,
          updated_at: new Date().toISOString()
        })
        .eq('id', itemId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      // Optimistic update or invalidation
      queryClient.setQueryData(['inventory-count-items', cycleId], (old: unknown[]) => {
        return old?.map(item => item.id === data.id ? { ...item, ...data } : item) || [];
      });
      // Silent success needed for autosave feel, or small toast
      // toast.success('Salvo', { duration: 1000 });
    },
    onError: (error: unknown) => {
      toast.error('Erro ao salvar contagem: ' + error.message);
    }
  });

  return {
    items,
    isLoading,
    updateQuantity
  };
};
