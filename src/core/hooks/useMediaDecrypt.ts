import { useState, useCallback } from 'react';
import { MediaDecryptionService } from '@/modules/crm/comercial/atendimento/whatsapp-live/services';

interface DecryptMediaParams {
  messageId: string;
  attachmentUrl: string;
  mediaKey?: string;
  mimetype?: string;
  filename?: string;
  instanceName: string;
  serverUrl: string;
  apiKey: string;
}

interface DecryptMediaResult {
  success: boolean;
  url?: string;
  error?: string;
}

/**
 * Hook para descriptografar mídia com progresso
 */
export function useMediaDecrypt() {
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [decryptProgress, setDecryptProgress] = useState(0);

  const decryptMedia = useCallback(async (params: DecryptMediaParams): Promise<DecryptMediaResult> => {
    setIsDecrypting(true);
    setDecryptProgress(0);

    try {
      // Simular progresso
      const progressInterval = setInterval(() => {
        setDecryptProgress(prev => {
          if (prev >= 90) return prev;
          return prev + 10;
        });
      }, 200);

      const result = await MediaDecryptionService.decryptMediaUrl(
        params.attachmentUrl,
        params.instanceName,
        {
          messageId: params.messageId,
          mediaKey: params.mediaKey,
          mimetype: params.mimetype,
          filename: params.filename
        }
      );

      clearInterval(progressInterval);
      setDecryptProgress(100);

      if (result.success && result.decryptedUrl) {
        return {
          success: true,
          url: result.decryptedUrl
        };
      } else {
        return {
          success: false,
          error: result.error || 'Falha na descriptografia'
        };
      }
    } catch (error: any) {
      setDecryptProgress(0);
      return {
        success: false,
        error: error?.msg_content || error?.message || 'Erro desconhecido na descriptografia'
      };
    } finally {
      setIsDecrypting(false);
      setTimeout(() => setDecryptProgress(0), 500);
    }
  }, []);

  return {
    decryptMedia,
    isDecrypting,
    decryptProgress
  };
}

