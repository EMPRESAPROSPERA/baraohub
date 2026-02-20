
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface DivergenceItem {
  id: string;
  product_id: string;
  cycle_id: string;
  expected_quantity: number;
  counted_quantity: number;
  status: 'pending' | 'adjusted' | 'ignored';
  notes?: string;
  product: {
    id: string;
    name: string;
    sku: string;
    unit_id: string; // Assuming we might want to show unit
  };
}

export const useInventoryDivergence = (companyId: string, cycleId?: string) => {
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['inventory-divergence-items', cycleId],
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
        .order('product(name)', { ascending: true });

      if (error) throw error;
      
      // Transform and sort if necessary
      return data as DivergenceItem[];
    },
    enabled: !!cycleId,
  });

  const exportToCSV = () => {
    if (!items.length) {
      toast.error("Sem dados para exportar.");
      return;
    }

    const headers = ['Produto', 'SKU', 'Saldo Esperado', 'Contagem', 'Divergência', 'Divergência %'];
    const rows = items.map(item => {
      const expected = item.expected_quantity || 0;
      const counted = item.counted_quantity || 0;
      const diff = counted - expected;
      const diffPercent = expected !== 0 ? ((diff / expected) * 100).toFixed(2) : '0.00';
      
      return [
        `"${item.product?.name || ''}"`, // Quote to handle commas
        item.product?.sku || '',
        expected,
        counted,
        diff,
        `${diffPercent}%`
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `divergencias_estoque_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return {
    items,
    isLoading,
    exportToCSV
  };
};
