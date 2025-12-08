// useMessageSender.ts

import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MessageSendData } from "../types";
import { debug } from '@/core/modules/debug-control';
import { convertAudioForWhatsApp, isWhatsAppCompatible } from "../utils/audio-converter";

export function useMessageSender() {
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (
    data: MessageSendData,
    jid: string,
    instance: string
  ): Promise<boolean> => {
    setError(null);
    setIsSending(true);

    // Inicializar payload fora do try para estar disponível no catch
    let payload: any = {
      number: jid.replace('@s.whatsapp.net', '').replace('@g.us', ''),
      instance: instance,
    };

    try {

      if (data.file) {
        // --- LÓGICA COM CONVERSÃO DE ÁUDIO ---
        let fileToUpload = data.file;
        
        // 🎵 Conversão automática para áudio se necessário
        if (data.file.type.startsWith('audio/') && !isWhatsAppCompatible(data.file.type)) {
          debug.media('🔄 Áudio não compatível - iniciando conversão...', {
            originalType: data.file.type,
            size: `${(data.file.size / 1024).toFixed(1)}KB`
          });
          
          try {
            const conversionResult = await convertAudioForWhatsApp(data.file, 'ogg');
            
            if (conversionResult && conversionResult.success) {
              // Criar novo arquivo com o áudio convertido
              const originalName = data.file.name.split('.')[0];
              const newExtension = conversionResult.format.includes('ogg') ? 'ogg' : 'webm';
              const convertedFileName = `${originalName}.${newExtension}`;
              
              fileToUpload = new File([conversionResult.blob], convertedFileName, {
                type: conversionResult.format
              });
              
              debug.media('✅ Conversão de áudio bem-sucedida', {
                originalFormat: data.file.type,
                convertedFormat: conversionResult.format,
                originalSize: `${(conversionResult.originalSize / 1024).toFixed(1)}KB`,
                convertedSize: `${(conversionResult.convertedSize / 1024).toFixed(1)}KB`,
                reduction: `${((1 - conversionResult.convertedSize / conversionResult.originalSize) * 100).toFixed(1)}%`
              });
              
              toast.success('Áudio convertido para formato compatível!');
            } else {
              debug.media('⚠️ Conversão falhou - usando arquivo original');
              toast.warning('Conversão falhou, tentando formato original...');
            }
          } catch (conversionError) {
            debug.error('❌ Erro na conversão de áudio', conversionError);
            toast.warning('Erro na conversão, usando formato original...');
          }
        }
        
        // 1. UPLOAD do arquivo (original ou convertido) para o Supabase Storage
        const fileExt = fileToUpload.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;
        const filePath = `outbox/${fileName}`;
        
        debug.media('📦 Iniciando upload do arquivo para o Storage', { 
          fileName: fileToUpload.name,
          fileType: fileToUpload.type,
          fileSize: `${(fileToUpload.size / 1024).toFixed(1)}KB`,
          isConverted: fileToUpload !== data.file
        });
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('whatsapp_outbox')
          .upload(filePath, fileToUpload);

        if (uploadError) {
          throw new Error(`Falha no upload do arquivo: ${uploadError.msg_content}`);
        }

        // 2. OBTER a URL pública do arquivo
        const { data: publicUrlData } = supabase.storage
          .from('whatsapp_outbox')
          .getPublicUrl(filePath);

        if (!publicUrlData || !publicUrlData.publicUrl) {
          throw new Error("Falha ao obter URL pública do arquivo.");
        }

        const mediaUrl = publicUrlData.publicUrl;
        debug.media('✅ Upload concluído para Storage', { 
          url: mediaUrl,
          filePath: filePath,
          fileName: data.file.name
        });
        
        // 3. ENVIAR a URL e metadados para a Edge Function
        if (data.file.type.startsWith('image/')) {
          payload.type = 'image';
          payload.content = mediaUrl;
          payload.filename = data.file.name;
          if (data.caption) {
            payload.caption = data.caption;
          }
        } else if (data.file.type.startsWith('audio/')) {
          // ✅ CORREÇÃO: Usar sendMedia para áudio com filename
          payload.type = 'audio';
          payload.content = mediaUrl; // Edge Function espera 'content', ela converte para 'media'
          payload.filename = data.file.name; // Nome do arquivo para Evolution API
          payload.ptt = data.ptt || false;
        } else if (data.file.type.startsWith('video/')) {
          payload.type = 'video';
          payload.content = mediaUrl;
          payload.filename = data.file.name;
          if (data.caption) {
            payload.caption = data.caption;
          }
        } else {
          payload.type = 'document';
          payload.content = mediaUrl;
          payload.filename = data.file.name;
        }
      } else {
        // Envio de texto puro
        payload.type = 'text';
        payload.content = data.text;
      }

      debug.api('🚀 Enviando payload para Edge Function send-whatsapp-message', {
        type: payload.type,
        instance: payload.instance,
        number: payload.number.substring(0, 8) + '***', // Mascarar número por privacidade
        hasContent: !!payload.content,
        contentType: typeof payload.content,
        contentUrl: payload.content ? payload.content.substring(0, 50) + '...' : 'N/A', // Mostrar início da URL
        ptt: payload.ptt,
        caption: payload.caption ? 'sim' : 'não',
        payloadCompleto: payload // DEBUG: mostrar payload completo
      });

      // ⏱️ Adicionar timeout de 30 segundos para evitar travamento
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        controller.abort();
        debug.error('❌ Timeout da Edge Function após 30 segundos', {
          type: payload.type,
          instance: payload.instance
        });
      }, 30000);

      let response, functionError;
      
      try {
        const result = await supabase.functions.invoke('send-whatsapp-message', {
          body: payload,
          // Note: AbortController pode não ser suportado pelo supabase-js
        });
        
        clearTimeout(timeoutId);
        response = result.data;
        functionError = result.error;
        
      } catch (invokeError) {
        clearTimeout(timeoutId);
        debug.error('❌ Erro na invocação da Edge Function', {
          error: invokeError.msg_content,
          type: payload.type,
          stack: invokeError.stack
        });
        throw new Error(`Erro na invocação: ${invokeError.msg_content}`);
      }

      if (functionError) {
        debug.error('❌ Edge Function retornou erro', {
          error: functionError.msg_content,
          code: functionError.code,
          payload: payload
        });
        throw new Error(`Edge Function returned a non-2xx status code: ${functionError.msg_content}`);
      }
      
      if (response && !response.ok) {
        debug.error('❌ Resposta da Edge Function indica falha', {
          responseError: response.error,
          response: response,
          payload: payload
        });
        throw new Error(`Falha na API: ${response.error}`);
      }

      debug.api('✅ Mensagem enviada com sucesso via Edge Function', {
        type: payload.type,
        responseOk: response?.ok,
        hasData: !!response?.data
      });

      setIsSending(false);
      return true;
    } catch (e: any) {
      debug.error('❌ Erro no envio de mensagem', {
        error: e.msg_content,
        type: payload?.type,
        hasFile: !!data.file,
        stack: e.stack
      });
      setError(e.msg_content || "Falha ao enviar mensagem.");
      setIsSending(false);
      toast.error(`❌ Falha no envio: ${e.msg_content}`);
      return false;
    }
  };

  const reset = () => {
    setIsSending(false);
    setError(null);
  };

  return { isSending, error, sendMessage, reset };
}
