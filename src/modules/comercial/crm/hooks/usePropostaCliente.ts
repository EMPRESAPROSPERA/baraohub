import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useEffect } from 'react';
import { PropostaClienteData } from '../types/PropostaClienteData';

// Hook para buscar todas as propostas do usuário
export const usePropostaCliente = () => {
  const queryClient = useQueryClient();
  
  // Configurar escuta de realtime para updates automáticos
  useEffect(() => {
    const channel = supabase
      .channel('propostas_novas')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'dados_proposta_cliente'
        },
        (payload) => {
          console.log('Nova proposta inserida:', payload);
          // Invalidar queries para refetch automático
          queryClient.invalidateQueries({ queryKey: ['propostas-cliente'] });
          
          toast.success('Nova proposta cadastrada!', {
            description: `${payload.new.tipo_pessoa === 'fisica' ? 'Pessoa Física' : 'Pessoa Jurídica'} adicionada`
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return useQuery({
    queryKey: ['propostas-cliente'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('dados_proposta_cliente')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Erro ao buscar propostas:', error);
        throw error;
      }
      
      return data || [];
    },
  });
};

// Hook para criar nova proposta
export const useCreatePropostaCliente = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (propostaData: Partial<PropostaClienteData>) => {
      // Obter ID do usuário atual
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) {
        throw new Error('Usuário não autenticado');
      }

      // Garantir que tipo_pessoa seja obrigatório
      if (!propostaData.tipo_pessoa) {
        throw new Error('Tipo de pessoa é obrigatório');
      }

      const dataToInsert = {
        ...propostaData,
        user_id: user.user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('dados_proposta_cliente')
        .insert(dataToInsert as any)
        .select()
        .single();

      if (error) {
        console.error('Erro ao criar proposta:', error);
        throw error;
      }

      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['propostas-cliente'] });
      const tipo = data.tipo_pessoa === 'fisica' ? 'Pessoa Física' : 'Pessoa Jurídica';
      toast.success(`Proposta para ${tipo} criada com sucesso!`);
    },
    onError: (error: any) => {
      console.error('Erro ao criar proposta:', error);
      toast.error('Erro ao criar proposta. Tente novamente.');
    },
  });
};

// Hook para atualizar proposta existente
export const useUpdatePropostaCliente = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<PropostaClienteData> }) => {
      const { data: result, error } = await supabase
        .from('dados_proposta_cliente')
        .update({
          ...data,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Erro ao atualizar proposta:', error);
        throw error;
      }

      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['propostas-cliente'] });
      toast.success('Proposta atualizada com sucesso!');
    },
    onError: (error: any) => {
      console.error('Erro ao atualizar proposta:', error);
      toast.error('Erro ao atualizar proposta. Tente novamente.');
    },
  });
};

// Hook para deletar proposta
export const useDeletePropostaCliente = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('dados_proposta_cliente')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Erro ao deletar proposta:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['propostas-cliente'] });
      toast.success('Proposta removida com sucesso!');
    },
    onError: (error: any) => {
      console.error('Erro ao deletar proposta:', error);
      toast.error('Erro ao remover proposta. Tente novamente.');
    },
  });
};