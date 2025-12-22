import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, supabase } from "@/integrations/supabase/client";
import { LiveMsg } from "@/modules/plataforma/atendimento/_base/whatsapp-live/types/LiveMsg";
import { MediaDecryptionResult } from "../types/index";
import { isValidMediaUrl } from "../utils/index";
// Removido import desnecessário - usando apenas Edge Function media-decrypt
import { clearOldDecryptedMedia, getDecryptedMedia, putDecryptedMedia } from "../services/idb";
import { mediaCircuitBreaker } from "../utils/mediaCircuitBreaker";
import { debug } from '@/core/modules/debug-control';

export class MediaDecryptionService {
  private static cleanupScheduled = false;
  /**
   * Descriptografar URL de mídia usando a Edge Function
   */
  static async decryptMediaUrl(
    mediaUrl: string, 
    instance: string,
    messageData?: unknown
  ): Promise<MediaDecryptionResult> {
    try {
      // Validações básicas
      if (!mediaUrl || !instance) {
        return {
          decryptedUrl: mediaUrl,
          success: false,
          error: 'URL ou instância inválida'
        };
      }

      // Verificar circuit breaker
      if (mediaCircuitBreaker.isBlacklisted(mediaUrl)) {
        debug.media('🚫 URL blacklisted por falhas repetidas', { url: mediaUrl.substring(0, 100) });
        return {
          decryptedUrl: mediaUrl,
          success: false,
          error: 'URL temporariamente bloqueada por falhas repetidas'
        };
      }

      // Se a URL já está descriptografada ou é uma URL normal (não .enc), retorna diretamente
      if (this.isAlreadyDecrypted(mediaUrl)) {
        debug.media('✅ URL já descriptografada', { url: mediaUrl.substring(0, 100) });
        return {
          decryptedUrl: mediaUrl,
          success: true
        };
      }

      // 🔹 Verificar cache IDB primeiro
      try {
        const cached = await getDecryptedMedia(mediaUrl);
        if (cached) {
          debug.media('✅ Mídia encontrada no cache IndexedDB', { url: mediaUrl });
          // Verificar se blob URL ainda é válida
          if (cached.decryptedUrl.startsWith('blob:')) {
            try {
              const response = await fetch(cached.decryptedUrl, { method: 'HEAD' });
              if (response.ok) {
                return { decryptedUrl: cached.decryptedUrl, success: true };
              }
            } catch {
              // Blob URL expirou, continuar com descriptografia
            }
          } else {
            // data: URL ou URL normal, usar diretamente
            return { decryptedUrl: cached.decryptedUrl, success: true };
          }
        }
      } catch (cacheErr) {
        debug.media('⚠️ Erro ao acessar cache de mídia', cacheErr);
      }

      // 🔄 Sistema de Descriptografia com Fallbacks Inteligentes
      // NOTA: Edge Function temporariamente desabilitada devido a problemas de infraestrutura
      // O sistema utiliza análise heurística e testes de acessibilidade para determinar
      // se URLs de mídia podem ser renderizadas diretamente
      debug.media('🔄 Iniciando descriptografia com fallbacks inteligentes', { 
        url: mediaUrl.substring(0, 100) + '...', 
        instance,
        hasMessageData: !!messageData
      });

      // 1. Verificar se URL já está em formato utilizável
      if (this.isAlreadyDecrypted(mediaUrl)) {
        debug.media('✅ URL já em formato utilizável - sem necessidade de descriptografia');
          mediaCircuitBreaker.recordSuccess(mediaUrl);
        return { decryptedUrl: mediaUrl, success: true };
      }

      // 2. Tentar Edge Function (reativada para teste)
      let edgeFunctionWorked = false;
      try {
        debug.media('🌐 Tentando Edge Function media-decrypt...');
        
        // Extrair mediaKey dos dados brutos da mensagem
        const mediaKey = messageData?.mediaKey || 
                        messageData?.message?.mediaKey || 
                        messageData?.key?.mediaKey ||
                        messageData?.raw?.mediaKey ||
                        messageData?.raw?.message?.mediaKey;

        debug.media('🔑 MediaKey encontrada:', { 
          hasMediaKey: !!mediaKey,
          mediaKeyLength: mediaKey?.length || 0,
          messageDataKeys: Object.keys(messageData || {}),
          rawKeys: messageData?.raw ? Object.keys(messageData.raw) : []
        });

        const edgePromise = supabase.functions.invoke('media-decrypt', {
          body: {
            mediaUrl,
            messageData: messageData || {},
            instance,
            mediaType: messageData?.messageType || 'unknown',
            mediaKey: mediaKey // ✅ Incluir mediaKey!
          }
        });
        
        // Timeout de 5 segundos para não travar a UI
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Timeout na Edge Function')), 5000);
        });

        const { data, error } = await Promise.race([edgePromise, timeoutPromise]) as unknown;
        
        if (!error && data?.success && (data?.decryptedUrl || data?.url)) {
        const outUrl = data?.decryptedUrl || data?.url;
          debug.media('✅ Edge Function bem-sucedida');
          mediaCircuitBreaker.recordSuccess(mediaUrl);
          edgeFunctionWorked = true;
          return { decryptedUrl: outUrl, success: true };
        }
        
        throw new Error(data?.error || error?.message || 'Edge Function não retornou URL válida');
        
      } catch (edgeErr: unknown) {
        debug.media('⚠️ Edge Function falhou, usando fallback inteligente', { error: edgeErr?.message });
        // Não registrar como failure ainda - vamos tentar fallbacks
      }

      // 3. Sistema de Fallbacks Aprimorado (se Edge Function falhar)
      if (!edgeFunctionWorked) {
        try {
          debug.media('🔄 Aplicando sistema de fallbacks inteligentes...');
        
        // 3a. Para URLs que não são do WhatsApp - teste de acessibilidade
        if (!mediaUrl.includes('mmg.whatsapp.net') && !mediaUrl.includes('whatsapp.net')) {
          try {
            const directResponse = await fetch(mediaUrl, {
              method: 'HEAD',
              headers: {
                'User-Agent': 'WhatsApp/2.23.20'
              }
            });

            if (directResponse.ok) {
              debug.media('✅ URL externa acessível diretamente');
              mediaCircuitBreaker.recordSuccess(mediaUrl);
              return { decryptedUrl: mediaUrl, success: true };
            }
          } catch (headErr) {
            debug.media('⚠️ Teste HEAD falhou, mas continuando...', { error: headErr });
          }
        }
        
        // 3b. Para URLs do WhatsApp - análise heurística aprimorada
        if (mediaUrl.includes('whatsapp.net')) {
          debug.media('📱 URL do WhatsApp detectada - análise avançada...');
          
          const urlAnalysis = this.analyzeWhatsAppUrl(mediaUrl);
          debug.media('🔍 Análise de URL:', urlAnalysis);
          
          if (urlAnalysis.likelyAccessible) {
            debug.media('✅ URL WhatsApp considerada acessível por heurística');
            mediaCircuitBreaker.recordSuccess(mediaUrl);
            return { decryptedUrl: mediaUrl, success: true };
          } else {
            debug.media('⚠️ URL WhatsApp pode precisar descriptografia', { reason: urlAnalysis.reason });
          }
        }
        
        // 3c. Para URLs de data: ou blob: - sempre acessíveis
        if (mediaUrl.startsWith('data:') || mediaUrl.startsWith('blob:')) {
          debug.media('✅ URL data/blob detectada - sempre acessível');
          mediaCircuitBreaker.recordSuccess(mediaUrl);
          return { decryptedUrl: mediaUrl, success: true };
        }
        
        // 3d. Para URLs HTTPS normais - assumir acessível
        if (mediaUrl.startsWith('https://') && !mediaUrl.includes('mmg.whatsapp.net')) {
          debug.media('🌐 URL HTTPS normal - assumindo acessível');
          mediaCircuitBreaker.recordSuccess(mediaUrl);
          return { decryptedUrl: mediaUrl, success: true };
        }
        
        } catch (fallbackErr) {
          debug.media('⚠️ Sistema de fallbacks encontrou erro', { error: fallbackErr });
        }
      }

      // 5. Último recurso - retornar URL original com aviso
      debug.media('🔄 Usando URL original como último recurso');
      mediaCircuitBreaker.recordFailure(mediaUrl); // Agora sim registrar falha
      
        return {
          decryptedUrl: mediaUrl,
          success: false,
        error: 'Descriptografia não disponível - usando URL original para renderização direta'
        };

    } catch (error: unknown) {
      debug.media('❌ Erro ao descriptografar mídia', { error });
      mediaCircuitBreaker.recordFailure(mediaUrl);
      return {
        decryptedUrl: mediaUrl, // Fallback para URL original
        success: false,
        error: error.message || 'Erro desconhecido'
      };
    }
  }

  /**
   * Descriptografar mídia em uma mensagem específica
   */
  static async decryptMessageMedia(
    message: LiveMsg, 
    instance: string
  ): Promise<LiveMsg> {
    if (!message.mediaUrl) {
      return message;
    }

    try {
      // Implementar timeout de 30 segundos para evitar loading infinito
      const timeoutPromise = new Promise<MediaDecryptionResult>((_, reject) => {
        setTimeout(() => reject(new Error('Timeout na descriptografia de mídia')), 30000);
      });

      const decryptionPromise = this.decryptMediaUrl(
        message.mediaUrl,
        instance,
        message.raw
      );

      const result = await Promise.race([decryptionPromise, timeoutPromise]);

      const updatedMessage = {
        ...message,
        mediaUrl: result.decryptedUrl,
        // propriedades auxiliares (cast para satisfazer TS)
        decryptionSuccess: result.success,
        decryptionError: result.error
      } as unknown as LiveMsg;
      
      // Log temporário para debug
      debug.media('🔍 Resultado descriptografia', {
        msgId: message.msgId,
        originalUrl: message.mediaUrl?.substring(0, 50) + '...',
        success: result.success,
        error: result.error
      });
      
      return updatedMessage;
    } catch (error: unknown) {
      debug.media('⚠️ Falha ao descriptografar mídia da mensagem', { error });
      
      // Em caso de falha, marcar como falha mas manter URL original para tentar renderização direta
      return {
        ...message,
        decryptionSuccess: false,
        decryptionError: error?.message || 'Erro desconhecido'
      } as unknown as LiveMsg;
    }
  }

  /**
   * Descriptografar mídia em batch para múltiplas mensagens
   */
  static async decryptMessagesMedia(
    messages: LiveMsg[], 
    instance: string
  ): Promise<LiveMsg[]> {
    const withMedia = messages.filter(m => m.mediaUrl);
    // Descriptografia assíncrona em background para mensagens com mídia

    // 🔹 Agendar limpeza do cache se não foi feita recentemente
    this.scheduleCleanup();

    try {
      const decryptedMessages = await Promise.all(
        messages.map(async (message) => {
          if (message.mediaUrl) {
            return await this.decryptMessageMedia(message, instance);
          }
          return message;
        })
      );

      const successCount = decryptedMessages.filter((m: unknown) => m.decryptionSuccess).length;
      const totalMedia = messages.filter(m => m.mediaUrl).length;
      
      // Descriptografia concluída para batch de mensagens
      
      return decryptedMessages;
    } catch (error) {
      debug.media('❌ Erro na descriptografia em batch', { error });
      // Em caso de erro, retornar mensagens originais
      return messages;
    }
  }

  /**
   * Agendar limpeza periódica do cache de mídia
   */
  private static scheduleCleanup() {
    if (this.cleanupScheduled) return;
    this.cleanupScheduled = true;
    
    // Executar limpeza após 30 segundos, sem bloquear a UI
    setTimeout(async () => {
      try {
        await clearOldDecryptedMedia(3, 50); // máx 3 dias, máx 50 itens
        this.cleanupScheduled = false;
      } catch (err) {
        debug.media('⚠️ Erro na limpeza automática do cache de mídia', { error: err });
        this.cleanupScheduled = false;
      }
    }, 30000);
  }

  /**
   * Verificar se uma URL já está descriptografada
   */
  private static isAlreadyDecrypted(url: string): boolean {
    if (!url) return false;
    
    // data/blob são considerados já em claro
    if (url.startsWith('data:') || url.startsWith('blob:')) return true;
    
    try {
      const base = typeof location !== 'undefined' ? location.origin : 'http://localhost';
      const u = new URL(url, base);
      const host = u.host.toLowerCase();
      const path = u.pathname;
      
      debug.media('🔍 Analisando URL para descriptografia', { 
        url: url.substring(0, 100) + '...', 
        host, 
        path,
        isWhatsApp: /(^|\.)whatsapp\.net$/i.test(host),
        hasCipherPattern: /\/v\/t\d+[\.\/]/.test(path) || /\/o\d+\/v\/t\d+\//.test(path) || /\.enc($|[?#])/i.test(path)
      });
      
      // URLs do WhatsApp CDN (expirám rapidamente) - verificar se precisa de descriptografia
      if (/(^|\.)whatsapp\.net$/i.test(host)) {
        // URLs com padrão de mídia cifrada (t24, t62, etc.) precisam de processamento
        // Padrões: /v/t24.*, /o1/v/t24/*, /v/t62.*, etc.
        if (/\/v\/t\d+[\.\/]/.test(path) || /\/o\d+\/v\/t\d+\//.test(path) || /\.enc($|[?#])/i.test(path)) {
          debug.media('🔓 URL detectada como CIFRADA - vai para Edge Function');
          return false; // URLs cifradas precisam de processamento
        }
        debug.media('✅ URL detectada como JÁ DESCRIPTOGRAFADA');
        return true; // URLs simples já descriptografadas
      }
      
      // URLs de nossa edge function ou proxy já descriptografadas
      if (host.includes('supabase.co') && /\/functions\/v1\/(media-decrypt|evo-proxy)/i.test(path)) return true;
      
      // URLs públicas do nosso storage já em claro
      if (host.includes('supabase.co') && /\/storage\//i.test(path)) return true;
      
      // URLs HTTP/HTTPS normais sem indicadores de cifra - considerar já descriptografadas
      if (url.startsWith('http') && !/\.enc($|[?#])/i.test(path)) return true;
      
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Validar se uma URL de mídia é processável
   */
  static canDecryptUrl(url?: string): boolean {
    if (!url) return false;
    
    // Se já está descriptografada, não precisa processar
    if (this.isAlreadyDecrypted(url)) return false;
    
    // Validar se é uma URL válida
    return isValidMediaUrl(url);
  }

  /**
   * Analisar URL do WhatsApp para determinar se provavelmente é acessível
   */
  private static analyzeWhatsAppUrl(url: string): { likelyAccessible: boolean; reason: string } {
    try {
      const urlObj = new URL(url);
      const path = urlObj.pathname;
      
      // URLs com padrões conhecidos de mídia não cifrada
      const accessiblePatterns = [
        /^\/[^\/]+\.(jpg|jpeg|png|gif|webp|mp4|mp3|ogg|pdf)$/i, // Extensão direta
        /^\/media\/[^\/]+$/i, // Path media simples
        /^\/file\/[^\/]+$/i,  // Path file simples
      ];
      
      // URLs com padrões conhecidos de mídia cifrada
      const encryptedPatterns = [
        /\/v\/t\d+\./i,     // /v/t24., /v/t62., etc.
        /\.enc($|[?#])/i,   // .enc no final
        /\/o\d+\/v\/t\d+/i, // /o1/v/t24/, etc.
      ];
      
      // Verificar se é claramente cifrada
      for (const pattern of encryptedPatterns) {
        if (pattern.test(path)) {
          return { 
            likelyAccessible: false, 
            reason: `URL parece cifrada (padrão: ${pattern.source})` 
          };
        }
      }
      
      // Verificar se parece acessível
      for (const pattern of accessiblePatterns) {
        if (pattern.test(path)) {
          return { 
            likelyAccessible: true, 
            reason: `URL parece acessível (padrão: ${pattern.source})` 
          };
        }
      }
      
      // Por padrão, assumir que URLs simples sem indicadores de cifra são acessíveis
      const hasEncryptionIndicators = path.includes('encrypted') || 
                                    path.includes('cipher') || 
                                    path.includes('/v/t') ||
                                    path.includes('.enc');
      
      return { 
        likelyAccessible: !hasEncryptionIndicators, 
        reason: hasEncryptionIndicators ? 'Contém indicadores de cifra' : 'Parece ser URL simples'
      };
      
    } catch (error) {
    return {
        likelyAccessible: false, 
        reason: 'Erro ao analisar URL: ' + (error instanceof Error ? error.message : 'desconhecido')
      };
    }
  }

  /**
   * Obter estatísticas de descriptografia
   */
  static getDecryptionStats(messages: LiveMsg[]): {
    total: number;
    withMedia: number;
    decrypted: number;
    failed: number;
  } {
    const withMedia = messages.filter(m => m.mediaUrl);
      const decrypted = withMedia.filter((m: unknown) => m.decryptionSuccess);
      const failed = withMedia.filter((m: unknown) => m.decryptionSuccess === false);

    return {
      total: messages.length,
      withMedia: withMedia.length,
      decrypted: decrypted.length,
      failed: failed.length
    };
  }
}
