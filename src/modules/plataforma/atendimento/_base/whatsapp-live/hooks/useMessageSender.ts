// useMessageSender.ts

import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MessageSendData } from "../types/index";
import { debug } from '@/core/modules/debug-control';
import { convertAudioForWhatsApp, isWhatsAppCompatible } from "../utils/audio-converter";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { sendMessageViaN8N } from '@/modules/plataforma/atendimento/_base/services/n8nSetupService';

export function useMessageSender() {
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: companyScope } = useCompanyScope();

  const sendMessage = async (
    data: MessageSendData,
    jid: string,
    instance: string,
    instanceId?: string // 🆕 Opcional para manter compatibilidade
  ): Promise<boolean> => {
    setError(null);
    setIsSending(true);

    // Inicializar payload para debug
    let payload: any = {
      number: jid.replace('@s.whatsapp.net', '').replace('@g.us', ''),
      instance: instance,
    };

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

        // REMOVIDO: Upload para bucket (causava erro se bucket não existisse)
        // ...
        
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

      // --- 2. DECISÃO DE ENVIO (N8N ou LEGADO) ---
      if (instanceId && companyScope?.companyId) {
        // >>> ENVIO VIA N8N <<<
        debug.messagesSender('🔄 Tentando envio via N8N...', { instanceId, companyId: companyScope.companyId });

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
          instanceId,
          instance,
          jid,
          n8nPayload
        );
        
        debug.api('✅ Mensagem enviada via N8N com sucesso');
        setIsSending(false);
        return true;
      }

      // >>> ENVIO LEGADO (EDGE FUNCTION) <<<
      // Se chegou aqui, não tem instanceId ou companyId, usa fallback
      
      // Reconstruindo payload legacy...
      if (data.file) {
         if (data.file.type.startsWith('image/')) { payload.type = 'image'; payload.content = mediaUrl; payload.filename = data.file.name; if(data.caption) payload.caption = data.caption; }
         else if (data.file.type.startsWith('audio/')) { payload.type = 'audio'; payload.content = mediaUrl; payload.filename = data.file.name; payload.ptt = data.ptt || false; }
         else if (data.file.type.startsWith('video/')) { payload.type = 'video'; payload.content = mediaUrl; payload.filename = data.file.name; if(data.caption) payload.caption = data.caption; }
         else { payload.type = 'document'; payload.content = mediaUrl; payload.filename = data.file.name; }
      } else {
         payload.type = 'text'; payload.content = data.text;
      }

       const result = await supabase.functions.invoke('send-whatsapp-message', { body: payload });
       if (result.error) throw new Error(result.error.message);
       if (!result.data?.ok) throw new Error(result.data?.error || 'Unknown error');

      debug.api('✅ Mensagem enviada via Edge Function');
      setIsSending(false);
      return true;

    } catch (e: any) {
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
