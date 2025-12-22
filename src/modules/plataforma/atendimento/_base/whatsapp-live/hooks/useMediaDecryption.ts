import { useCallback, useEffect, useState } from "react";
import { MediaDecryptionService } from "../services/index";
import { MediaDecryptionResult } from "../types/index";
import { debug } from '@/core/modules/debug-control';

interface UseMediaDecryptionReturn {
  // Estado
  isDecrypting: boolean;
  decryptedUrl: string | null;
  error: string | null;
  
  // Ações
  decryptMedia: (mediaUrl: string, instance: string, messageData?: unknown) => Promise<void>;
  reset: () => void;
}

export function useMediaDecryption(
  initialUrl?: string,
  instance?: string
): UseMediaDecryptionReturn {
  // Estados
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [decryptedUrl, setDecryptedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  /**
   * Descriptografar mídia
   */
  const decryptMedia = useCallback(async (
    mediaUrl: string, 
    instanceName: string, 
    messageData?: unknown
  ) => {
    if (!mediaUrl || !instanceName) {
      setError('URL ou instância inválida');
      return;
    }

    // Se a URL já está descriptografada, usar diretamente
    if (mediaUrl.startsWith('data:') || mediaUrl.startsWith('blob:') || 
        (mediaUrl.startsWith('http') && !mediaUrl.includes('encrypted'))) {
      setDecryptedUrl(mediaUrl);
      setError(null);
      return;
    }

    setIsDecrypting(true);
    setError(null);

    try {
      // Descriptografando mídia individual
      
      const result = await MediaDecryptionService.decryptMediaUrl(
        mediaUrl,
        instanceName,
        messageData
      );

      if (result.success) {
        setDecryptedUrl(result.decryptedUrl);
        debug.media('✅ Mídia descriptografada com sucesso', { 
          originalUrl: mediaUrl.substring(0, 50) + '...',
          decryptedUrl: result.decryptedUrl.substring(0, 50) + '...'
        });
      } else {
        setError(result.error || 'Falha na descriptografia');
        setDecryptedUrl(mediaUrl); // Fallback para URL original
        debug.media('⚠️ Falha na descriptografia', { error: result.error });
      }

    } catch (err: unknown) {
      const errorMessage = err.msg_content || 'Erro desconhecido na descriptografia';
      setError(errorMessage);
      setDecryptedUrl(mediaUrl); // Fallback para URL original
      debug.media('❌ Erro na descriptografia', err);
    } finally {
      setIsDecrypting(false);
    }
  }, []);

  /**
   * Resetar estado
   */
  const reset = useCallback(() => {
    setIsDecrypting(false);
    setDecryptedUrl(null);
    setError(null);
  }, []);

  /**
   * Auto-descriptografar se URL inicial fornecida
   */
  useEffect(() => {
    if (initialUrl && instance) {
      decryptMedia(initialUrl, instance);
    }
  }, [initialUrl, instance, decryptMedia]);

  return {
    // Estado
    isDecrypting,
    decryptedUrl,
    error,
    
    // Ações
    decryptMedia,
    reset
  };
}
