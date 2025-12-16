import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export function useDeleteDofLote(companyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      // 1. Limpar campos dof_lote_id, dof_number e dof_color_tag dos produtos vinculados
      // (dof_lote_id será limpo automaticamente por SET NULL, mas dof_number e dof_color_tag precisam ser limpos manualmente)
      const { error: productUpdateError } = await supabase
        .from('mod_estoque_produto')
        .update({
          dof_lote_id: null,
          dof_number: null,
          dof_color_tag: null,
        })
        .eq('dof_lote_id', id)
        .eq('hub_company_id', companyId);

      if (productUpdateError) {
        console.error('[useDeleteDofLote] ❌ Erro ao limpar vínculos de produtos:', productUpdateError);
        // Não bloquear exclusão por causa disso, mas logar o erro
      }

      // 2. Excluir o DOF (isso vai excluir em cascata:
      //    - mod_erp_stock_dof_cargas (CASCADE)
      //    - mod_erp_stock_dof_files (CASCADE)
      //    - mod_erp_stock_dof_saidas (CASCADE através de cargas)
      //    E vai limpar (SET NULL):
      //    - mod_estoque_produto.dof_lote_id (já limpo acima, mas SET NULL garante)
      //    - mod_estoque_produto_movimentacoes.dof_carga_id (SET NULL)
      //    - mod_comercial_orcamentos_itens.dof_lote_id (SET NULL)
      //    - mod_logistica_entregas.dof_lote_id (SET NULL)
      //    - mod_producao_ordens.dof_lote_id (SET NULL)
      const { error } = await supabase
        .from('mod_erp_stock_dof_lotes')
        .delete()
        .eq('id', id)
        .eq('hub_company_id', companyId);

      if (error) {
        console.error('[useDeleteDofLote] ❌ Erro ao excluir DOF:', error);
        throw error;
      }

      console.log('[useDeleteDofLote] ✅ DOF excluído com sucesso:', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      toast.success('DOF excluído com sucesso!');
    },
    onError: (error: Error) => {
      console.error('[useDeleteDofLote] ❌ Erro ao excluir DOF:', error);
      toast.error(error.message || 'Erro ao excluir DOF');
    },
  });
}
