import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { CreateDofLoteInput } from '../types/dof.types';

export function useCreateDofLote(companyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateDofLoteInput) => {
      // Verificar se DOF já existe
      const { data: existing } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .select('id')
        .eq('hub_company_id', companyId)
        .eq('dof_number', data.dof_number)
        .maybeSingle();

      if (existing) {
        throw new Error('Já existe uma carga com este número de DOF');
      }

      const { data: newLote, error } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .insert({
          hub_company_id: companyId,
          dof_number: data.dof_number,
          color_tag: data.color_tag,
          wood_species: data.wood_species || null,
          scientific_name: data.scientific_name || null,
          associated_product_type: data.associated_product_type || null,
          supplier_id: data.supplier_id || null,
          product_id: data.product_id || null,
          unit: data.unit,
          initial_quantity: data.initial_quantity,
          current_quantity: data.initial_quantity,
          unit_price: data.unit_price,
          total_price: data.total_price,
          entry_date: data.entry_date,
          dof_file_url: data.dof_file_url || null,
          notes: data.notes || null,
          status: 'ativo',
        })
        .select()
        .single();

      if (error) throw error;
      return newLote;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Carga DOF registrada com sucesso!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erro ao registrar carga DOF');
    },
  });
}
