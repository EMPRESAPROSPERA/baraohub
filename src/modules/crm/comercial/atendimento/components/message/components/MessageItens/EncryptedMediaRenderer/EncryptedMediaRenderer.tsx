import React, { useState, useEffect } from 'react';
import { Download, Lock, Play, FileText, Image, Video, Music, RefreshCw } from 'lucide-react';
import { useMediaDecrypt } from '@/core/hooks/useMediaDecrypt';
import { useIntegrationConfig } from '@/modules/sistema/configuracoes/hooks/useIntegrationConfig';
import { useMediaFallback } from '@/core/hooks/useMediaFallback';
import { EncryptedMediaRendererProps } from '../../../utils/types';
import styles from './EncryptedMediaRenderer.module.css';

export const EncryptedMediaRenderer: React.FC<EncryptedMediaRendererProps> = ({
  message,
  attachment,
  messageType
}) => {
  const [isDecrypted, setIsDecrypted] = useState(false);
  const [decryptedUrl, setDecryptedUrl] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { decryptMedia, isDecrypting, decryptProgress } = useMediaDecrypt();
  const { config: integrationConfig, loading: configLoading, error: configError } = useIntegrationConfig(message.conversation_id);
  const { attemptMediaRecovery, isLoading: isFallbackLoading, currentAttempt } = useMediaFallback();

  // Verificar se já está descriptografado
  useEffect(() => {
    if (attachment?.decrypted_url) {
      setDecryptedUrl(attachment.decrypted_url);
      setIsDecrypted(true);
    }
  }, [attachment]);

  const handleDecrypt = async (retryAttempt = 0) => {
    const maxRetries = 2;
    
    // Aceitar URL direta OU directPath (WhatsApp)
    const rawUrl: string | null = (
      attachment?.url && typeof attachment.url === 'string' && attachment.url.length > 0
        ? attachment.url
        : (attachment?.directPath && typeof attachment.directPath === 'string'
            ? (attachment.directPath.startsWith('http')
                ? attachment.directPath
                : `https://mmg.whatsapp.net${attachment.directPath}`)
            : null)
    );

    if (!message?.id || !rawUrl) {
      setError('Dados insuficientes para descriptografia (url/directPath ausente)');
      return;
    }

    if (!integrationConfig) {
      setError('Configuração da integração não encontrada');
      return;
    }

    try {
      setError(null);
      console.log(`🔓 Tentativa ${retryAttempt + 1}/${maxRetries + 1} de descriptografia:`, {
        messageId: message.id,
        url: rawUrl.substring(0, 100) + '...',
        hasMediaKey: !!attachment.mediaKey,
        instanceName: integrationConfig.instanceName
      });

      const result = await decryptMedia({
        messageId: message.id,
        attachmentUrl: rawUrl,
        mediaKey: attachment.mediaKey,
        mimetype: attachment.mimetype || 'application/octet-stream',
        filename: attachment.filename,
        instanceName: integrationConfig.instanceName,
        serverUrl: integrationConfig.serverUrl,
        apiKey: integrationConfig.apiKey
      });

      if (result.success && result.url) {
        setDecryptedUrl(result.url);
        setIsDecrypted(true);
        console.log('✅ Mídia descriptografada com sucesso');
      } else {
        console.warn(`⚠️ Tentativa ${retryAttempt + 1} falhou:`, result.error);
        
        // Retry automático com delay exponencial
        if (retryAttempt < maxRetries) {
          const delay = Math.pow(2, retryAttempt) * 1000; // 1s, 2s, 4s
          console.log(`🔄 Reagendando tentativa ${retryAttempt + 2} em ${delay}ms...`);
          
          setTimeout(() => {
            handleDecrypt(retryAttempt + 1);
          }, delay);
        } else {
          setError(result.error || 'Falha na descriptografia após todas as tentativas');
        }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.msg_content : 'Erro desconhecido';
      console.error(`❌ Erro na tentativa ${retryAttempt + 1}:`, errorMessage);
      
      // Retry para erros de rede/timeout
      if (retryAttempt < maxRetries && (
        errorMessage.includes('timeout') || 
        errorMessage.includes('network') ||
        errorMessage.includes('fetch')
      )) {
        const delay = Math.pow(2, retryAttempt) * 1000;
        console.log(`🔄 Erro de rede, reagendando tentativa ${retryAttempt + 2} em ${delay}ms...`);
        
        setTimeout(() => {
          handleDecrypt(retryAttempt + 1);
        }, delay);
      } else {
        // Se todas as tentativas normais falharam, tentar fallback avançado
        handleFallbackRecovery();
      }
    }
  };

  const handleFallbackRecovery = async () => {
    const rawUrl = attachment?.url || (attachment?.directPath ? `https://mmg.whatsapp.net${attachment.directPath}` : null);
    
    if (!rawUrl || !integrationConfig) {
      setError('Dados insuficientes para recuperação via fallback');
      return;
    }

    try {
      console.log('🆘 Iniciando recuperação via fallback avançado...');
      setError(null);

      const fallbackResult = await attemptMediaRecovery({
        attachmentUrl: rawUrl,
        instanceName: integrationConfig.instanceName,
        messageId: message?.id,
        maxRetries: 3
      });

      if (fallbackResult.success && fallbackResult.url) {
        setDecryptedUrl(fallbackResult.url);
        setIsDecrypted(true);
        console.log(`✅ Fallback bem-sucedido via ${fallbackResult.method} (tentativa ${fallbackResult.attempt})`);
      } else {
        setError(`Fallback falhou: ${fallbackResult.error}`);
      }
    } catch (err) {
      setError(`Erro no fallback: ${err instanceof Error ? err.msg_content : 'Erro desconhecido'}`);
    }
  };

  const getMediaIcon = () => {
    switch (messageType) {
      case 'image': return <Image className="h-4 w-4" />;
      case 'video': return <Video className="h-4 w-4" />;
      case 'audio': return <Music className="h-4 w-4" />;
      case 'document': return <FileText className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  const getMediaTypeLabel = () => {
    switch (messageType) {
      case 'image': return 'Imagem';
      case 'video': return 'Vídeo';
      case 'audio': return 'Áudio';
      case 'document': return 'Documento';
      default: return 'Arquivo';
    }
  };

  // Renderizar preview se já descriptografado
  if (isDecrypted && decryptedUrl) {
    return (
      <div className={styles.container}>
        {messageType === 'image' && (
          <img
            src={decryptedUrl}
            alt="Preview"
            className={styles.previewImage}
            onClick={() => setShowPreview(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setShowPreview(true);
              }
            }}
            role="button"
            tabIndex={0}
            aria-label="Abrir preview da imagem"
          />
        )}
        
        {messageType === 'video' && (
          <video
            controls
            className={styles.previewVideo}
            src={decryptedUrl}
          >
            Seu navegador não suporta vídeo.
          </video>
        )}
        
        {messageType === 'audio' && (
          <audio
            controls
            className={styles.previewAudio}
            src={decryptedUrl}
          >
            Seu navegador não suporta áudio.
          </audio>
        )}
        
        {messageType === 'document' && (
          <div className={styles.previewDocument}>
            {getMediaIcon()}
            <span className={styles.documentName}>{attachment.filename || 'Documento'}</span>
            <a
              href={decryptedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.documentDownload}
            >
              Baixar
            </a>
          </div>
        )}

        {/* Modal de preview para imagens */}
        {showPreview && messageType === 'image' && (
          <div
            className={styles.modal}
            onClick={() => setShowPreview(false)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setShowPreview(false);
              }
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Preview de imagem"
            tabIndex={0}
          >
            <img
              src={decryptedUrl}
              alt="Preview expandido"
              className={styles.modalImage}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                }
              }}
              role="img"
              tabIndex={0}
            />
          </div>
        )}
      </div>
    );
  }

  // Renderizar estado criptografado
  return (
    <div className={styles.container}>
      <div className={styles.encryptedContainer}>
        <Lock className={styles.lockIcon} />
        
        <div className={styles.encryptedInfo}>
          <div className={styles.encryptedHeader}>
            {getMediaIcon()}
            <span className={styles.mediaTitle}>
              {getMediaTypeLabel()} Criptografado
            </span>
          </div>
          
          {attachment.filename && (
            <p className={styles.fileName}>
              {attachment.filename}
            </p>
          )}
          
          {attachment.fileLength && (
            <p className={styles.fileSize}>
              {Math.round(parseInt(String(attachment.fileLength)) / 1024)} KB
            </p>
          )}
        </div>

        <div className={styles.actions}>
          {(isDecrypting || isFallbackLoading) ? (
            <div className={styles.loadingWrapper}>
              <div className={styles.spinner}></div>
              <span className={styles.loadingText}>
                {isFallbackLoading ? `Fallback ${currentAttempt}/3` : `${decryptProgress}%`}
              </span>
            </div>
          ) : configLoading ? (
            <div className={styles.loadingWrapper}>
              <div className={styles.spinner}></div>
              <span className={styles.loadingText}>
                Carregando...
              </span>
            </div>
          ) : (
            <div className={styles.buttonGroup}>
              <button
                onClick={() => handleDecrypt()}
                disabled={isDecrypting || isFallbackLoading || configLoading || !integrationConfig}
                className={styles.decryptButton}
              >
                <Download className={styles.buttonIcon} />
                Descriptografar
              </button>
              {error && (
                <button
                  onClick={handleFallbackRecovery}
                  disabled={isDecrypting || isFallbackLoading || configLoading || !integrationConfig}
                  className={styles.retryButton}
                  title="Tentar recuperação avançada"
                >
                  <RefreshCw className={styles.buttonIcon} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {(error || configError) && (
        <div className={styles.error}>
          {error || configError}
        </div>
      )}
    </div>
  );
};
