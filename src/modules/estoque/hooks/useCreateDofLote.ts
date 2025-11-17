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
          species_id: data.species_id,
          scientific_name: data.scientific_name,
          product_type: data.product_processing_type,
          supplier_id: data.supplier_id || null,
          unit: data.unit,
          initial_quantity: data.initial_quantity,
          current_quantity: data.initial_quantity,
          unit_price: data.unit_price,
          total_price: data.total_price,
          entry_date: data.entry_date,
          notes: data.notes || null,
          status: 'ativo',
        })
        .select()
        .single();

      if (error) throw error;

      // Upload de arquivos se fornecidos
      const fileUploads = [];
      
      if (data.dof_file_url) {
        fileUploads.push({
          dof_lote_id: newLote.id,
          file_type: 'dof',
          file_url: data.dof_file_url,
        });
      }
      
      if (data.nota_fiscal_url) {
        fileUploads.push({
          dof_lote_id: newLote.id,
          file_type: 'nota_fiscal',
          file_url: data.nota_fiscal_url,
        });
      }
      
      if (data.romaneio_url) {
        fileUploads.push({
          dof_lote_id: newLote.id,
          file_type: 'romaneio',
          file_url: data.romaneio_url,
        });
      }

      if (fileUploads.length > 0) {
        const { error: filesError } = await supabase
          .from('mod_erp_stock_dof_files')
          .insert(fileUploads);
        
        if (filesError) console.error('Erro ao salvar arquivos:', filesError);
      }

      if (error) throw error;
      return newLote;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes', companyId] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Carga DOF registrada com sucesso!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erro ao registrar carga DOF');
    },
  });
}
