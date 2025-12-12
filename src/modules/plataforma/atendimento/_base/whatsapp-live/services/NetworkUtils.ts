/**
 * Utilitários para chamadas de rede com timeout e retry
 */
export class NetworkUtils {
  /**
   * Fetch com timeout
   */
  static async fetchWithTimeout(
    url: string, 
    options: RequestInit, 
    timeoutMs: number = 10000
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    
    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new Error(`Timeout após ${timeoutMs}ms para ${url}`);
      }
      throw error;
    }
  }

  /**
   * Fetch com retry automático
   */
  static async fetchWithRetry(
    url: string,
    options: RequestInit,
    maxRetries: number = 3,
    timeoutMs: number = 10000
  ): Promise<Response> {
    let lastError: Error;
    
    for (let i = 0; i < maxRetries; i++) {
      try {
        const response = await this.fetchWithTimeout(url, options, timeoutMs);
        
        if (response.ok) {
          return response;
        }
        
        // Se não é erro de rede, não retry
        if (response.status >= 400 && response.status < 500) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      } catch (error) {
        lastError = error as Error;
        
        if (i === maxRetries - 1) {
          break;
        }
        
        // Delay exponencial: 1s, 2s, 4s...
        const delay = 1000 * Math.pow(2, i);
        console.warn(`⚠️ Tentativa ${i + 1}/${maxRetries} falhou, tentando novamente em ${delay}ms:`, error);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    throw new Error(`Falha após ${maxRetries} tentativas: ${lastError!.message}`);
  }

  /**
   * Verificar se é erro de rede (retryável)
   */
  static isRetryableError(error: unknown): boolean {
    if (!error) return false;
    
    const retryableErrors = [
      'AbortError',
      'TypeError',
      'NetworkError',
      'Failed to fetch'
    ];
    
    const retryableStatusCodes = [408, 429, 500, 502, 503, 504];
    
    return retryableErrors.some(err => error.message?.includes(err)) ||
           retryableStatusCodes.includes(error.status);
  }
}
