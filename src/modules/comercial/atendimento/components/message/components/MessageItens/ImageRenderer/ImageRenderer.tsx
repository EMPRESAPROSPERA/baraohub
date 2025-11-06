import React, { useState, useEffect } from 'react';
import { AlertCircle, Download, Eye } from 'lucide-react';
import { useSupabaseImage } from '../../../../../../hooks/useSupabaseImage';
import { safePreviewSrc, isWhatsAppCdnHost } from '../../../../../whatsapp-live/utils/safePreview';
import { SafeImage } from '@/core/ui/library/SafeImage';
import { AttachmentRendererProps } from '../../../utils/types';
import styles from './ImageRenderer.module.css';

export const ImageRenderer: React.FC<AttachmentRendererProps> = ({ attachment }) => {
  const [imageError, setImageError] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const isSupabaseLink = attachment?.url?.includes('.supabase.co/storage/');
  
  // Processa thumbnail com fallback para diferentes formatos
  const base64Thumb = attachment?.jpegThumbnail || attachment?.crypto_metadata?.jpegThumbnail;
  const thumbnailUrl = base64Thumb
    ? base64Thumb.startsWith('data:image/') 
      ? base64Thumb 
      : `data:image/jpeg;base64,${base64Thumb.replace(/^data:image\/[^;]+;base64,/, '')}`
    : null;

  const {
    signedUrl,
    loading: imageLoading,
    error: imageSignedError,
  } = useSupabaseImage(isSupabaseLink ? attachment.url : null);

  const baseImageUrl = signedUrl || attachment.url;
  const imageSrc = safePreviewSrc(baseImageUrl);

  useEffect(() => {
    setImageError(false);
    setImageLoaded(false);
  }, [attachment.url]);

  // === FALLBACK WHATSAPP CDN ===
  if (!imageSrc && baseImageUrl && isWhatsAppCdnHost(baseImageUrl)) {
    return (
      <div className={styles.fallbackMessage}>
        Prévia indisponível (WhatsApp CDN). Use "Visualizar" ou "Baixar".
      </div>
    );
  }

  // === ERRO COM THUMBNAIL ===
  if ((imageError || imageSignedError) && thumbnailUrl) {
    return (
      <div className={styles.thumbnailContainer}>
        <div className={styles.thumbnailWrapper}>
          <img
            src={thumbnailUrl}
            alt="Miniatura"
            className={styles.thumbnailImage}
          />
          <div className={styles.thumbnailOverlay}>
            Imagem indisponível
          </div>
        </div>
      </div>
    );
  }

  // === ERRO SEM THUMBNAIL ===
  if ((imageError || imageSignedError) && !thumbnailUrl) {
    return (
      <div className={styles.errorContainer}>
        <AlertCircle className={styles.errorIcon} />
        <span className={styles.errorText}>
          Imagem corrompida ou expirada
        </span>
      </div>
    );
  }

  // === LOADING ===
  if (imageLoading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}></div>
        <span className={styles.loadingText}>Carregando imagem...</span>
      </div>
    );
  }

  // === IMAGEM COM MODAL ===
  return (
    <>
      <div className={styles.imageContainer}>
        <div 
          className={styles.imageWrapper}
          onClick={() => setIsModalOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsModalOpen(true);
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Abrir imagem em tela cheia"
        >
          <SafeImage
            src={imageSrc || baseImageUrl}
            alt="Imagem enviada"
            className={styles.image}
            onError={(e) => {
              const img = e.target as HTMLImageElement;
              console.error('Erro ao carregar imagem:', {
                url: imageSrc,
                naturalWidth: img.naturalWidth,
                naturalHeight: img.naturalHeight
              });
              setImageError(true);
            }}
            onLoad={() => {
              // Log removido para produção
              if (process.env.NODE_ENV === 'development') {
                console.log('Imagem carregada com sucesso:', imageSrc);
              }
              setImageLoaded(true);
            }}
            loading="lazy"
            whatsappFallback={
              <div className={styles.whatsappFallback}>
                <div className={styles.whatsappFallbackContent}>
                  <div className={styles.whatsappFallbackTitle}>📷 Imagem WhatsApp</div>
                  <div className={styles.whatsappFallbackSubtitle}>Prévia bloqueada</div>
                  <div className={styles.whatsappFallbackHint}>Use "Visualizar" para ver</div>
                </div>
              </div>
            }
          />
          
          {/* Overlay com ícones */}
          <div className={styles.imageOverlay}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                window.open(imageSrc, '_blank');
              }}
              className={styles.overlayButton}
              title="Abrir em nova aba"
            >
              <Eye className={styles.overlayIcon} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                const link = document.createElement('a');
                link.href = imageSrc || '';
                link.download = attachment.filename || 'imagem.jpg';
                link.click();
              }}
              className={styles.overlayButton}
              title="Baixar imagem"
            >
              <Download className={styles.overlayIcon} />
            </button>
          </div>
        </div>
      </div>

      {/* Modal para visualização em tela cheia */}
      {isModalOpen && (
        <div 
          className={styles.modal}
          onClick={() => setIsModalOpen(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setIsModalOpen(false);
            }
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Visualização de imagem"
          tabIndex={0}
        >
          <div className={styles.modalImageContainer}>
            <img
              src={imageSrc}
              alt="Imagem em tela cheia"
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
            <button
              onClick={() => setIsModalOpen(false)}
              className={styles.modalCloseButton}
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
};
