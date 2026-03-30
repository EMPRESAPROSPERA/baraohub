/**
 * Bloqueador Simples de Mídias WhatsApp
 * Versão simplificada para evitar erros de "Illegal invocation"
 */

import { debug } from '@/core/modules/debug-control';

// URLs bloqueadas
const blockedUrls = new Set<string>();

// Verificar se é URL do WhatsApp
const isWhatsAppMediaUrl = (url: string): boolean => {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return hostname.endsWith('.whatsapp.net');
  } catch {
    return false;
  }
};

// Interceptar apenas fetch (mais seguro)
const originalFetch = window.fetch;

window.fetch = async function(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = typeof input === 'string' ? input : input.toString();
  
  if (isWhatsAppMediaUrl(url)) {
    blockedUrls.add(url);
    debug.api('🚫 Bloqueando requisição WhatsApp CDN', { 
      url: url.slice(0, 80) + '...',
      blockedCount: blockedUrls.size
    });
    
    // Retornar resposta simulada sem erro
    return Promise.resolve(new Response('', {
      status: 200, // Usar 200 para evitar logs de erro
      statusText: 'OK - WhatsApp CDN blocked',
      headers: new Headers({
        'Content-Type': 'text/plain',
        'X-Blocked-By': 'MediaBlocker'
      })
    }));
  }

  return originalFetch.call(this, input, init);
};

// Interface simples para controle
const simpleMediaBlocker = {
  getStats() {
    return {
      interceptedCount: blockedUrls.size,
      interceptedUrls: Array.from(blockedUrls).slice(0, 10)
    };
  },
  
  clearCache() {
    blockedUrls.clear();
    debug.info('Cache de URLs bloqueadas limpo');
  },
  
  restore() {
    window.fetch = originalFetch;
    debug.info('Fetch original restaurado');
  }
};

// Expor globalmente
if (typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).simpleMediaBlocker = simpleMediaBlocker;
}

debug.info('Bloqueador simples de mídias WhatsApp ativado');

export { simpleMediaBlocker };
