/**
 * Utilitário para baixar mídia como BLOB (bypass de cache)
 * Usado para contornar problemas de CORS e cache com URLs do WhatsApp
 */

import { debug } from '@/core/modules/debug-control';
import { supabase } from '@/integrations/supabase/client';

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
 * Detecta se uma URL é do Supabase Storage
 */
function isSupabaseStorageUrl(url: string): boolean {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.includes('supabase.co') && urlObj.pathname.includes('/storage/v1/object');
  } catch {
    return false;
  }
}

/**
 * Extrai bucket e path de uma URL do Supabase Storage
 */
function parseSupabaseStorageUrl(url: string): { bucket: string; path: string } | null {
  try {
    const urlObj = new URL(url);
    // Formato: /storage/v1/object/public/{bucket}/{path}
    // ou: /storage/v1/object/sign/{bucket}/{path}?token=...
    // ou: https://{project}.supabase.co/storage/v1/object/public/{bucket}/{path}
    const match = urlObj.pathname.match(/\/storage\/v1\/object\/(public|sign)\/([^\/]+)\/(.+)/);
    if (match) {
      // Remover query params do path se houver
      let path = match[3];
      if (path.includes('?')) {
        path = path.split('?')[0];
      }
      return {
        bucket: match[2],
        path: decodeURIComponent(path)
      };
    }
  } catch {
    // Ignorar erros de parsing
  }
  return null;
}

/**
 * Tenta obter URL pública ou assinada do Supabase Storage
 */
async function getSupabaseStorageUrl(remoteUrl: string): Promise<string | null> {
  try {
    const parsed = parseSupabaseStorageUrl(remoteUrl);
    if (!parsed) {
      return null;
    }

    debug.media('🔍 Detectada URL do Supabase Storage, tentando obter URL pública/assinada', {
      bucket: parsed.bucket,
      path: parsed.path.substring(0, 50) + '...'
    });

    // Primeiro, tentar obter URL pública
    const { data: publicUrlData } = supabase.storage
      .from(parsed.bucket)
      .getPublicUrl(parsed.path);

    if (publicUrlData?.publicUrl) {
      // Testar se a URL pública é acessível
      try {
        const testResponse = await fetch(publicUrlData.publicUrl, { method: 'HEAD' });
        if (testResponse.ok) {
          debug.media('✅ URL pública do Supabase Storage é acessível');
          return publicUrlData.publicUrl;
        }
      } catch {
        // URL pública não acessível, tentar URL assinada
      }
    }

    // Se URL pública não funcionar, tentar criar URL assinada (válida por 1 hora)
    const { data: signedUrlData, error: signedError } = await supabase.storage
      .from(parsed.bucket)
      .createSignedUrl(parsed.path, 3600); // 1 hora

    if (!signedError && signedUrlData?.signedUrl) {
      debug.media('✅ URL assinada do Supabase Storage criada com sucesso');
      return signedUrlData.signedUrl;
    }

    debug.media('⚠️ Não foi possível obter URL pública ou assinada do Supabase Storage', {
      error: signedError?.message
    });

    return null;
  } catch (error) {
    debug.media('⚠️ Erro ao processar URL do Supabase Storage', { error });
    return null;
  }
}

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

  // 🔹 CORREÇÃO: Tratar URLs do Supabase Storage
  let finalUrl = remoteUrl;
  if (isSupabaseStorageUrl(remoteUrl)) {
    const storageUrl = await getSupabaseStorageUrl(remoteUrl);
    if (storageUrl) {
      finalUrl = storageUrl;
      debug.media('✅ Usando URL processada do Supabase Storage');
    } else {
      debug.media('⚠️ Não foi possível processar URL do Supabase Storage, tentando URL original');
    }
  }

  // Adicionar query-buster para evitar cache
  const url = new URL(finalUrl, typeof location !== 'undefined' ? location.origin : undefined);
  url.searchParams.set('_ts', Date.now().toString());

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      cache: 'no-store',
    });

    if (!response.ok) {
      // Mensagem de erro mais específica para HTTP 400
      if (response.status === 400) {
        const errorText = await response.text().catch(() => '');
        debug.media('❌ HTTP 400 ao baixar mídia', {
          url: remoteUrl.substring(0, 100) + '...',
          errorText: errorText.substring(0, 200),
          isSupabaseStorage: isSupabaseStorageUrl(remoteUrl)
        });
        
        if (isSupabaseStorageUrl(remoteUrl)) {
          throw new Error('HTTP 400: Arquivo não encontrado no bucket ou sem permissão de acesso. Verifique se o arquivo existe e se o bucket permite acesso público.');
        } else {
          throw new Error(`HTTP 400: Requisição inválida. ${errorText ? `Detalhes: ${errorText.substring(0, 100)}` : 'Verifique se a URL está correta e acessível.'}`);
        }
      }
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

    debug.media('✅ Mídia baixada com sucesso', {
      url: remoteUrl.substring(0, 50) + '...',
      mime,
      size: blob.size
    });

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
