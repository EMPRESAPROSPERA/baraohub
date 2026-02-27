// useMessageSender.ts

import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { TABLES } from "@/core/utils/supabase-tables";
import { MessageSendData } from "../types/index";
import { debug } from '@/core/modules/debug-control';
import { convertAudioForWhatsApp, isWhatsAppCompatible } from "../utils/audio-converter";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { sendMessageViaN8N } from '@/modules/plataforma/atendimento/_base/services/n8nSetupService';
import { useChatwootClient } from '../../hooks/useChatwoot';

export function useMessageSender() {
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: companyScope } = useCompanyScope();
  const { client: chatwootClient } = useChatwootClient();

  const sendMessage = async (
    data: MessageSendData,
    jid: string,
    instance: string,
    instanceId?: string // 🆕 Opcional para manter compatibilidade
  ): Promise<boolean> => {
    setError(null);
    setIsSending(true);

    // --- MIGRATION: CHATWOOT SUPPORT ---
    if (instance === 'chatwoot' || jid.startsWith('chatwoot:')) {
      try {
        if (!chatwootClient) throw new Error('Chatwoot client not initialized');
        
        let conversationId: number;
        if (jid.startsWith('chatwoot:')) {
          conversationId = parseInt(jid.split(':')[1]);
        } else {
          conversationId = parseInt(jid);
        }

        if (isNaN(conversationId)) throw new Error('Invalid Chatwoot Conversation ID');

        // Convert file to array if present
        const attachments = data.file ? [data.file] : [];
        
        const success = await chatwootClient.sendMessage(conversationId, data.text || '', attachments);
        if (!success) throw new Error('Failed to send message via Chatwoot');

        setIsSending(false);
        return true;
      } catch (e: unknown) {
        debug.error('❌ Error sending via Chatwoot', e);
        setError(e.message);
        setIsSending(false);
        toast.error(`Falha: ${e.message}`);
        return false;
      }
    }

    try {
      // --- 1. PREPARAÇÃO DO ARQUIVO (Conversão + Upload) ---
      let mediaUrl = '';
      let type = 'text';
      let fileName = data.file?.name;

      if (data.file) {
        let fileToUpload = data.file;

        // Tentar converter áudio se necessário
        if (data.file.type.startsWith('audio/') && !isWhatsAppCompatible(data.file.type)) {
           try {
              const conversionResult = await convertAudioForWhatsApp(data.file, 'ogg');
              if (conversionResult?.success) {
                  fileToUpload = new File([conversionResult.blob], data.file.name.replace(/\.[^/.]+$/, ".ogg"), { type: conversionResult.format });
                  fileName = fileToUpload.name; // Atualizar nome final
              }
           } catch (e) { 
             console.warn('Falha na conversão de áudio, tentando enviar original:', e); 
           }
        }

        // NOVO: Converter para Base64 para envio direto
        console.log('[useMessageSender] Convertendo arquivo para Base64...');
        const toBase64 = (file: File) => new Promise<string>((resolve, reject) => {
           const reader = new FileReader();
           reader.readAsDataURL(file);
           reader.onload = () => resolve(reader.result as string);
           reader.onerror = error => reject(error);
        });

        mediaUrl = await toBase64(fileToUpload);

        // Sanitize Base64 MIME type (remove codecs param which can break N8N/Evolution)
        if (mediaUrl.includes(';codecs=')) {
          console.log('[useMessageSender] Removendo codecs do MIME type...');
          mediaUrl = mediaUrl.replace(/;codecs=[^;]+/, ''); 
        }

        console.log('[useMessageSender] Arquivo convertido (tamanho):', mediaUrl.length);
        
        // Definir tipo
        if (data.file.type.startsWith('image/')) type = 'image';
        else if (data.file.type.startsWith('audio/')) type = 'audio';
        else if (data.file.type.startsWith('video/')) type = 'video';
        else type = 'document';
      }

      // --- 2. VALIDAÇÃO DE DADOS MÍNIMOS ---
      if (!companyScope?.companyId) {
         throw new Error('ID da empresa não identificado. Recarregue a página.');
      }

      // Se não temos instanceId, vamos tentar buscar no banco pelo NOME da instância
      let effectiveInstanceId = instanceId;
      
      if (!effectiveInstanceId && instance) {
        console.log(`[useMessageSender] ID da instância não fornecido. Buscando por nome: ${instance}...`);
        const { data: instanceData, error: instanceError } = await supabase
          .from(TABLES.WHATSAPP_INSTANCES)
          .select('id, instance_id')
          .eq('instance_name', instance)
          .eq('hub_company_id', companyScope.companyId)
          .maybeSingle(); // Pode ter nomes duplicados? Se sim, isso pode ser um risco, mas geralmente nome é único per company
          
        if (instanceData) {
           effectiveInstanceId = instanceData.id;
           console.log(`[useMessageSender] Instância encontrada: ${effectiveInstanceId}`);
        } else {
           console.warn('[useMessageSender] Instância não encontrada pelo nome:', instanceError);
        }
      }

      if (!effectiveInstanceId) {
         throw new Error(`Instância "${instance}" não encontrada no sistema. Verifique a conexão.`);
      }

      // >>> ENVIO VIA N8N (EXCLUSIVO) <<<
      debug.messagesSender('🔄 Enviando exclusivamente via N8N...', { 
        instanceId: effectiveInstanceId, 
        companyId: companyScope.companyId,
        webhook: 'Determined by Service' 
      });

      const n8nPayload = {
        type: type,
        content: data.file ? mediaUrl : (data.text || ''),
        caption: data.caption,
        ptt: data.ptt,
        filename: fileName, // 🆕 Usar nome correto (pode ter mudado na conversão)
        is_base64: !!data.file // 🆕 Flag para indicar que o conteúdo é Base64
      };
      
      await sendMessageViaN8N(
        companyScope.companyId,
        effectiveInstanceId,
        instance,
        jid,
        n8nPayload
      );
      
      debug.api('✅ Mensagem enviada via N8N com sucesso');
      setIsSending(false);
      return true;

    } catch (e: unknown) {
       debug.error('❌ Erro no envio', e);
       setError(e.message);
       setIsSending(false);
       toast.error(`Falha: ${e.message}`);
       return false;
    }
  };

  const reset = () => {
    setIsSending(false);
    setError(null);
  };

  return { isSending, error, sendMessage, reset };
}
