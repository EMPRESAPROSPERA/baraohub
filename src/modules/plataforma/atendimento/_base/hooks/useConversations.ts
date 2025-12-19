/**
 * Hook principal para gerenciar conversas no sistema de atendimento
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEffect } from 'react';
import { useWhatsAppIntegration } from '@/integrations/evolution';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import type { ChatConversation } from '../types';

// Hook placeholder para useSellerAssignments
const useSellerAssignments = () => {
  return {
    myAssignment: null,
    canSeeAllInstances: true,
    getMyInstances: () => []
  };
};

/**
 * Hook principal para buscar e gerenciar conversas
 */
export function useConversations() {
  const queryClient = useQueryClient();
  const { integrations } = useWhatsAppIntegration();
  const { myAssignment, canSeeAllInstances, getMyInstances } = useSellerAssignments();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  // Determinar quais instâncias o usuário pode ver
  const allInstances = integrations?.map(i => i.instance_name) || [];
  const connectedInstances = integrations?.filter(i => i.is_connected).map(i => i.instance_name) || [];

  const applyCompanyFilter = (queryBuilder: any) => {
    if (!companyId) return queryBuilder;
    // Prefer hub_company_id; fallback to legacy company_id only when hub_company_id is null.
    // The migration added hub_company_id to the table.
    const filter = `hub_company_id.eq.${companyId},and(hub_company_id.is.null,company_id.eq.${companyId})`;
    console.log('[useConversations] Applying company filter:', filter);
    return queryBuilder.or(filter);
  };

  const query = useQuery({
    queryKey: ['conversations-grouped', companyId, allInstances, connectedInstances],
    queryFn: async () => {
      console.log('🔍 [useConversations] ========== INÍCIO DA BUSCA ==========');
      console.log('🔍 [useConversations] Buscando conversas para empresa:', companyId);
      console.log('🔍 [useConversations] CompanyData completa:', companyData);
      console.log('📋 [useConversations] Instâncias disponíveis:', allInstances);
      
      if (!companyId && !companyData?.role) {
        console.warn('⚠️ [useConversations] companyId e role são null/undefined! Query retornará vazio.');
        return [];
      }
      
      if (!companyId) {
        console.log('ℹ️ [useConversations] companyId é null, mas usuário tem role:', companyData?.role, '. Buscando sem filtro de empresa (RLS cuidará do acesso).');
      }
      
      // Carregar apenas 50 conversas inicialmente
      const limit = 50;
      
      let queryBuilder = supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('*');

      console.log('🔍 [useConversations] Applying company filter (hub_company_id + legacy fallback)');
      queryBuilder = applyCompanyFilter(queryBuilder)
        .order('last_message_at', { ascending: false })
        .limit(limit);
      
      console.log('🔍 [useConversations] Executando query...');
      const { data, error } = await queryBuilder;

      if (error) {
        console.error('❌ [useConversations] Erro ao buscar conversas:', error);
        console.error('❌ [useConversations] Detalhes do erro:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        throw error;
      }

      console.log(`✅ [useConversations] Dados recebidos: ${data?.length || 0} conversas`);
      
      // Debug: verificar hub_company_id das conversas retornadas
      if (data && data.length > 0) {
        const companyIds = [...new Set(data.map((conv: any) => conv.hub_company_id))];
        console.log('🔍 [useConversations] hub_company_id encontrados nas conversas:', companyIds);
        console.log('🔍 [useConversations] Esperado:', companyId);
        
        // Verificar se há conversas com hub_company_id diferente
        const wrongCompany = data.filter((conv: any) => conv.hub_company_id && conv.hub_company_id !== companyId);
        if (wrongCompany.length > 0) {
          console.warn('⚠️ [useConversations] ATENÇÃO: Encontradas conversas com hub_company_id diferente!', {
            esperado: companyId,
            encontrados: wrongCompany.map((c: any) => ({ id: c.id, hub_company_id: c.hub_company_id }))
          });
        }
      } else {
        console.warn('⚠️ [useConversations] Nenhuma conversa retornada para empresa:', companyId);
        console.warn('⚠️ [useConversations] Check hub_company_id and legacy company_id for:', companyId);
      }
      
      if (data && data.length > 0) {
        console.log('📋 [useConversations] Primeira conversa (amostra):', data[0]);
        console.log('📋 [useConversations] Campos da primeira conversa:', Object.keys(data[0]));
      }
      
      // Filtrar por instâncias no código (se necessário)
      let filteredData = data || [];
      if (allInstances.length > 0 && filteredData.length > 0) {
        filteredData = filteredData.filter((conv: any) => {
          const instanceName = conv.wa_instance_name || conv.whatsapp_instance_name;
          return !instanceName || allInstances.includes(instanceName);
        });
        console.log('🔍 [useConversations] Conversas após filtro de instâncias:', filteredData.length);
      }
      
      // Ordenar conversas por data da última mensagem ou criação
      const sortedData = filteredData.sort((a: any, b: any) => {
        const dateA = new Date(a.conv_last_message_at || a.last_message_at || a.conv_created_at || a.created_at || 0).getTime();
        const dateB = new Date(b.conv_last_message_at || b.last_message_at || b.conv_created_at || b.created_at || 0).getTime();
        return dateB - dateA;
      });

      console.log('✅ [useConversations] ========== FIM DA BUSCA ==========');
      return sortedData as unknown as ChatConversation[];
    },
    enabled: !!companyId || (!!companyData?.role && (companyData.role === 'superadmin' || companyData.role === 'admin')),
    // Refetch quando companyId mudar
    refetchOnMount: true,
    refetchOnWindowFocus: false,
  });

  /**
   * Carregar mais conversas
   */
  const loadMore = async () => {
    const isAdmin = companyData?.role === 'superadmin' || companyData?.role === 'admin';
    if (!companyId && !isAdmin) return 0;

    const currentConversations = queryClient.getQueryData<ChatConversation[]>(
      ['conversations-grouped', companyId, allInstances, connectedInstances]
    ) || [];

    const limit = 50;
    const offset = currentConversations.length;

    console.log(`📥 [useConversations] Carregando mais conversas: offset=${offset}, limit=${limit}, atual=${currentConversations.length}`);

    let queryBuilder = supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('*');
    queryBuilder = applyCompanyFilter(queryBuilder)
      .order('last_message_at', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data, error } = await queryBuilder;

    if (error) {
      console.error('❌ [useConversations] Erro ao carregar mais conversas:', error);
      return 0;
    }

    if (data && data.length > 0) {
      // Filtrar por instâncias
      let filteredData = data;
      if (allInstances.length > 0) {
        filteredData = filteredData.filter((conv: any) => {
          const instanceName = conv.wa_instance_name || conv.whatsapp_instance_name;
          return !instanceName || allInstances.includes(instanceName);
        });
      }

      // Adicionar novas conversas ao cache
      const updatedConversations = queryClient.setQueryData<ChatConversation[]>(
        ['conversations-grouped', companyId, allInstances, connectedInstances],
        (oldConversations = []) => {
          // Combinar e remover duplicatas
          const combined = [...oldConversations, ...filteredData];
          const unique = combined.filter((conv, index, self) =>
            index === self.findIndex(c => c.id === conv.id)
          );
          
          // Reordenar por data
          const sorted = unique.sort((a: any, b: any) => {
            const dateA = new Date(a.conv_last_message_at || a.last_message_at || a.conv_created_at || a.created_at || 0).getTime();
            const dateB = new Date(b.conv_last_message_at || b.last_message_at || b.conv_created_at || b.created_at || 0).getTime();
            return dateB - dateA;
          }) as ChatConversation[];
          
          console.log(`✅ [useConversations] Cache atualizado: ${oldConversations.length} → ${sorted.length} conversas`);
          return sorted;
        }
      );

      // O React Query notifica automaticamente os componentes quando setQueryData é chamado
      console.log(`✅ [useConversations] Mais ${filteredData.length} conversas carregadas (total: ${updatedConversations?.length || 0})`);
      return filteredData.length;
    }

    console.log('⚠️ [useConversations] Nenhuma conversa adicional encontrada');
    return 0;
  };

  /**
   * Verificar se há mais conversas para carregar
   */
  const hasMore = async (): Promise<boolean> => {
    const isAdmin = companyData?.role === 'superadmin' || companyData?.role === 'admin';
    if (!companyId && !isAdmin) return false;

    const currentConversations = queryClient.getQueryData<ChatConversation[]>(
      ['conversations-grouped', companyId, allInstances, connectedInstances]
    ) || [];

    const currentCount = currentConversations.length;
    console.log(`🔍 [useConversations] Verificando se há mais conversas: atual=${currentCount}`);

    // Se carregou menos que 50, provavelmente não há mais
    if (currentCount < 50) {
      console.log('⚠️ [useConversations] Menos de 50 conversas, não há mais');
      return false;
    }

    // Verificar se há mais tentando carregar uma conversa além do limite atual
    const offset = currentCount;

    // Tentar carregar apenas 1 item na posição do offset para verificar se existe
    let queryBuilder = supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('id');
    queryBuilder = applyCompanyFilter(queryBuilder)
      .order('last_message_at', { ascending: false })
      .range(offset, offset)
      .limit(1);

    const { data, error } = await queryBuilder;

    if (error) {
      console.error('❌ [useConversations] Erro ao verificar se há mais conversas:', error);
      return false;
    }

    const hasMoreConversations = (data?.length || 0) > 0;
    
    console.log(`📊 [useConversations] Verificação: offset=${offset}, encontrado=${data?.length || 0}, hasMore=${hasMoreConversations}`);
    
    return hasMoreConversations;
  };

  // Separar conversas por status
  const activeConversations = query.data?.filter(conv => {
    const status = conv.conv_status || conv.status;
    const isActive = (status === 'atribuida' || status === 'ativa' || status === 'assigned') && (conv.conv_assigned_to || conv.assigned_to);
    return isActive;
  }) || [];

  const queueConversations = query.data?.filter(conv => {
    const status = conv.conv_status || conv.status;
    // ✅ Status permitidos pela constraint: 'pending', 'active', 'resolved', 'archived'
    // Fila = status 'pending' (ou valores legados) E não atribuída
    const isInQueue = (status === 'pending' || status === 'active' || status === 'aberta' || status === 'aguardando' || status === 'open') && !(conv.conv_assigned_to || conv.assigned_to);
    return isInQueue;
  }) || [];

  // Real-time subscription para atualizar conversas automaticamente
  useEffect(() => {
    const isAdmin = companyData?.role === 'superadmin' || companyData?.role === 'admin';
    if (!companyId && !isAdmin) return;

    const subscriptionCompanyId = companyId || 'all';
    console.log('📡 [useConversations] Iniciando subscription para:', subscriptionCompanyId);

    const channel = supabase
      .channel(`conversations-realtime-${subscriptionCompanyId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'mod_comercial_atendimento_chat_conversations',
          filter: companyId ? `hub_company_id=eq.${companyId}` : undefined
        },
        (payload) => {
          console.log('🆕 [useConversations] Nova conversa criada:', payload.new);
          // Invalidar queries para forçar refetch
          queryClient.invalidateQueries({ queryKey: ['conversations-grouped', companyId] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'mod_comercial_atendimento_chat_conversations',
          filter: companyId ? `hub_company_id=eq.${companyId}` : undefined
        },
        (payload) => {
          console.log('🔄 [useConversations] Conversa atualizada:', payload.new);
          // Invalidar queries para forçar refetch
          queryClient.invalidateQueries({ queryKey: ['conversations-grouped', companyId] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'mod_comercial_atendimento_chat_conversations',
          filter: companyId ? `hub_company_id=eq.${companyId}` : undefined
        },
        (payload) => {
          console.log('🗑️ [useConversations] Conversa deletada:', payload.old);
          // Invalidar queries para forçar refetch
          queryClient.invalidateQueries({ queryKey: ['conversations-grouped', companyId] });
        }
      )
      .subscribe((status) => {
        console.log('📡 [useConversations] Subscription status:', status);
        if (status === 'SUBSCRIBED') {
          console.log('✅ [useConversations] Subscrição realtime ativa para:', subscriptionCompanyId);
        } else if (status === 'CHANNEL_ERROR') {
          console.error('❌ [useConversations] Erro na subscrição realtime');
        }
      });

    return () => {
      console.log('🔌 [useConversations] Removendo subscription para:', subscriptionCompanyId);
      supabase.removeChannel(channel);
    };
  }, [queryClient, companyId]);

  // Invalidar queries quando a empresa mudar
  useEffect(() => {
    console.log('🔄 [useConversations] useEffect empresa mudou:', {
      companyId,
      companyCode: companyData?.companyCode,
      hasCompanyId: !!companyId
    });
    
    if (companyId) {
      console.log('🔄 [useConversations] Empresa mudou, invalidando queries:', companyId);
      queryClient.invalidateQueries({ queryKey: ['conversations-grouped'] });
      // Forçar refetch imediato
      query.refetch();
    } else {
      console.warn('⚠️ [useConversations] companyId é null, não invalidando queries');
    }
  }, [companyId, companyData?.companyCode, queryClient, query]);

  return {
    ...query,
    data: query.data || [],
    activeConversations,
    queueConversations,
    refetch: query.refetch,
    loadMore,
    hasMore
  };
}

export default useConversations;
