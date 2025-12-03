import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface ProcessDofSaidaInput {
  product_id: string;
  quantity: number;
  exit_type: 'venda' | 'transferencia' | 'ajuste' | 'perda' | 'producao';
  exit_date: Date;
  notes?: string;
  manual_carga_ids?: string[]; // Para alocação manual
  movement_id?: string; // Referência à movimentação de estoque
}

export interface DofSaidaResult {
  saida_id: string;
  carga_id: string;
  quantity_allocated: number;
}

export function useProcessDofSaida(companyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: ProcessDofSaidaInput): Promise<DofSaidaResult[]> => {
      const { data: user } = await supabase.auth.getUser();
      
      if (!user?.user?.id) {
        throw new Error('Usuário não autenticado');
      }

      // Chamar função PostgreSQL fn_process_dof_saida
      const { data, error } = await supabase.rpc('fn_process_dof_saida', {
        p_product_id: input.product_id,
        p_quantity: input.quantity,
        p_exit_type: input.exit_type,
        p_exit_date: input.exit_date.toISOString().split('T')[0], // Converter para DATE
        p_hub_company_id: companyId,
        p_created_by: user.user.id,
        p_notes: input.notes || null,
        p_manual_carga_ids: input.manual_carga_ids || null,
        p_movement_id: input.movement_id || null,
      });

      if (error) {
        console.error('Erro ao processar saída DOF:', error);
        throw new Error(error.message || 'Erro ao processar saída DOF');
      }

      return data as DofSaidaResult[];
    },
    onSuccess: (data, variables) => {
      // Invalidar queries relevantes
      queryClient.invalidateQueries({ queryKey: ['dof-cargas', companyId] });
      queryClient.invalidateQueries({ queryKey: ['dof-saidas', companyId] });
      queryClient.invalidateQueries({ queryKey: ['v-stock-by-dof', companyId] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });

      const totalAllocated = data.length;
      const isManual = variables.manual_carga_ids && variables.manual_carga_ids.length > 0;

      toast.success(
        `Saída processada com sucesso! ${totalAllocated} alocação(ões) ${isManual ? 'manual(is)' : 'automática(s) (FIFO)'}.`
      );
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erro ao processar saída DOF');
    },
  });
}


