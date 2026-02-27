import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { useIsAdmin } from '@/core/modules/users/hooks/useUserPermissions';
import { toast } from 'sonner';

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
  const isAdmin = useIsAdmin();

  return useQuery({
    queryKey: ['post-sale-clients', user?.id, filters, isAdmin],
    queryFn: async (): Promise<PostSaleClient[]> => {
      if (!user) throw new Error('User not authenticated');

      console.log('🚀 Iniciando busca de clientes pós-venda...');
      console.log('🔑 USER ID:', user.id);
      console.log('👑 IS ADMIN:', isAdmin);

      // Query base com join para pegar informações do parceiro/vendedor
      let query = supabase
        .from('clientes_pos_venda')
        .select(`
          *,
          parceiro_vendedor:profiles!parceiro_vendedor_id(
            id,
            first_name,
            last_name,
            role
          )
        `)
        .range(0, 49999); // FORÇA BUSCA ATÉ 50.000 REGISTROS

      // Se não for admin, filtrar apenas pelos clientes do usuário
      if (!isAdmin) {
        console.log('👤 Usuário comum - filtrando por user_id');
        query = query.eq('user_id', user.id);
      } else {
        console.log('👑 Admin - buscando TODOS os clientes');
      }

      // Aplicar filtros se existirem
      if (filters?.produto) {
        console.log('🔧 Aplicando filtro produto:', filters.produto);
        query = query.eq('produto', filters.produto);
      }
      if (filters?.situacao_atual) {
        console.log('🔧 Aplicando filtro situacao_atual:', filters.situacao_atual);
        query = query.eq('situacao_atual', filters.situacao_atual);
      }
      if (filters?.pessoa) {
        console.log('🔧 Aplicando filtro pessoa:', filters.pessoa);
        query = query.ilike('pessoa', `%${filters.pessoa}%`);
      }
      if (filters?.grupo) {
        console.log('🔧 Aplicando filtro grupo:', filters.grupo);
        query = query.ilike('grupo', `%${filters.grupo}%`);
      }
      if (filters?.credito_min !== undefined) {
        console.log('🔧 Aplicando filtro credito_min:', filters.credito_min);
        query = query.gte('credito', filters.credito_min);
      }
      if (filters?.credito_max !== undefined) {
        console.log('🔧 Aplicando filtro credito_max:', filters.credito_max);
        query = query.lte('credito', filters.credito_max);
      }
      if (filters?.parcelas_atraso) {
        console.log('🔧 Aplicando filtro parcelas_atraso > 0');
        query = query.gt('parcelas_atraso', 0);
      }

      // Executar query com range forçado para todos os registros
      console.log('📡 Executando query com range(0, 49999) para carregar TODOS os registros...');
      const { data, error, count } = await query.order('created_at', { ascending: false });

      if (error) {
        console.error('❌ ERRO CRÍTICO na query:', error);
        console.error('📋 Detalhes completos do erro:', JSON.stringify(error, null, 2));
        throw error;
      }
      
      console.log('🎉 SUCESSO! Dados carregados com range forçado:');
      console.log('📊 Total de registros retornados:', data?.length || 0);
      console.log('📊 Count retornado pelo Supabase:', count);
      console.log('🎯 META: Carregar todos os 1092 clientes');
      console.log('✅ STATUS:', (data?.length === 1092) ? 'TODOS OS CLIENTES CARREGADOS!' : `FALTANDO ${1092 - (data?.length || 0)} CLIENTES`);
      
      // Análise detalhada dos dados carregados
      if (data && data.length > 0) {
        console.log('🔍 Primeiros 3 registros:', data.slice(0, 3));
        
        // Contagem por situação atual
        const situacaoCount = data.reduce((acc, client) => {
          const situacao = client.situacao_atual || 'undefined';
          acc[situacao] = (acc[situacao] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        
        console.log('📈 DISTRIBUIÇÃO POR SITUAÇÃO ATUAL:', situacaoCount);
        
        // Contadores para a UI
        const normal = data.filter(c => c.situacao_atual === 'Normal').length;
        const cancelada = data.filter(c => c.situacao_atual === 'Cancelada').length;
        const emRisco = data.filter(c => 
          c.situacao_atual === 'Normal' && c.parcelas_atraso && c.parcelas_atraso > 0
        ).length;
        
        console.log('🎯 CONTADORES DEFINITIVOS PARA A UI:');
        console.log('✅ Normal (Ativo):', normal);
        console.log('❌ Cancelada (Perdido):', cancelada);
        console.log('⚠️ Em Risco (Normal + Atraso > 0):', emRisco);
        console.log('📊 Total geral:', data.length);
        console.log('🔍 Validação matemática:', normal + cancelada, '=', data.length, '?', normal + cancelada === data.length ? '✅' : '❌');
      } else {
        console.warn('⚠️ AVISO: Nenhum dado retornado pela query!');
      }
      
      return (data || []) as PostSaleClient[];
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 5, // Cache por 5 minutos
    retry: 3, // Tentar até 3 vezes em caso de erro
    refetchOnWindowFocus: false, // Evitar refetch desnecessário
  });
};

export const usePostSaleEvents = (clienteId?: string) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['post-sale-events', clienteId, user?.id],
    queryFn: async (): Promise<PostSaleEvent[]> => {
      if (!user || !clienteId) throw new Error('User not authenticated or client not specified');

      const { data, error } = await supabase
        .from('eventos_pos_venda')
        .select('*')
        .eq('cliente_id', clienteId)
        .order('data_evento', { ascending: false });

      if (error) throw error;
      return (data || []) as PostSaleEvent[];
    },
    enabled: !!user && !!clienteId,
  });
};

export const useCreatePostSaleClient = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (clientData: Omit<PostSaleClient, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('clientes_pos_venda')
        .insert({
          ...clientData,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post-sale-clients'] });
      toast.success('Cliente criado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar cliente:', error);
      toast.error('Erro ao criar cliente');
    },
  });
};

export const useCreatePostSaleEvent = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (eventData: Omit<PostSaleEvent, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('eventos_pos_venda')
        .insert({
          ...eventData,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post-sale-events'] });
      queryClient.invalidateQueries({ queryKey: ['post-sale-clients'] });
      toast.success('Evento criado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar evento:', error);
      toast.error('Erro ao criar evento');
    },
  });
};
