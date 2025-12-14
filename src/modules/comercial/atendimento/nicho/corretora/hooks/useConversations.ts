/**
 * Hook para gerenciar conversas - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { ConversationService, ChatConversation } from '../services/conversationService';
import { useWhatsAppIntegration } from '@/integrations/evolution';

/**
 * Mapeia os dados da tabela do banco para a interface ChatConversation
 */
function mapConversationData(row: any): ChatConversation {
  return {
    id: row.id,
    client_name: row.contact_name || '',
    client_phone: row.contact_phone || '',
    client_email: null,
    conv_status: (row.status || 'pending') as ChatConversation['conv_status'],
    conv_assigned_to: row.assigned_to || null,
    conv_channel: 'whatsapp',
    conv_tags: row.tags || null,
    conv_last_message: row.last_message || null,
    conv_last_contact_at: row.last_message_at || row.created_at || new Date().toISOString(),
    conv_last_message_at: row.last_message_at || null,
    conv_owner_id: row.assigned_to || '',
    conv_created_at: row.created_at || new Date().toISOString(),
    conv_updated_at: row.updated_at || new Date().toISOString(),
    conv_is_waiting: (row.status === 'pending' || row.status === 'open') && !row.assigned_to,
    conv_priority: 0,
    conv_queue_position: null,
    conv_origin_number: row.contact_phone || null,
    client_id: null,
    crm_deal_id: row.negocio_id || null,
    wa_instance_name: null,
    wa_remote_jid: null,
    crm_moved: false,
    crm_moved_at: null,
    conv_type: 'direct',
    hub_company_id: row.hub_company_id,
    integration_id: row.instance_id || null,
    auto_assigned_seller_id: null,
    seller_tag: null,
  };
}

export const useConversations = () => {
  const queryClient = useQueryClient();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const { integrations } = useWhatsAppIntegration();

  // Determinar quais instâncias o usuário pode ver
  const allInstances = integrations?.map(i => i.instance_name) || [];
  const connectedInstances = integrations?.filter(i => i.is_connected).map(i => i.instance_name) || [];

  console.log('🔍 [useConversations] Empresa:', companyId);
  console.log('🔍 [useConversations] Todas as instâncias:', allInstances);
  console.log('🔍 [useConversations] Instâncias conectadas:', connectedInstances);

  /**
   * Query principal para buscar conversas no Supabase com paginação
   */
  const query = useQuery({
    queryKey: ['conversations-grouped', companyId, allInstances, connectedInstances],
    queryFn: async () => {
      console.log('🔍 [useConversations] Buscando conversas para empresa:', companyId);

      const limit = 50; // Carregar apenas 50 conversas inicialmente

      let query = supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('*')
        .order('last_message_at', { ascending: false })
        .limit(limit);

      // Aplicar filtro de empresa se disponível
      if (companyId) {
        query = query.eq('hub_company_id', companyId);
      }

      // Aplicar filtros baseados nas instâncias do WhatsApp
      // Nota: As instâncias são filtradas através do instance_id que referencia mod_comercial_atendimento_whatsapp_instances
      // Para filtrar por nome da instância, precisaríamos fazer um join, mas por enquanto vamos buscar todas as conversas da empresa
      // O filtro de instância pode ser feito no frontend se necessário
      if (allInstances.length > 0) {
        // Buscar IDs das instâncias pelo nome para filtrar corretamente
        // Por enquanto, vamos buscar todas as conversas da empresa e filtrar depois se necessário
        console.log('🔍 [useConversations] Instâncias disponíveis:', allInstances);
      }

      const { data, error } = await query;

      if (error) {
        console.error('❌ [useConversations] Erro ao buscar conversas:', error);
        throw error;
      }

      console.log(`✅ [useConversations] Dados recebidos: ${data?.length || 0} conversas`);
      
      // Mapear dados da tabela para a interface ChatConversation
      const mappedData = data?.map(mapConversationData) || [];

      // Ordenar conversas por data da última mensagem ou criação
      const sortedData = mappedData.sort((a, b) => {
        const dateA = new Date(a.conv_last_message_at || a.conv_created_at || 0).getTime();
        const dateB = new Date(b.conv_last_message_at || b.conv_created_at || 0).getTime();
        return dateB - dateA;
      });

      return sortedData;
    },
    enabled: !!companyId,
  });

  /**
   * Carregar mais conversas
   */
  const loadMore = async () => {
    if (!companyId) return;

    const currentConversations = queryClient.getQueryData<ChatConversation[]>(
      ['conversations-grouped', companyId, allInstances, connectedInstances]
    ) || [];

    const limit = 50;
    const offset = currentConversations.length;

    console.log(`📥 [useConversations] Carregando mais conversas: offset=${offset}, limit=${limit}`);

    let query = supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('*')
      .order('last_message_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (companyId) {
      query = query.eq('hub_company_id', companyId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('❌ [useConversations] Erro ao carregar mais conversas:', error);
      return;
    }

    if (data && data.length > 0) {
      const mappedData = data.map(mapConversationData);
      
      // Adicionar novas conversas ao cache
      queryClient.setQueryData<ChatConversation[]>(
        ['conversations-grouped', companyId, allInstances, connectedInstances],
        (oldConversations = []) => {
          // Combinar e remover duplicatas
          const combined = [...oldConversations, ...mappedData];
          const unique = combined.filter((conv, index, self) =>
            index === self.findIndex(c => c.id === conv.id)
          );
          
          // Reordenar por data
          return unique.sort((a, b) => {
            const dateA = new Date(a.conv_last_message_at || a.conv_created_at || 0).getTime();
            const dateB = new Date(b.conv_last_message_at || b.conv_created_at || 0).getTime();
            return dateB - dateA;
          });
        }
      );

      console.log(`✅ [useConversations] Mais ${mappedData.length} conversas carregadas`);
      return mappedData.length;
    }

    return 0;
  };

  /**
   * Verificar se há mais conversas para carregar
   */
  const hasMore = async (): Promise<boolean> => {
    if (!companyId) return false;

    const currentConversations = queryClient.getQueryData<ChatConversation[]>(
      ['conversations-grouped', companyId, allInstances, connectedInstances]
    ) || [];

    // Se carregou menos que 50, provavelmente não há mais
    if (currentConversations.length < 50) {
      return false;
    }

    // Se carregou exatamente 50, provavelmente há mais (heurística simples)
    // Verificar tentando buscar uma conversa além do limite atual
    const offset = currentConversations.length;

    let query = supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('id', { count: 'exact', head: false })
      .order('last_message_at', { ascending: false })
      .range(offset, offset);

    if (companyId) {
      query = query.eq('hub_company_id', companyId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('❌ [useConversations] Erro ao verificar se há mais conversas:', error);
      // Fallback: se carregou 50, assumir que pode haver mais
      return currentConversations.length === 50;
    }

    const hasMoreResult = (data?.length || 0) > 0;
    console.log(`🔍 [useConversations] Verificando se há mais: ${currentConversations.length} carregadas, há mais: ${hasMoreResult}`);
    return hasMoreResult;
  };

  /**
   * Separar conversas por status
   */
  const activeConversations = query.data?.filter(conv => {
    const isActive = (conv.conv_status === 'atribuida' || conv.conv_status === 'ativa' || conv.conv_status === 'assigned' || conv.conv_status === 'active') && conv.conv_assigned_to;
    return isActive;
  }) || [];

  const queueConversations = query.data?.filter(conv => {
    const isInQueue = (conv.conv_status === 'aberta' || conv.conv_status === 'aguardando' || conv.conv_status === 'open' || conv.conv_status === 'pending') && !conv.conv_assigned_to;
    return isInQueue;
  }) || [];

  const closedConversations = query.data?.filter(conv => {
    return conv.conv_status === 'fechada' || conv.conv_status === 'finalizada' || conv.conv_status === 'closed' || conv.conv_status === 'resolved' || conv.conv_status === 'archived';
  }) || [];

  console.log('📊 [useConversations] Distribuição:');
  console.log('   - Total:', query.data?.length || 0);
  console.log('   - Ativas:', activeConversations.length);
  console.log('   - Fila:', queueConversations.length); 
  console.log('   - Fechadas:', closedConversations.length);

  /**
   * Real-time subscriptions para conversas
   */
  useEffect(() => {
    if (!companyId) return;

    console.log('📡 [useConversations] Iniciando subscription para empresa:', companyId);

    const channel = supabase
      .channel(`conversations-realtime-${companyId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'mod_comercial_atendimento_chat_conversations',
          filter: `hub_company_id=eq.${companyId}`
        },
        (payload) => {
          console.log('🆕 [useConversations] Nova conversa criada:', payload.new);
          
          // Atualizar cache diretamente com nova conversa
          queryClient.setQueryData<ChatConversation[]>(
            ['conversations-grouped', companyId, allInstances, connectedInstances],
            (oldConversations = []) => {
              const newConversation = mapConversationData(payload.new);
              
              // Verificar se já existe (evitar duplicatas)
              if (oldConversations.find(c => c.id === newConversation.id)) {
                console.log('⚠️ [useConversations] Conversa já existe no cache, ignorando duplicata:', newConversation.id);
                return oldConversations;
              }
              
              // Adicionar no início (conversas mais recentes primeiro)
              const updated = [newConversation, ...oldConversations];
              
              // Reordenar por data da última mensagem (mais recentes primeiro)
              return updated.sort((a, b) => {
                const dateA = new Date(a.conv_last_message_at || a.conv_created_at || 0).getTime();
                const dateB = new Date(b.conv_last_message_at || b.conv_created_at || 0).getTime();
                return dateB - dateA;
              });
            }
          );
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'mod_comercial_atendimento_chat_conversations',
          filter: `hub_company_id=eq.${companyId}`
        },
        (payload) => {
          console.log('🔄 [useConversations] Conversa atualizada:', payload.new);
          
          // Atualizar conversa diretamente no cache
          queryClient.setQueryData<ChatConversation[]>(
            ['conversations-grouped', companyId, allInstances, connectedInstances],
            (oldConversations = []) => {
              const updatedConversation = mapConversationData(payload.new);
              
              // Atualizar conversa existente ou adicionar se não existir
              const index = oldConversations.findIndex(c => c.id === updatedConversation.id);
              if (index >= 0) {
                const updated = [...oldConversations];
                updated[index] = updatedConversation;
                
                // Reordenar por data da última mensagem (mais recentes primeiro)
                return updated.sort((a, b) => {
                  const dateA = new Date(a.conv_last_message_at || a.conv_created_at || 0).getTime();
                  const dateB = new Date(b.conv_last_message_at || b.conv_created_at || 0).getTime();
                  return dateB - dateA;
                });
              } else {
                // Se não existir, adicionar no início e reordenar
                const updated = [updatedConversation, ...oldConversations];
                return updated.sort((a, b) => {
                  const dateA = new Date(a.conv_last_message_at || a.conv_created_at || 0).getTime();
                  const dateB = new Date(b.conv_last_message_at || b.conv_created_at || 0).getTime();
                  return dateB - dateA;
                });
              }
            }
          );

          // Também invalidar queries genéricas de conversas para garantir consistência
          queryClient.invalidateQueries({ 
            queryKey: ['conversations'] 
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'mod_comercial_atendimento_chat_conversations',
          filter: `hub_company_id=eq.${companyId}`
        },
        (payload) => {
          console.log('🗑️ [useConversations] Conversa deletada:', payload.old);
          
          // Remover conversa do cache diretamente
          queryClient.setQueryData<ChatConversation[]>(
            ['conversations-grouped', companyId, allInstances, connectedInstances],
            (oldConversations = []) => {
              return oldConversations.filter(c => c.id !== payload.old.id);
            }
          );
        }
      )
      .subscribe((status) => {
        console.log('📡 [useConversations] Status subscription:', status);
        if (status === 'SUBSCRIBED') {
          console.log('✅ [useConversations] Subscription ativa para empresa:', companyId);
        } else if (status === 'CHANNEL_ERROR') {
          console.error('❌ [useConversations] Erro na subscription:', companyId);
        } else if (status === 'TIMED_OUT') {
          console.warn('⏱️ [useConversations] Subscription timeout, tentando reconectar...');
        } else if (status === 'CLOSED') {
          console.log('🔌 [useConversations] Subscription fechada para empresa:', companyId);
        }
      });

    return () => {
      console.log('🔌 [useConversations] Removendo subscription para empresa:', companyId);
      supabase.removeChannel(channel);
    };
  }, [companyId, queryClient, allInstances, connectedInstances]);

  return {
    ...query,
    data: query.data || [],
    activeConversations,
    queueConversations,
    closedConversations,
    loadMore,
    hasMore
  };
};

