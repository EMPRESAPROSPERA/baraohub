// useMessageSender.ts

import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MessageSendData } from "../types";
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

      if (data.file) {
        let fileToUpload = data.file;

        // Tentar converter áudio se necessário
        if (data.file.type.startsWith('audio/') && !isWhatsAppCompatible(data.file.type)) {
           try {
              const conversionResult = await convertAudioForWhatsApp(data.file, 'ogg');
              if (conversionResult?.success) {
                  fileToUpload = new File([conversionResult.blob], data.file.name.replace(/\.[^/.]+$/, ".ogg"), { type: conversionResult.format });
              }
           } catch (e) { 
             console.warn('Falha na conversão de áudio, tentando enviar original:', e); 
           }
        }

        const fileExt = fileToUpload.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;
        const filePath = `outbox/${fileName}`;

        const { error: uploadError } = await supabase.storage.from('whatsapp_outbox').upload(filePath, fileToUpload);
        if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);
        
        const { data: publicUrlData } = supabase.storage.from('whatsapp_outbox').getPublicUrl(filePath);
        if (!publicUrlData?.publicUrl) throw new Error("No public URL");
        
        mediaUrl = publicUrlData.publicUrl;
        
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
          filename: data.file?.name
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
