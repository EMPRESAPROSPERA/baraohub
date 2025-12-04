/**
 * Utilitário para baixar mídia como BLOB (bypass de cache)
 * Usado para contornar problemas de CORS e cache com URLs do WhatsApp
 */

import { debug } from '@/core/modules/debug-control';

export type MediaKind = 'audio' | 'image' | 'video';

interface FetchObjectUrlResult {
  objectUrl: string;
  mime: string;
}

const guessMime = (kind: MediaKind): string => {
  switch (kind) {
    case 'image':
      return 'image/jpeg';
    case 'video':
      return 'video/mp4';
    case 'audio':
    default:
      return 'audio/ogg';
  }
};

/**
 * Baixa uma URL remota e converte para object URL
 * @param remoteUrl URL remota para baixar
 * @param kind Tipo de mídia para headers apropriados
 * @returns Object com objectUrl e mime type
 */
export async function fetchObjectUrl(
  remoteUrl: string, 
  kind: MediaKind
): Promise<FetchObjectUrlResult> {
  if (!remoteUrl) {
    throw new Error('URL remota é obrigatória');
  }

  // Se já é uma URL local, não refazer fetch
  if (remoteUrl.startsWith('blob:') || remoteUrl.startsWith('data:')) {
    return { objectUrl: remoteUrl, mime: guessMime(kind) };
  }

  // Adicionar query-buster para evitar cache
  const url = new URL(remoteUrl, typeof location !== 'undefined' ? location.origin : undefined);
  url.searchParams.set('_ts', Date.now().toString());

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    // Tratar respostas opacas (CORS bloqueado)
    if (response.type === 'opaque') {
      throw new Error('Resposta cross-origin opaca; usar URL local (blob) ou proxy autorizado');
    }

    // Converter para blob
    const blob = await response.blob();

    // Detectar mime type da resposta ou do blob
    const contentType = response.headers.get('content-type') || blob.type;
    const mime = contentType || guessMime(kind);

    // Criar object URL
    const objectUrl = URL.createObjectURL(blob);

    return { objectUrl, mime };
  } catch (error) {
    console.error(`❌ Erro ao baixar mídia: ${remoteUrl}`, error);
    throw new Error(`Falha ao baixar mídia: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
  }
}

/**
 * Revoga uma object URL para liberar memória
 * @param url Object URL para revogar (pode ser undefined)
 */
export function revokeObjectUrl(url?: string): void {
  if (url && url.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(url);
      debug.media('🗑️ Object URL revogada', { 
        url: url.substring(0, 50) + '...',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      debug.media('⚠️ Erro ao revogar Object URL', error);
    }
  }
}

// Nota: Hook React removido para evitar problemas de dependência
// Use o padrão useState/useEffect diretamente nos componentes que precisarem
