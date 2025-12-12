import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { createEvolutionAPIClient } from '../services/legacy/api';
import type {
  FetchMessagesParams,
  FetchMessagesResponse,
  EvolutionMessage,
} from '../types';

import type { EvolutionAPIConfig } from '../services/legacy/api';

export const useEvolutionMessages = () => {
  const queryClient = useQueryClient();

  const fetchMessagesFromEvolution = async (params: {
    conversationId: string;
    phoneNumber: string;
    instanceName: string;
    limit?: number;
  }) => {
    try {
      console.log('🔄 INICIANDO BUSCA DE MENSAGENS DO EVOLUTION API');
      console.log('📱 Parâmetros:', {
        phone: params.phoneNumber,
        instance: params.instanceName,
        limit: params.limit || 50,
        conversationId: params.conversationId
      });

      // Buscar configuração da integração
      console.log('🔍 Buscando integração para instância:', params.instanceName);
      
      const { data: integrations, error: integrationError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('api_url, instance_key')
        .eq('instance_name', params.instanceName)
        .eq('is_active', true)
        .single();

      console.log('🔍 Resultado da busca de integração:', {
        found: !!integrations,
        error: integrationError,
        instanceName: params.instanceName
      });

      if (integrationError || !integrations) {
        console.error('❌ Integração não encontrada:', {
          instanceName: params.instanceName,
          error: integrationError
        });
        throw new Error(`Integração não encontrada para instância: ${params.instanceName}`);
      }

      console.log('✅ Integração encontrada:', {
        instanceName: params.instanceName,
        hasApiUrl: !!integrations.api_url,
        hasApiKey: !!integrations.api_key
      });

      // Formatar número do telefone para o formato do WhatsApp
      const formattedPhone = params.phoneNumber.includes('@s.whatsapp.net') 
        ? params.phoneNumber 
        : `${params.phoneNumber.replace(/\D/g, '')}@s.whatsapp.net`;

      // Criar cliente Evolution API
      const config: EvolutionAPIConfig = {
        baseURL: integrations.api_url,
        apiKey: (integrations as any).api_key || (integrations as any).instance_key || '',
        timeout: 15000
      };

      const evolutionClient = createEvolutionAPIClient(config);

      // Preparar parâmetros para o cliente
      const fetchParams: FetchMessagesParams = {
        instance: params.instanceName,
        where: {
          key: {
            remoteJid: formattedPhone
          }
        },
        limit: params.limit || 50
      };

      console.log('🌐 Fazendo requisição para Evolution API:', {
        instance: params.instanceName,
        phone: formattedPhone,
        params: fetchParams
      });

      // Usar o novo cliente Axios
      const response = await evolutionClient.fetchMessages(
        params.instanceName,
        fetchParams
      );

      console.log('📨 Resposta completa da Evolution API:', response);
      
      const messages = response.messages || [];

      console.log('📨 Dados recebidos da Evolution API:', {
        totalMessages: messages.length,
        dataKeys: Object.keys(response),
        firstMessage: messages[0] ? {
          key: messages[0].key,
          messageType: messages[0].messageType,
          hasConversation: !!messages[0].message?.conversation
        } : null
      });

      // Processar e salvar mensagens no banco de dados
      const processedMessages = messages.map((msg: EvolutionMessage) => ({
        conversation_id: params.conversationId,
        message: msg.message.conversation || 'Mensagem não suportada',
        sender_type: msg.key.fromMe ? 'agent' : 'client',
        timestamp: new Date(msg.messageTimestamp * 1000).toISOString(),
        whatsapp_timestamp: msg.messageTimestamp * 1000,
        from_agent: msg.key.fromMe,
        sent_via: 'whatsapp',
        message_type: msg.messageType,
        message_status: 'received',
        whatsapp_message_id: msg.key.id,
        attachments: msg.message.imageMessage || msg.message.videoMessage || msg.message.audioMessage || msg.message.documentMessage || null
      }));

      // Inserir mensagens no banco de dados
      console.log('💾 Salvando mensagens no banco de dados:', {
        totalToSave: processedMessages.length,
        conversationId: params.conversationId
      });

      const { error: insertError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations_messages')
        .upsert(processedMessages, {
          onConflict: 'whatsapp_message_id',
          ignoreDuplicates: true
        });

      if (insertError) {
        console.error('❌ Erro ao salvar mensagens:', insertError);
        throw new Error('Erro ao salvar mensagens no banco de dados');
      }

      console.log('✅ Mensagens salvas com sucesso no banco de dados');

      // Atualizar última atividade da conversa
      if (processedMessages.length > 0) {
        const lastMessage = processedMessages[processedMessages.length - 1];
        await supabase
          .from('mod_comercial_atendimento_chat_conversations')
          .update({
            last_message: lastMessage.message,
            last_message_at: lastMessage.timestamp,
            last_contact: lastMessage.timestamp,
            updated_at: new Date().toISOString()
          })
          .eq('id', params.conversationId);
      }

      return {
        success: true,
        messageCount: processedMessages.length,
        newMessages: processedMessages.filter(msg => msg.sender_type === 'client').length
      };

    } catch (error) {
      console.error('❌ Erro ao buscar mensagens do Evolution API:', error);
      throw error;
    }
  };

  const mutation = useMutation({
    mutationFn: fetchMessagesFromEvolution,
    onSuccess: (data) => {
      // Invalidar queries para atualizar a interface
      queryClient.invalidateQueries({ queryKey: ['conversation-messages'] });
      queryClient.invalidateQueries({ queryKey: ['all-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['active-conversations'] });

      toast.success(
        `✅ ${data.messageCount} mensagens atualizadas (${data.newMessages} novas)`,
        {
          description: 'Mensagens do WhatsApp carregadas com sucesso'
        }
      );
    },
    onError: (error: Error) => {
      console.error('Erro na mutação de mensagens:', error);
      toast.error('Erro ao buscar mensagens do WhatsApp', {
        description: error.message
      });
    }
  });

  return {
    fetchMessages: mutation.mutate,
    isFetching: mutation.isPending,
    error: mutation.error
  };
};
