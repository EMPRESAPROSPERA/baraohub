import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { CreateDofLoteInput } from '../types/dof.types';

export function useUpdateDofLote(companyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<CreateDofLoteInput> }) => {
      const { data: updated, error } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .update({
          dof_number: data.dof_number,
          color_tag: data.color_tag,
          species_id: data.species_id,
          scientific_name: data.scientific_name,
          supplier_id: data.supplier_id || null,
          unit: data.unit,
          initial_quantity: data.initial_quantity,
          unit_price: data.unit_price,
          total_price: data.total_price,
          entry_date: data.entry_date,
          notes: data.notes || null,
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      toast.success('DOF atualizado com sucesso!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erro ao atualizar DOF');
    },
  });
}
