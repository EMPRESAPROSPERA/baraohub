/**
 * Cache global para URLs de mídia descriptografadas
 * Evita reprocessamento quando componentes são remontados pela virtualização
 */

import { debug } from '@/core/modules/debug-control';

type MediaCacheEntry = {
  objectUrl: string;
  timestamp: number;
  mediaUrl: string;
  retryCount: number;
};

class MediaCache {
  private cache = new Map<string, MediaCacheEntry>();
  private readonly maxAge = 10 * 60 * 1000; // 10 minutos
  private readonly maxEntries = 100; // máximo de entradas

  /**
   * Gera uma chave única para o cache baseada na URL da mídia
   */
  private getKey(mediaUrl: string): string {
    return mediaUrl;
  }

  /**
   * Verifica se uma URL já está no cache e ainda é válida
   */
  has(mediaUrl: string): boolean {
    if (!mediaUrl) return false;
    
    const key = this.getKey(mediaUrl);
    const entry = this.cache.get(key);
    
    if (!entry) return false;
    
    // Verificar se não expirou
    const now = Date.now();
    if (now - entry.timestamp > this.maxAge) {
      this.cache.delete(key);
      return false;
    }
    
    // Verificar se o object URL ainda é válido
    try {
      // Se o objectUrl foi revogado, remove do cache
      if (entry.objectUrl.startsWith('blob:')) {
        // Não há forma direta de validar blob URL sem tentar usá-la
        // Vamos assumir que está válida por enquanto
      }
      return true;
    } catch {
      this.cache.delete(key);
      return false;
    }
  }

  /**
   * Obtém uma entrada do cache
   */
  get(mediaUrl: string): MediaCacheEntry | null {
    if (!this.has(mediaUrl)) return null;
    
    const key = this.getKey(mediaUrl);
    return this.cache.get(key) || null;
  }

  /**
   * Adiciona uma entrada ao cache
   */
  set(mediaUrl: string, objectUrl: string): void {
    if (!mediaUrl || !objectUrl) return;
    
    // Limpar cache se estiver muito grande
    if (this.cache.size >= this.maxEntries) {
      this.cleanup();
    }
    
    const key = this.getKey(mediaUrl);
    const entry: MediaCacheEntry = {
      objectUrl,
      timestamp: Date.now(),
      mediaUrl,
      retryCount: 0
    };
    
    this.cache.set(key, entry);
    
    debug.media('💾 Mídia adicionada ao cache', {
      key: key.substring(0, 50) + '...',
      objectUrl: objectUrl.substring(0, 50) + '...',
      cacheSize: this.cache.size
    });
  }

  /**
   * Incrementa o contador de tentativas para uma URL
   */
  incrementRetry(mediaUrl: string): number {
    const key = this.getKey(mediaUrl);
    const entry = this.cache.get(key);
    
    if (entry) {
      entry.retryCount++;
      return entry.retryCount;
    }
    
    // Se não existe no cache, criar entrada com retry = 1
    const newEntry: MediaCacheEntry = {
      objectUrl: '',
      timestamp: Date.now(),
      mediaUrl,
      retryCount: 1
    };
    
    this.cache.set(key, newEntry);
    return 1;
  }

  /**
   * Obtém o número de tentativas para uma URL
   */
  getRetryCount(mediaUrl: string): number {
    const entry = this.get(mediaUrl);
    return entry?.retryCount || 0;
  }

  /**
   * Remove uma entrada do cache
   */
  delete(mediaUrl: string): void {
    const key = this.getKey(mediaUrl);
    const entry = this.cache.get(key);
    
    if (entry && entry.objectUrl.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(entry.objectUrl);
        debug.media('🗑️ Object URL revogada do cache', entry.objectUrl.substring(0, 50) + '...');
      } catch (error) {
        debug.media('⚠️ Erro ao revogar URL:', error);
      }
    }
    
    this.cache.delete(key);
  }

  /**
   * Limpa entradas antigas do cache
   */
  cleanup(): void {
    const now = Date.now();
    const toDelete: string[] = [];
    
    this.cache.forEach((entry, key) => {
      if (now - entry.timestamp > this.maxAge) {
        toDelete.push(key);
      }
    });
    
    // Se ainda está muito grande, remover as mais antigas
    if (this.cache.size - toDelete.length > this.maxEntries * 0.8) {
      const entries = Array.from(this.cache.entries())
        .sort((a, b) => a[1].timestamp - b[1].timestamp);
      
      const excess = this.cache.size - Math.floor(this.maxEntries * 0.7);
      for (let i = 0; i < excess && i < entries.length; i++) {
        toDelete.push(entries[i][0]);
      }
    }
    
    toDelete.forEach(key => {
      const entry = this.cache.get(key);
      if (entry && entry.objectUrl.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(entry.objectUrl);
        } catch {}
      }
      this.cache.delete(key);
    });
    
    if (toDelete.length > 0) {
      debug.media('🧹 Cache limpo', {
        removedEntries: toDelete.length,
        remainingEntries: this.cache.size
      });
    }
  }

  /**
   * Limpa todo o cache
   */
  clear(): void {
    this.cache.forEach((entry) => {
      if (entry.objectUrl.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(entry.objectUrl);
        } catch {}
      }
    });
    
    this.cache.clear();
    debug.media('🗑️ Cache de mídia completamente limpo');
  }

  /**
   * Obtém estatísticas do cache
   */
  getStats(): { size: number; maxAge: number; maxEntries: number } {
    return {
      size: this.cache.size,
      maxAge: this.maxAge,
      maxEntries: this.maxEntries
    };
  }
}

// Instância singleton do cache
export const mediaCache = new MediaCache();

// Limpeza automática a cada 5 minutos
setInterval(() => {
  mediaCache.cleanup();
}, 5 * 60 * 1000);

// Limpeza ao fechar a página/tab
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    mediaCache.clear();
  });
}
