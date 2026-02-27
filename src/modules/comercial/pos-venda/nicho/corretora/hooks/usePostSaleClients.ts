/**
 * Hook para clientes pós-venda - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

export interface PostSaleClient {
  id: string;
  user_id: string;
  pessoa: string;
  produto: 'AUT' | 'IMV' | 'PES' | 'Seguro' | 'Plano de Saúde';
  telefone?: string;
  email?: string;
  cpf_cnpj?: string;
  cota?: string;
  grupo?: string;
  situacao_atual?: string;
  situacao_cobranca?: string;
  credito?: number;
  parcelas_pagas?: number;
  parcelas_atraso?: number;
  data_venda?: string;
  contratos?: string;
  parceiro_vendedor_id?: string;
  parceiro_vendedor_nome?: string;
  parceiro_vendedor_tipo?: 'vendedor' | 'parceiro';
  hub_company_id?: string;
  created_at: string;
  updated_at: string;
}

export interface PostSaleEvent {
  id: string;
  user_id: string;
  cliente_id: string;
  tipo_evento: 'Contato' | 'Reunião' | 'Follow-up' | 'Venda' | 'Cancelamento' | 'Outros';
  titulo: string;
  descricao?: string;
  data_evento: string;
  proximo_contato?: string;
  proxima_acao?: string;
  status: 'Pendente' | 'Em andamento' | 'Concluído' | 'Cancelado';
  hub_company_id?: string;
  created_at: string;
  updated_at: string;
}

export interface ClientFilters {
  produto?: string;
  situacao_atual?: string;
  pessoa?: string;
  grupo?: string;
  credito_min?: number;
  credito_max?: number;
  parcelas_atraso?: boolean;
}

export const usePostSaleClients = (filters?: ClientFilters) => {
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['post-sale-clients', companyId, user?.id, filters],
    queryFn: async (): Promise<PostSaleClient[]> => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      let query = supabase
        .from('clientes_pos_venda')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      // Aplicar filtros se existirem
      if (filters?.produto) {
        query = query.eq('produto', filters.produto);
      }
      if (filters?.situacao_atual) {
        query = query.eq('situacao_atual', filters.situacao_atual);
      }
      if (filters?.pessoa) {
        query = query.ilike('pessoa', `%${filters.pessoa}%`);
      }
      if (filters?.grupo) {
        query = query.ilike('grupo', `%${filters.grupo}%`);
      }
      if (filters?.credito_min !== undefined) {
        query = query.gte('credito', filters.credito_min);
      }
      if (filters?.credito_max !== undefined) {
        query = query.lte('credito', filters.credito_max);
      }
      if (filters?.parcelas_atraso) {
        query = query.gt('parcelas_atraso', 0);
      }

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as PostSaleClient[];
    },
    enabled: !!user && !!companyId,
  });
};

export const usePostSaleEvents = (clienteId?: string) => {
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['post-sale-events', companyId, clienteId, user?.id],
    queryFn: async (): Promise<PostSaleEvent[]> => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      let query = supabase
        .from('post_sale_events')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('data_evento', { ascending: false });

      if (clienteId) {
        query = query.eq('cliente_id', clienteId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as PostSaleEvent[];
    },
    enabled: !!user && !!companyId,
  });
};

export const useCreatePostSaleEvent = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async (eventData: Omit<PostSaleEvent, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const { data, error } = await supabase
        .from('post_sale_events')
        .insert({
          ...eventData,
          user_id: user.id,
          hub_company_id: companyId,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post-sale-events'] });
      toast({
        title: "Sucesso",
        description: "Evento criado com sucesso!",
      });
    },
    onError: (error) => {
      console.error('Erro ao criar evento:', error);
      toast({
        title: "Erro",
        description: "Erro ao criar evento",
        variant: "destructive",
      });
    },
  });
};

export const useUpdatePostSaleClient = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (update: Partial<PostSaleClient> & { id: string }) => {
      const { id, ...updates } = update;
      const { data, error } = await supabase
        .from('clientes_pos_venda')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post-sale-clients'] });
      toast({
        title: "Sucesso",
        description: "Cliente atualizado com sucesso!",
      });
    },
    onError: (error) => {
      console.error('Erro ao atualizar cliente:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar cliente",
        variant: "destructive",
      });
    },
  });
};

