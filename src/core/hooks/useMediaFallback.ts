import { useState, useCallback } from 'react';
import { MediaDecryptionService } from '@/modules/crm/comercial/atendimento/whatsapp-live/services';

interface MediaRecoveryParams {
  attachmentUrl: string;
  instanceName: string;
  messageId?: string;
  maxRetries?: number;
}

interface MediaRecoveryResult {
  success: boolean;
  url?: string;
  error?: string;
  method?: string;
  attempt?: number;
}

/**
 * Hook para recuperação avançada de mídia (fallback)
 */
export function useMediaFallback() {
  const [isLoading, setIsLoading] = useState(false);
  const [currentAttempt, setCurrentAttempt] = useState(0);

  const attemptMediaRecovery = useCallback(async (
    params: MediaRecoveryParams
  ): Promise<MediaRecoveryResult> => {
    const maxRetries = params.maxRetries || 3;
    setIsLoading(true);
    setCurrentAttempt(0);

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      setCurrentAttempt(attempt);
      
      try {
        // Tentar diferentes métodos de recuperação
        const methods = [
          'direct', // Tentativa direta
          'alternative', // Método alternativo
          'legacy' // Método legado
        ];

        const method = methods[attempt - 1] || 'direct';

        const result = await MediaDecryptionService.decryptMediaUrl(
          params.attachmentUrl,
          params.instanceName,
          {
            messageId: params.messageId,
            method,
            retryAttempt: attempt
          }
        );

        if (result.success && result.decryptedUrl) {
          setIsLoading(false);
          setCurrentAttempt(0);
          return {
            success: true,
            url: result.decryptedUrl,
            method,
            attempt
          };
        }

        // Aguardar antes da próxima tentativa
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
      } catch (error: any) {
        if (attempt === maxRetries) {
          setIsLoading(false);
          setCurrentAttempt(0);
          return {
            success: false,
            error: error?.msg_content || error?.message || 'Falha na recuperação após todas as tentativas',
            attempt
          };
        }
      }
    }

    setIsLoading(false);
    setCurrentAttempt(0);
    return {
      success: false,
      error: 'Falha na recuperação após todas as tentativas',
      attempt: maxRetries
    };
  }, []);

  return {
    attemptMediaRecovery,
    isLoading,
    currentAttempt
  };
}

