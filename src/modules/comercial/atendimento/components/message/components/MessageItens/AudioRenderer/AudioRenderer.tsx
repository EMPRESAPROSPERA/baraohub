import React, { useState } from 'react';
import { Download, Eye } from 'lucide-react';
import { safePreviewSrc, isWhatsAppCdnHost } from '../../../../../whatsapp-live/utils/safePreview';
import { AttachmentRendererProps } from '../../../utils/types';
import styles from './AudioRenderer.module.css';

export const AudioRenderer: React.FC<AttachmentRendererProps> = ({ attachment, isWhatsAppLink = false }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const audioSrc = safePreviewSrc(attachment.url);

  // === FALLBACK WHATSAPP CDN ===
  if (!audioSrc && attachment.url && isWhatsAppCdnHost(attachment.url)) {
    return (
      <div className={styles.fallbackMessage}>
        Prévia indisponível (WhatsApp CDN). Use "Visualizar" ou "Baixar".
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.audioWrapper}>
        <audio controls className={styles.audioControl}>
          {audioSrc && <source src={audioSrc} />}
          Seu navegador não suporta áudio.
        </audio>
        {!isWhatsAppLink && (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className={styles.expandButton}
            title="Ouvir em popup"
          >
            <Eye className={styles.expandIcon} />
          </button>
        )}
      </div>
      <div className={styles.footer}>
        <span className={styles.fileName}>
          {attachment.name || attachment.filename || 'Áudio'}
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
          aria-label="Player de áudio"
          tabIndex={0}
        >
          <div 
            className={styles.modalContent} 
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.stopPropagation();
              }
            }}
            role="presentation"
            tabIndex={0}
          >
            <audio controls autoPlay className={styles.modalAudio}>
              {audioSrc && <source src={audioSrc} />}
              Seu navegador não suporta áudio.
            </audio>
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
