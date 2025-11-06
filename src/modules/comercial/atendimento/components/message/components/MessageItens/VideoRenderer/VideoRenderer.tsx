import React, { useState } from 'react';
import { Download, Eye } from 'lucide-react';
import { safePreviewSrc, isWhatsAppCdnHost } from '../../../../../whatsapp-live/utils/safePreview';
import { AttachmentRendererProps } from '../../../utils/types';
import styles from './VideoRenderer.module.css';

export const VideoRenderer: React.FC<AttachmentRendererProps> = ({ attachment, isWhatsAppLink = false }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const videoSrc = safePreviewSrc(attachment.url);

  // === FALLBACK WHATSAPP CDN ===
  if (!videoSrc && attachment.url && isWhatsAppCdnHost(attachment.url)) {
    return (
      <div className={styles.fallbackMessage}>
        Prévia indisponível (WhatsApp CDN). Use "Visualizar" ou "Baixar".
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.videoWrapper}>
        <video
          controls
          className={styles.videoControl}
        >
          {videoSrc && <source src={videoSrc} />}
          Seu navegador não suporta vídeo.
        </video>
        {!isWhatsAppLink && (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className={styles.expandButton}
            title="Ver em popup"
          >
            <Eye className={styles.expandIcon} />
          </button>
        )}
      </div>
      <div className={styles.footer}>
        <span className={styles.fileName}>
          {attachment.name || attachment.filename || 'Vídeo'}
        </span>
        {!isWhatsAppLink ? (
          <a
            href={attachment.url}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.downloadLink}
          >
            Baixar
          </a>
        ) : (
          <span className={styles.expiredLabel}>Link expirado</span>
        )}
      </div>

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
          aria-label="Player de vídeo"
          tabIndex={0}
        >
          <div 
            className={styles.modalContent}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.stopPropagation();
              }
            }}
            role="presentation"
            tabIndex={0}
          >
            <video
              controls
              autoPlay
              className={styles.modalVideo}
              onClick={(e) => e.stopPropagation()}
            >
              {videoSrc && <source src={videoSrc} />}
              Seu navegador não suporta vídeo.
            </video>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className={styles.modalCloseButton}
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
