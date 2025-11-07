import { LiveMsg } from "@/modules/crm/comercial/atendimento/whatsapp-live/types/LiveMsg";
import { debug } from '@/core/modules/debug-control';

export type MediaAspectPattern = 
  | 'portrait'    // em pé (altura > largura)
  | 'landscape'   // deitado (largura > altura)  
  | 'square'      // quadrado (altura ≈ largura)
  | 'unknown';    // sem dimensões ou padrão indefinido

export type MediaSizeInfo = {
  pattern: MediaAspectPattern;
  fixedHeight: number;
  aspectRatio?: number;
};

/**
 * Determina o padrão de aspect ratio e altura fixa para mídia
 */
export function getMediaSizeInfo(message: LiveMsg): MediaSizeInfo {
  const { messageType, width, height, duration } = message;
  
  // Áudio sempre tem altura fixa pequena
  if (messageType === 'audio') {
    return {
      pattern: 'landscape',
      fixedHeight: 60 // player de áudio compacto
    };
  }
  
  // Documento sempre tem altura fixa
  if (messageType === 'document') {
    return {
      pattern: 'landscape', 
      fixedHeight: 80 // card de documento
    };
  }
  
  // Se não tem dimensões, usar fallback baseado no tipo
  if (!width || !height) {
    if (messageType === 'image') {
      return { pattern: 'unknown', fixedHeight: 200 }; // fallback para imagem
    }
    if (messageType === 'video') {
      return { pattern: 'unknown', fixedHeight: 220 }; // fallback para vídeo
    }
    return { pattern: 'unknown', fixedHeight: 120 };
  }
  
  const aspectRatio = width / height;
  
  // Definir padrões baseados no aspect ratio
  let pattern: MediaAspectPattern;
  let baseHeight: number;
  
  if (aspectRatio > 1.3) {
    // Landscape - largura bem maior que altura
    pattern = 'landscape';
    baseHeight = messageType === 'video' ? 180 : 160;
  } else if (aspectRatio < 0.75) {
    // Portrait - altura bem maior que largura  
    pattern = 'portrait';
    baseHeight = messageType === 'video' ? 280 : 260;
  } else {
    // Square/quase quadrado - proporções similares
    pattern = 'square';
    baseHeight = messageType === 'video' ? 200 : 180;
  }
  
  return {
    pattern,
    fixedHeight: baseHeight,
    aspectRatio
  };
}

/**
 * Calcula altura total incluindo padding e margem do MessageItem
 */
export function calculateTotalMessageHeight(message: LiveMsg): number {
  const mediaInfo = getMediaSizeInfo(message);
  const baseMessagePadding = 100; // padding do MessageItem (py-4 mb-2 + conteúdo)
  
  // Mensagem só texto
  if (message.messageType === 'text') {
    const textLength = message.text?.length || 0;
    const estimatedLines = Math.max(1, Math.ceil(textLength / 40));
    return baseMessagePadding + (estimatedLines * 20);
  }
  
  // Mensagem com mídia
  return baseMessagePadding + mediaInfo.fixedHeight;
}

/**
 * Debug: mostra informações do aspect ratio
 */
export function debugMediaAspectRatio(message: LiveMsg): void {
  if (process.env.NODE_ENV !== 'development') return;
  
  const info = getMediaSizeInfo(message);
  debug.media('📐 Media Aspect Debug:', {
    msgId: message.msgId?.slice(-6),
    type: message.messageType,
    dimensions: message.width && message.height ? `${message.width}x${message.height}` : 'unknown',
    pattern: info.pattern,
    fixedHeight: info.fixedHeight,
    aspectRatio: info.aspectRatio?.toFixed(2)
  });
}
