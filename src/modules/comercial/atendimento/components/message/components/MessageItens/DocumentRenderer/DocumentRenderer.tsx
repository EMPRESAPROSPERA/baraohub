import React, { useState } from 'react';
import { FileText } from 'lucide-react';
import { safePreviewSrc, isWhatsAppCdnHost } from '../../../../../whatsapp-live/utils/safePreview';
import { AttachmentRendererProps } from '../../../utils/types';
import styles from './DocumentRenderer.module.css';

export const DocumentRenderer: React.FC<AttachmentRendererProps> = ({ attachment, isWhatsAppLink = false }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const documentSrc = safePreviewSrc(attachment.url);

  const isPreviewable = typeof attachment?.mimetype === 'string' && (
    attachment.mimetype.startsWith('image/') ||
    attachment.mimetype === 'application/pdf'
  );

  // === FALLBACK WHATSAPP CDN ===
  if (!documentSrc && attachment.url && isWhatsAppCdnHost(attachment.url)) {
    return (
      <div className={styles.fallbackMessage}>
        Prévia indisponível (WhatsApp CDN). Use "Visualizar" ou "Baixar".
      </div>
    );
  }

  return (
    <>
      <div className={styles.container}>
        <FileText className={styles.icon} />
        <span className={styles.fileName}>
          {attachment.name || attachment.filename || 'Documento'}
        </span>
        {!isWhatsAppLink && (
          <button
            type="button"
            className={styles.viewButton}
            onClick={() => setIsModalOpen(true)}
          >
            Visualizar
          </button>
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
          aria-label="Visualizador de documento"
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
            {isPreviewable ? (
              attachment.mimetype?.startsWith('image/') ? (
                <img src={documentSrc || attachment.url} alt="Documento" className={styles.previewImage} />
              ) : (
                <iframe src={documentSrc || attachment.url} className={styles.previewIframe} />
              )
            ) : (
              <div className={styles.noPreview}>Pré-visualização não disponível</div>
            )}
            <div className={styles.modalActions}>
              <a
                href={attachment.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.openButton}
              >
                Abrir em nova aba
              </a>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className={styles.closeButton}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
