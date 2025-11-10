import React, { useState, useEffect } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { MessageAttachment, MessageType } from '../../../utils/types';
import styles from './ImageDebug.module.css';

interface ImageDebugProps {
  attachment: MessageAttachment;
  message: MessageType;
}

export const ImageDebug = ({ attachment, message }: ImageDebugProps) => {
  const [showDebug, setShowDebug] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageInfo, setImageInfo] = useState<{
    naturalWidth: number;
    naturalHeight: number;
    complete: boolean;
    src: string;
  } | null>(null);

  const isSupabaseLink = attachment?.url?.includes('.supabase.co/storage/');
  const isWhatsAppLink = attachment?.url?.includes('mmg.whatsapp.net');
  const isEncrypted = attachment?.url?.includes('mmg.whatsapp.net') || 
                     attachment?.mediaKey || 
                     attachment?.fileEncSha256 ||
                     (attachment?.url && !attachment?.url?.includes('.supabase.co') && !attachment?.url?.includes('http'));

  useEffect(() => {
    // Debug info removido para produção - usar apenas em desenvolvimento
    if (process.env.NODE_ENV === 'development') {
      console.log('🔍 ImageDebug - Análise completa:', {
        messageId: message.id,
        messageType: message.msg_type,
        attachment: {
          url: attachment?.url,
          type: attachment?.type,
          mimetype: attachment?.mimetype,
          filename: attachment?.filename,
          fileLength: attachment?.fileLength,
          mediaKey: attachment?.mediaKey,
          fileEncSha256: attachment?.fileEncSha256,
          jpegThumbnail: attachment?.jpegThumbnail ? 'EXISTS' : 'NULL',
          crypto_metadata: attachment?.crypto_metadata ? 'EXISTS' : 'NULL'
        },
        flags: {
          isSupabaseLink,
          isWhatsAppLink,
          isEncrypted,
          hasUrl: !!attachment?.url,
          hasThumbnail: !!attachment?.jpegThumbnail
        }
      });
    }
  }, [attachment, message, isSupabaseLink, isWhatsAppLink, isEncrypted]);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setImageInfo({
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      complete: img.complete,
      src: img.src
    });
    setImageLoaded(true);
    // Log removido para produção
    if (process.env.NODE_ENV === 'development') {
      console.log('✅ Imagem carregada com sucesso:', {
        src: img.src,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight
      });
    }
  };

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setImageError(true);
    // Log de erro mantido para debugging
    console.error('❌ Erro ao carregar imagem:', {
      src: img.src,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      error: 'Image failed to load'
    });
  };

  return (
    <div className={styles.container}>
      {/* Debug Toggle */}
      <button
        onClick={() => setShowDebug(!showDebug)}
        className={styles.debugToggle}
      >
        {showDebug ? <EyeOff className={styles.debugIcon} /> : <Eye className={styles.debugIcon} />}
        Debug Info
      </button>

      {/* Debug Info */}
      {showDebug && (
        <div className={styles.debugInfo}>
          <div className={styles.debugGrid}>
            <div>
              <strong>URL:</strong> {attachment?.url || 'NULL'}
            </div>
            <div>
              <strong>Tipo:</strong> {attachment?.type || 'NULL'}
            </div>
            <div>
              <strong>MIME:</strong> {attachment?.mimetype || 'NULL'}
            </div>
            <div>
              <strong>Arquivo:</strong> {attachment?.filename || 'NULL'}
            </div>
            <div>
              <strong>Supabase:</strong> {isSupabaseLink ? '✅' : '❌'}
            </div>
            <div>
              <strong>WhatsApp:</strong> {isWhatsAppLink ? '✅' : '❌'}
            </div>
            <div>
              <strong>Criptografada:</strong> {isEncrypted ? '✅' : '❌'}
            </div>
            <div>
              <strong>Thumbnail:</strong> {attachment?.jpegThumbnail ? '✅' : '❌'}
            </div>
            <div>
              <strong>MediaKey:</strong> {attachment?.mediaKey ? '✅' : '❌'}
            </div>
            <div>
              <strong>FileEncSha256:</strong> {attachment?.fileEncSha256 ? '✅' : '❌'}
            </div>
          </div>
          {imageInfo && (
            <div className={styles.debugImageInfo}>
              <strong>Info da Imagem:</strong>
              <div>Largura: {imageInfo.naturalWidth}px</div>
              <div>Altura: {imageInfo.naturalHeight}px</div>
              <div>Completa: {imageInfo.complete ? '✅' : '❌'}</div>
            </div>
          )}
        </div>
      )}

      {/* Imagem */}
      <div className={styles.imageWrapper}>
        <img
          src={attachment?.url}
          alt="Debug"
          className={styles.image}
          onLoad={handleImageLoad}
          onError={handleImageError}
          loading="lazy"
        />
        
        {/* Status Overlay */}
        <div className={styles.statusOverlay}>
          {imageLoaded && <span className={`${styles.statusBadge} ${styles.statusSuccess}`}>✅</span>}
          {imageError && <span className={`${styles.statusBadge} ${styles.statusError}`}>❌</span>}
          {!imageLoaded && !imageError && <span className={`${styles.statusBadge} ${styles.statusLoading}`}>⏳</span>}
        </div>
      </div>

      {/* Error Display */}
      {imageError && (
        <div className={styles.errorDisplay}>
          <div className={styles.errorHeader}>
            <AlertCircle className={styles.errorIcon} />
            <span>Erro ao carregar imagem</span>
          </div>
          <div className={styles.errorUrl}>
            URL: {attachment?.url}
          </div>
        </div>
      )}
    </div>
  );
};
