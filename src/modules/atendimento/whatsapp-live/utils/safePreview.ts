// src/modules/whatsapp-live/utils/safePreview.ts
export const isWhatsAppCdnHost = (url?: string) => {
  if (!url) return false;
  try {
    return new URL(url).hostname.toLowerCase().endsWith('.whatsapp.net');
  } catch {
    return false;
  }
};

/**
 * Retorna o src seguro para preview (imagens/vídeos/áudios).
 * - Se a URL for do CDN do WhatsApp (expira), retorna `undefined` para evitar 404.
 * - Se ainda não estiver em viewport (lazy), também retorna `undefined`.
 */
export const safePreviewSrc = (url?: string, inView?: boolean) => {
  if (!url) return undefined;
  if (inView === false) return undefined;
  if (isWhatsAppCdnHost(url)) return undefined;
  return url;
};