/**
 * Este arquivo contém hooks personalizados para gerenciar conversas, mensagens e canais de comunicação
 * no sistema de atendimento ao cliente. Ele utiliza o React Query para gerenciamento de estado assíncrono
 * e o Supabase como backend para operações de banco de dados em tempo real.
 */

// Hook principal para gerenciar conversas
/**
 * useConversations
 * 
 * Este hook é responsável por buscar, filtrar e gerenciar conversas no sistema.
 * Ele utiliza o React Query para realizar consultas assíncronas ao banco de dados Supabase
 * e inclui suporte a atualizações em tempo real via canais do Supabase.
 * 
 * Funcionalidades principais:
 * - Busca de conversas com filtros baseados em instâncias do WhatsApp.
 * - Separação de conversas por status (ativas, na fila, fechadas).
 * - Suporte a atualizações em tempo real para manter os dados sincronizados.
 * - Logs detalhados para depuração e análise de dados.
 * 
 * Retorno:
 * - Dados das conversas agrupados por status.
 * - Métodos e estados do React Query para controle de carregamento e erros.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useEffect } from 'react';
import { useWhatsAppIntegration } from '@/integrations/evolution';
import { useSellerAssignments } from './useSellerAssignments';

export interface ChatConversation {
  id: string;
  client_name: string;
  client_phone: string;
  client_email: string | null;
  status: 'open' | 'pending' | 'assigned' | 'closed' | 'archived' | 'aberta' | 'aguardando' | 'atribuida' | 'ativa' | 'fechada' | 'finalizada' | 'direcionada_crm';
  assigned_to: string | null;
  assigned_to_name?: string;
  channel: string;
  tags: string[] | null;
  last_message: string | null;
  last_contact: string;
  last_message_at: string | null;
  user_id: string;
  created_at: string;
  updated_at: string;
  is_waiting: boolean;
  priority: number;
  queue_position: number | null;
  origin_number: string | null;
  client_id: string | null;
  negocio_id: string | null;
  wa_instance_name: string | null;
  wa_remote_jid: string | null;
  moved_to_crm: boolean;
  moved_to_crm_at: string | null;
  conversation_type: 'individual' | 'group';
  conversation_category?: 'normal' | 'crm' | 'pos_venda';
  ai_active?: boolean;
  
  // Novos campos do sistema de vendedores
  integration_id: string | null;
  auto_assigned_seller_id: string | null;
  seller_tag: string | null;
}

export interface ConversationMessage {
  id: string;
  conversation_id: string;
  message: string;
  sender_type: 'client' | 'agent';
  sender_name: string | null;
  timestamp: string;
  created_at: string;
  from_agent: boolean;
  read_at: string | null;
  sent_via: string;
  message_type: string;
  attachments: any;
  wa_timestamp: number | null; // Timestamp canônico do WhatsApp em milissegundos
}

export interface ConversationLog {
  id: string;
  conversation_id: string;
  user_id: string;
  action: 'opened' | 'assigned' | 'replied' | 'closed' | 'viewed' | 'transferred' | 'auto_assigned';
  details: string | null;
  timestamp: string;
}

export interface ConversationChannel {
  id: string;
  name: string;
  type: 'whatsapp' | 'email' | 'instagram' | 'facebook' | 'telegram';
  is_active: boolean;
  webhook_url: string | null;
  api_config: any;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface ClientProfile {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  document: string | null;
  tags: string[] | null;
  notes: string | null;
  first_contact: string;
  last_contact: string;
  total_conversations: number;
  user_id: string;
  created_at: string;
  updated_at: string;
}

/**
 * Hook principal para gerenciar conversas no sistema.
 * 
 * Este hook utiliza o React Query para buscar, filtrar e gerenciar conversas no Supabase.
 * Ele também implementa assinaturas em tempo real para manter os dados sincronizados.
 * 
 * Funcionalidades principais:
 * - Busca de conversas com filtros baseados em instâncias do WhatsApp.
 * - Separação de conversas por status (ativas, na fila, fechadas).
 * - Logs detalhados para depuração e análise de dados.
 * - Suporte a atualizações em tempo real via canais do Supabase.
 * 
 * Retorno:
 * - Dados das conversas agrupados por status.
 * - Métodos e estados do React Query para controle de carregamento e erros.
 */
export const useConversations = () => {
  const queryClient = useQueryClient();
  const { integrations } = useWhatsAppIntegration();
  const { myAssignment, canSeeAllInstances, getMyInstances } = useSellerAssignments();

  // Determinar quais instâncias o usuário pode ver
  // TEMPORÁRIO: Mostrar conversas de TODAS as instâncias (conectadas e desconectadas)
  const allInstances = integrations?.map(i => i.instance_name) || [];
  const connectedInstances = integrations?.filter(i => i.is_connected).map(i => i.instance_name) || [];

  console.log('🔍 [useConversations] Todas as instâncias:', allInstances);
  console.log('🔍 [useConversations] Instâncias conectadas:', connectedInstances);

  /**
   * Query principal para buscar conversas no Supabase.
   * 
   * - Aplica filtros baseados nas instâncias do WhatsApp.
   * - Ordena as conversas pela data da última mensagem.
   * - Retorna os dados sem agrupamento (agrupamento será feito no componente Atendimento.tsx).
   */
  const query = useQuery({
    queryKey: ['conversations-grouped', allInstances, connectedInstances],
    queryFn: async () => {
      console.log('🔍 [useConversations] Buscando conversas...');

      // TESTE: Query simples para verificar RLS (Row Level Security)
      const { data: testData, error: testError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('id, client_name, status, wa_instance_name')
        .limit(5);

      console.log('🧪 [useConversations] TESTE RLS:', {
        success: !testError,
        error: testError?.msg_content,
        count: testData?.length || 0,
        sample: testData?.slice(0, 2)
      });

      // Verificar o total de conversas no banco
      const { count: totalCount } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('*', { count: 'exact', head: true });

      console.log(`📊 [useConversations] Total de conversas no banco: ${totalCount}`);

      let query = supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('*')
        .order('last_message_at', { ascending: false });

      // Aplicar filtros baseados na atribuição do vendedor
      if (allInstances.length > 0) {
        query = query.or(`wa_instance_name.in.(${allInstances.join(',')}),wa_instance_name.is.null`);
        console.log('🔍 [useConversations] Filtrando conversas por instâncias:', allInstances, 'ou sem instância');
      } else {
        console.log('🔍 [useConversations] Mostrando TODAS as conversas (debug)');
      }

      const { data, error } = await query;

      if (error) {
        console.error('❌ [useConversations] Erro ao buscar conversas:', error);
        throw error;
      }

      console.log(`🔍 [useConversations] Query executada com sucesso`);
      console.log(`🔍 [useConversations] Dados recebidos: ${data?.length || 0} conversas`);
      
      // Ordenar conversas por data da última mensagem ou criação
      const sortedData = data?.sort((a, b) => 
        new Date(b.conv_last_message_at || b.conv_created_at).getTime() - 
        new Date(a.conv_last_message_at || a.conv_created_at).getTime()
      ) || [];

      console.log(`✅ [useConversations] Retornando ${sortedData.length} conversas sem agrupamento`);

      return sortedData as unknown as ChatConversation[];
    },
    enabled: true,
  });

  /**
   * Separar conversas por status para facilitar o uso no frontend.
   * - Ativas: Conversas atribuídas a um atendente.
   * - Na fila: Conversas abertas ou aguardando atendimento.
   * - Fechadas: Conversas finalizadas ou arquivadas.
   */
  const activeConversations = query.data?.filter(conv => {
    const isActive = (conv.conv_status === 'atribuida' || conv.conv_status === 'ativa' || conv.conv_status === 'assigned') && conv.conv_assigned_to;
    return isActive;
  }) || [];

  const queueConversations = query.data?.filter(conv => {
    const isInQueue = (conv.conv_status === 'aberta' || conv.conv_status === 'aguardando' || conv.conv_status === 'open' || conv.conv_status === 'pending') && !conv.conv_assigned_to;
    return isInQueue;
  }) || [];

  const closedConversations = query.data?.filter(conv => 
    conv.conv_status === 'fechada' || conv.conv_status === 'finalizada' || conv.conv_status === 'closed'
  ) || [];

  console.log('📊 [useConversations] Distribuição ANTES do agrupamento (com possíveis duplicatas):');
  console.log('   - Total:', query.data?.length || 0);
  console.log('   - Ativas:', activeConversations.length);
  console.log('   - Fila:', queueConversations.length); 
  console.log('   - Fechadas:', closedConversations.length);

  /**
   * useEffect para gerenciar assinaturas em tempo real no Supabase.
   * Este efeito escuta mudanças na tabela `chat_conversations` e invalida queries relacionadas
   * para garantir que os dados estejam sempre atualizados.
   * 
   * Eventos escutados:
   * - INSERT, UPDATE, DELETE na tabela `chat_conversations`.
   * 
   * Retorno:
   * - Remove a assinatura ao desmontar o componente.
   */
  useEffect(() => {
    const channel = supabase
      .channel('conversations-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_conversations'
        },
        (payload) => {
          console.log('🔄 [useConversations] Conversation updated:', payload);
          queryClient.invalidateQueries({ queryKey: ['conversations'] });

          if (payload.new && (payload.new as any).deal_id) {
            queryClient.invalidateQueries({ queryKey: ['conversation-by-deal'] });
            queryClient.invalidateQueries({ queryKey: ['deal-by-conversation'] });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return {
    ...query,
    activeConversations,
    queueConversations,
    closedConversations
  };
};

export const useConversationMessages = (conversationId: string) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['conversation-messages', conversationId],
    queryFn: async () => {
      console.log('🔍 FASE 3: Carregando mensagens com ordenação inteligente para conversa:', conversationId);
      
      // FASE 3: Usar query SQL para ordenação inteligente por timestamp
      // Priorizar wa_timestamp quando disponível, senão usar timestamp
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        // FASE 3: Ordenação inteligente - usar wa_timestamp quando disponível
        .order('wa_timestamp', { ascending: true, nullsFirst: false })
        .order('timestamp', { ascending: true })
        .limit(1000);

      if (error) {
        console.error('❌ Erro ao carregar mensagens:', error);
        throw error;
      }

      // FASE 3: Ordenação adicional no frontend como fallback
      const sortedData = data?.sort((a: any, b: any) => {
        // Usar timestamp do WhatsApp se disponível, senão usar timestamp do sistema
        const timeA = a.wa_timestamp ? new Date(a.wa_timestamp).getTime() : new Date(a.timestamp).getTime();
        const timeB = b.wa_timestamp ? new Date(b.wa_timestamp).getTime() : new Date(b.timestamp).getTime();
        
        return timeA - timeB;
      });

      console.log(`✅ FASE 3: ${sortedData?.length || 0} mensagens carregadas e ordenadas por timestamp efetivo`);
      
      // Log para debug das primeiras mensagens
      if (sortedData && sortedData.length > 0) {
        console.log('🕐 FASE 3: DEBUG - Primeiras 3 mensagens com timestamp:', 
          sortedData.slice(0, 3).map((msg: any) => ({
            id: msg.id,
            message: msg.msg_content.substring(0, 30) + '...',
            waTimestamp: msg.wa_timestamp,
            systemTimestamp: msg.timestamp,
            effectiveTime: msg.wa_timestamp ? new Date(msg.wa_timestamp).toISOString() : new Date(msg.timestamp).toISOString()
          }))
        );
      }
      
      return sortedData as ConversationMessage[];
    },
    enabled: !!conversationId,
    refetchInterval: 5000, // Refetch a cada 5 segundos como backup
    staleTime: 30000, // Considerar dados obsoletos após 30 segundos
  });

  // Real-time subscription for messages - melhorada
  useEffect(() => {
    if (!conversationId) return;

    console.log('📡 Iniciando subscição real-time para mensagens:', conversationId);

    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: '*', // Escutar INSERT, UPDATE e DELETE
          schema: 'public',
          table: 'chat_conversations_messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
          console.log('📨 Nova atualização de mensagem recebida:', payload.eventType, payload.new);
          
          // Invalidar e recarregar mensagens imediatamente
          queryClient.invalidateQueries({ 
            queryKey: ['conversation-messages', conversationId],
            exact: true 
          });
          
          // Também invalidar a lista de conversas para atualizar última mensagem
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
        }
      )
      .subscribe((status) => {
        console.log('📡 Status da subscição de mensagens:', status);
      });

    return () => {
      console.log('📡 Removendo subscição de mensagens:', conversationId);
      supabase.removeChannel(channel);
    };
  }, [conversationId, queryClient]);

  return query;
};

export const useConversationChannels = () => {
  return useQuery({
    queryKey: ['conversation-channels'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_conversation_channels')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data as ConversationChannel[];
    },
  });
};

export const useClientProfiles = () => {
  return useQuery({
    queryKey: ['client-profiles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_client_profiles')
        .select('*')
        .order('last_contact', { ascending: false });

      if (error) throw error;
      return data as ClientProfile[];
    },
  });
};

/**
 * useAssignConversation
 * 
 * Este hook é responsável por atribuir uma conversa a um usuário específico.
 * Ele utiliza o React Query para realizar mutações assíncronas no banco de dados Supabase.
 * 
 * Funcionalidades principais:
 * - Atualiza o status da conversa para "assigned".
 * - Adiciona tags automaticamente com base na atribuição do vendedor.
 * - Registra logs da ação de atribuição.
 * 
 * Retorno:
 * - Métodos e estados do React Query para controle de carregamento e erros.
 */
export const useAssignConversation = () => {
  const queryClient = useQueryClient();
  const { myAssignment } = useSellerAssignments();

  return useMutation({
    mutationFn: async ({ conversationId, userId }: { conversationId: string; userId: string }) => {
      // Primeiro, buscar a conversa atual para obter as tags existentes
      const { data: currentConversation } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('tags')
        .eq('id', conversationId)
        .single();

      let updatedTags = currentConversation?.conv_tags || [];

      // Adicionar tag do vendedor automaticamente se ele tiver uma atribuição
      if (myAssignment?.seller_tag) {
        console.log('🏷️ [useAssignConversation] Adicionando tag do vendedor:', myAssignment.seller_tag);
        const sellerTag = myAssignment.seller_tag;
        
        // Adicionar tag do vendedor se ainda não existir
        if (!updatedTags.includes(sellerTag)) {
          updatedTags = [...updatedTags, sellerTag];
          console.log('✅ [useAssignConversation] Tag do vendedor será adicionada:', sellerTag);
        } else {
          console.log('ℹ️ [useAssignConversation] Tag do vendedor já existe:', sellerTag);
        }
      }

      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({ 
          assigned_to: userId, 
          status: 'assigned',
          is_waiting: false,
          tags: updatedTags,
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId)
        .select()
        .single();

      if (error) throw error;

      // Log da ação
      await supabase
        .from('mod_comercial_atendimento_conversation_logs')
        .insert([{
          conversation_id: conversationId,
          user_id: userId,
          action: 'assigned',
          details: 'Conversa assumida pelo atendente'
        }]);

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Conversa assumida com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao assumir conversa:', error);
      toast.error('Erro ao assumir conversa');
    },
  });
};

/**
 * useCloseConversation
 * 
 * Este hook é responsável por fechar uma conversa no sistema.
 * Ele utiliza o React Query para realizar mutações assíncronas no banco de dados Supabase.
 * 
 * Funcionalidades principais:
 * - Chama a função RPC `close_conversation` no Supabase para fechar a conversa.
 * - Invalida queries relacionadas para atualizar os dados no frontend.
 * 
 * Retorno:
 * - Métodos e estados do React Query para controle de carregamento e erros.
 */
export const useCloseConversation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ conversationId, reason = 'Fechada pelo atendente' }: { conversationId: string; reason?: string }) => {
      const { error } = await supabase.rpc('close_conversation', {
        p_conversation_id: conversationId,
        p_reason: reason
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Conversa fechada com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao fechar conversa:', error);
      toast.error('Erro ao fechar conversa');
    },
  });
};

/**
 * useMoveConversationToCRM
 * 
 * Este hook é responsável por mover uma conversa para o sistema CRM.
 * Ele utiliza o React Query para realizar mutações assíncronas no banco de dados Supabase.
 * 
 * Funcionalidades principais:
 * - Chama a função RPC `move_conversation_to_crm` no Supabase para mover a conversa.
 * - Invalida queries relacionadas para atualizar os dados no frontend.
 * 
 * Retorno:
 * - Métodos e estados do React Query para controle de carregamento e erros.
 */
export const useMoveConversationToCRM = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ conversationId, dealId }: { conversationId: string; dealId?: string }) => {
      const { error } = await supabase.rpc('move_conversation_to_crm', {
        p_conversation_id: conversationId,
        p_deal_id: dealId || null
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Conversa direcionada para o CRM!');
    },
    onError: (error) => {
      console.error('Erro ao direcionar conversa:', error);
      toast.error('Erro ao direcionar conversa para CRM');
    },
  });
};

/**
 * useSendMessage
 * 
 * Este hook é responsável por enviar mensagens em uma conversa.
 * Ele utiliza o React Query para realizar mutações assíncronas no banco de dados Supabase.
 * 
 * Funcionalidades principais:
 * - Insere uma nova mensagem na tabela `chat_conversations_messages`.
 * - Atualiza a última mensagem e o timestamp na conversa.
 * - Adiciona tags automaticamente com base na atribuição do vendedor.
 * - Registra logs da ação de envio de mensagem.
 * 
 * Retorno:
 * - Métodos e estados do React Query para controle de carregamento e erros.
 */
export const useSendMessage = () => {
  const queryClient = useQueryClient();
  const { myAssignment } = useSellerAssignments();

  return useMutation({
    mutationFn: async ({ conversationId, message, messageType = 'text' }: { 
      conversationId: string; 
      message: string;
      messageType?: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations_messages')
        .insert([{
          conversation_id: conversationId,
          message,
          sender_type: 'agent',
          sender_name: user.email || 'Atendente',
          from_agent: true,
          sent_via: 'system',
          message_type: messageType
        }])
        .select()
        .single();

      if (error) throw error;

      // Adicionar tag do vendedor automaticamente se ele tiver uma atribuição
      if (myAssignment?.seller_tag) {
        console.log('🏷️ Adicionando tag do vendedor:', myAssignment.seller_tag);
        
        // Buscar conversa atual para obter tags existentes
        const { data: conversation } = await supabase
          .from('mod_comercial_atendimento_chat_conversations')
          .select('tags')
          .eq('id', conversationId)
          .single();

        if (conversation) {
          const currentTags = conversation.conv_tags || [];
          const sellerTag = myAssignment.seller_tag;
          
          // Adicionar tag do vendedor se ainda não existir
          if (!currentTags.includes(sellerTag)) {
            const newTags = [...currentTags, sellerTag];
            
            await supabase
              .from('mod_comercial_atendimento_chat_conversations')
              .update({ tags: newTags })
              .eq('id', conversationId);
            
            console.log('✅ Tag do vendedor adicionada:', sellerTag);
          }
        }
      }

      // Atualizar última mensagem na conversa
      await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({ 
          last_message: message,
          last_contact: new Date().toISOString(),
          last_message_at: new Date().toISOString()
        })
        .eq('id', conversationId);

      // Log da ação
      await supabase
        .from('mod_comercial_atendimento_conversation_logs')
        .insert([{
          conversation_id: conversationId,
          user_id: user.id,
          action: 'replied',
          details: `Mensagem enviada: ${message.substring(0, 50)}...`
        }]);

      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['conversation-messages', variables.conversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Mensagem enviada!');
    },
    onError: (error) => {
      console.error('Erro ao enviar mensagem:', error);
      toast.error('Erro ao enviar mensagem');
    },
  });
};


