import { debug } from '@/core/modules/debug-control';

interface UrlAnalysis {
  host: string;
  path: string;
  isWhatsApp: boolean;
  hasCipherPattern: boolean;
}

interface DecryptionResult {
  success: boolean;
  decryptedUrl?: string;
  error?: string;
}

/**
 * 🔓 Serviço para descriptografar URLs de mídia do WhatsApp
 */
export const mediaDecryptionService = {
  /**
   * 🔍 Analisar URL para determinar se precisa descriptografia
   */
  analyzeUrl(url: string): UrlAnalysis {
    try {
      const urlObj = new URL(url);
      const host = urlObj.hostname;
      const path = urlObj.pathname;
      
      const isWhatsApp = host === 'mmg.whatsapp.net';
      const hasCipherPattern = path.includes('.enc') && path.includes('_');
      
      debug.media('🔍 Analisando URL para descriptografia', { 
        url: url.substring(0, 50) + '...', 
        host, 
        path, 
        isWhatsApp, 
        hasCipherPattern 
      });
      
      return {
        host,
        path,
        isWhatsApp,
        hasCipherPattern
      };
    } catch (error) {
      debug.media('❌ Erro ao analisar URL', error);
      return {
        host: '',
        path: '',
        isWhatsApp: false,
        hasCipherPattern: false
      };
    }
  },

  /**
   * 🔓 Descriptografar URL de mídia
   */
  async decryptMediaUrl(url: string): Promise<string> {
    try {
      const analysis = this.analyzeUrl(url);
      
      if (analysis.isWhatsApp && analysis.hasCipherPattern) {
        debug.media('🔓 URL detectada como CIFRADA - vai para Edge Function');
        return await this.decryptViaEdgeFunction(url);
      }
      
      debug.media('✅ URL não precisa de descriptografia');
      return url;
      
    } catch (error) {
      debug.media('❌ Erro na descriptografia', error);
      return url; // Fallback para URL original
    }
  },

  /**
   * 🌐 Descriptografar via Edge Function
   */
  async decryptViaEdgeFunction(url: string): Promise<string> {
    try {
      const response = await fetch('/api/media-decrypt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result: DecryptionResult = await response.json();
      
      if (result.success && result.decryptedUrl) {
        debug.media('✅ Descriptografia via Edge Function bem-sucedida');
        return result.decryptedUrl;
      } else {
        throw new Error(result.error || 'Falha na descriptografia');
      }

    } catch (error) {
      debug.media('❌ Erro na descriptografia via Edge Function', error);
      throw error;
    }
  }
};
