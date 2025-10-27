/**
 * Hook privado para gerenciar envio de mensagens
 */
import { useCallback } from 'react';
import { useSendMessage } from '@/modules/comercial/atendimento/hooks/useConversationActions';
import { debug } from '@/core/modules/debug-control/utils/debug';
import { toast } from 'sonner';
import type { ChatConversation } from '@/modules/comercial/atendimento/types';

interface WhatsAppInstance {
  instance_name: string;
  api_url: string;
  api_key: string;
  is_connected: boolean;
  is_active: boolean;
}

interface UploadedAttachment {
  type: string;
  name: string;
  url: string;
  size: number;
  mimeType: string;
}

export const useMessageSender = (
  conversation: ChatConversation | null,
  instanceConfig: WhatsAppInstance | undefined
) => {
  const sendMessageMutation = useSendMessage();

  const handleSendMessage = useCallback(async (
    message: string,
    uploadedAttachments: UploadedAttachment[],
    setMessage: (msg: string) => void,
    setAttachments: (files: File[]) => void
  ) => {
    console.log('🚀 INICIANDO ENVIO DE MENSAGEM');
    console.log('📝 Mensagem atual:', message.trim());
    console.log('📎 Anexos:', uploadedAttachments.length);
    console.log('💬 Conversa:', conversation?.id);
    console.log('📱 Instância:', instanceConfig?.instance_name);
    
    if ((!message.trim() && uploadedAttachments.length === 0) || !conversation) {
      console.log('❌ Validação falhou - mensagem vazia ou conversa inexistente');
      return;
    }
    
    const messageText = message.trim();
    setMessage('');

    try {
      console.log('📤 Preparando para enviar mensagem...');
      
      // Se for uma conversa do WhatsApp, enviar via Evolution API
      if (conversation.conv_channel === 'whatsapp' && conversation.client_phone) {
        console.log('📱 CANAL: WhatsApp detectado');
        
        if (!instanceConfig) {
          console.error('❌ Nenhuma instância WhatsApp disponível');
          toast.error('❌ Nenhuma instância WhatsApp conectada disponível');
          setMessage(messageText);
          return;
        }
        
        if (conversation.wa_instance_name !== instanceConfig.instance_name) {
          console.log(`🔄 Usando fallback: ${instanceConfig.instance_name} no lugar de ${conversation.wa_instance_name}`);
        }
        
        console.log(`📱 Enviando via WhatsApp para: ${conversation.client_phone} | Instância: ${instanceConfig.instance_name}`);
        
        // Enviar mensagem de texto se existir
        if (messageText) {
          await sendMessageMutation.mutateAsync({
            conversationId: conversation.id,
            message: messageText,
            senderType: 'agent'
          });
          console.log('✅ Mensagem de texto salva no banco via WhatsApp');
        }
        
        // Enviar anexos individualmente via WhatsApp
        if (uploadedAttachments.length > 0) {
          console.log(`📎 Enviando ${uploadedAttachments.length} anexo(s) via WhatsApp...`);
          
          for (const attachment of uploadedAttachments) {
            try {
              debug.messagesSender(`📤 Enviando anexo via WhatsApp`, {
                fileName: attachment.name,
                type: attachment.type,
                size: attachment.size ? `${(attachment.size / 1024).toFixed(1)}KB` : 'N/A',
                url: attachment.url ? 'presente' : 'ausente'
              });
              
              const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-whatsapp-message`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
                },
                body: JSON.stringify({
                  instance: instanceConfig.instance_name,
                  number: conversation.client_phone,
                  type: attachment.type,
                  content: attachment.url,
                  filename: attachment.name,
                  ptt: attachment.type === 'audio' ? false : undefined
                })
              });
              
              if (!response.ok) {
                const errorData = await response.json();
                throw new Error(`Erro ao enviar anexo: ${errorData.error || response.statusText}`);
              }
              
              const result = await response.json();
              debug.messagesSender(`✅ Anexo enviado com sucesso via WhatsApp`, {
                fileName: attachment.name,
                success: result.ok || result.success,
                messageId: result.data?.messageId || 'N/A'
              });
              
              await sendMessageMutation.mutateAsync({
                conversationId: conversation.id,
                message: `[${attachment.type.toUpperCase()}] ${attachment.name}`,
                senderType: 'agent'
              });
              
            } catch (error) {
              console.error(`❌ Erro ao enviar anexo ${attachment.name}:`, error);
              toast.error(`Erro ao enviar anexo ${attachment.name}: ${error instanceof Error ? error.msg_content : 'Erro desconhecido'}`);
            }
          }
        }
        
        toast.success('Mensagem enviada via WhatsApp!');

      } else {
        console.log('💬 CANAL: Sistema interno detectado');
        
        await sendMessageMutation.mutateAsync({
          conversationId: conversation.id,
          message: messageText,
          senderType: 'agent'
        });
        
        console.log('✅ Mensagem salva no banco via sistema interno');
        toast.success('Mensagem enviada via sistema interno!');
      }
      
      setAttachments([]);
      console.log('🎉 Envio de mensagem concluído com sucesso!');
    } catch (error) {
      console.error('❌ ERRO CRÍTICO no envio de mensagem:', error);
      console.error('❌ Stack trace:', error instanceof Error ? error.stack : 'N/A');
      setMessage(messageText);
      toast.error(`❌ Erro ao enviar: ${error instanceof Error ? error.msg_content : 'Erro desconhecido'}`);
    }
  }, [conversation, instanceConfig, sendMessageMutation]);

  return {
    handleSendMessage,
    sendMessageMutation,
  };
};



