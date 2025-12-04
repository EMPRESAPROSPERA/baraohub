import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

interface AssignParceiroVendedorParams {
  clienteId: string;
  parceiroVendedorId: string;
  parceiroVendedorNome: string;
  parceiroVendedorTipo: 'vendedor' | 'parceiro';
}

export const useAssignParceiroVendedor = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: AssignParceiroVendedorParams) => {
      if (!user) throw new Error('Usuário não autenticado');

      console.log('🔄 Atribuindo parceiro/vendedor ao cliente:', params);

      const { data, error } = await supabase
        .from('clientes_pos_venda')
        .update({
          parceiro_vendedor_id: params.parceiroVendedorId,
          parceiro_vendedor_nome: params.parceiroVendedorNome,
          parceiro_vendedor_tipo: params.parceiroVendedorTipo,
          updated_at: new Date().toISOString()
        })
        .eq('id', params.clienteId)
        .select()
        .single();

      if (error) {
        console.error('❌ Erro ao atribuir parceiro/vendedor:', error);
        throw error;
      }

      console.log('✅ Parceiro/vendedor atribuído com sucesso:', data);
      return data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['post-sale-clients'] });
      toast.success(
        `${variables.parceiroVendedorTipo === 'vendedor' ? 'Vendedor' : 'Parceiro'} "${variables.parceiroVendedorNome}" atribuído com sucesso!`
      );
    },
    onError: (error) => {
      console.error('❌ Erro ao atribuir parceiro/vendedor:', error);
      toast.error('Erro ao atribuir parceiro/vendedor');
    },
  });
};

export const useRemoveParceiroVendedor = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (clienteId: string) => {
      if (!user) throw new Error('Usuário não autenticado');

      console.log('🗑️ Removendo atribuição de parceiro/vendedor do cliente:', clienteId);

      const { data, error } = await supabase
        .from('clientes_pos_venda')
        .update({
          parceiro_vendedor_id: null,
          parceiro_vendedor_nome: null,
          parceiro_vendedor_tipo: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', clienteId)
        .select()
        .single();

      if (error) {
        console.error('❌ Erro ao remover atribuição:', error);
        throw error;
      }

      console.log('✅ Atribuição removida com sucesso:', data);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post-sale-clients'] });
      toast.success('Atribuição removida com sucesso!');
    },
    onError: (error) => {
      console.error('❌ Erro ao remover atribuição:', error);
      toast.error('Erro ao remover atribuição');
    },
  });
};