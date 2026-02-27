import type { 
  EvolutionAPIConfig, 
  EvolutionAPIResponse, 
  WhatsAppMessage 
} from '../types';
import { getN8nWebhookUrl } from '@/core/helpers/getN8nWebhookUrl';

/**
 * Evolution API Client - Core implementation for WhatsApp integration
 * Handles all direct API communications with Evolution API server
 */
export class EvolutionAPI {
  private config: EvolutionAPIConfig;

  constructor(config: EvolutionAPIConfig) {
    this.config = config;
  }

  /**
   * Get standardized headers for API requests
   */
  private getHeaders() {
    return {
      'Content-Type': 'application/json',
      'apikey': this.config.apiKey,
    };
  }

  /**
   * Test connection to Evolution API instance
   */
  async testConnection(): Promise<EvolutionAPIResponse> {
    try {
      // Validar URL antes de fazer requisição
      if (!this.config.apiUrl || (!this.config.apiUrl.startsWith('http://') && !this.config.apiUrl.startsWith('https://'))) {
        throw new Error(`URL da API inválida: "${this.config.apiUrl}". Deve ser uma URL absoluta (http:// ou https://)`);
      }

      const baseUrl = this.config.apiUrl.replace(/\/$/, '');
      const response = await fetch(
        `${baseUrl}/instance/connectionState/${this.config.instanceName}`,
        {
          method: 'GET',
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        const contentType = response.headers.get('content-type') || '';
        let errorDetails = '';
        try {
          if (contentType.includes('application/json')) {
            const errorJson = await response.json();
            errorDetails = JSON.stringify(errorJson);
          } else {
            errorDetails = await response.text();
          }
        } catch {
          errorDetails = 'Erro desconhecido';
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}\n${errorDetails.substring(0, 200)}`);
      }

      // Verificar Content-Type antes de fazer parse
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const textResponse = await response.text();
        throw new Error(`Resposta não é JSON. Content-Type: ${contentType}\nResposta: ${textResponse.substring(0, 200)}`);
      }

      const data = await response.json();
      return {
        success: true,
        data
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  }

  /**
   * Send WhatsApp message through Evolution API
   */
  async sendMessage(message: WhatsAppMessage): Promise<EvolutionAPIResponse> {
    try {
      // Limpar e validar número
      const cleanNumber = message.number.replace(/\D/g, '');
      if (!cleanNumber || cleanNumber.length < 10) {
        throw new Error(`Número inválido: ${message.number}`);
      }

      // Validar texto
      if (!message.text || message.text.trim().length === 0) {
        throw new Error('Texto da mensagem não pode estar vazio');
      }

      const payload = {
        number: cleanNumber,
        text: message.text.trim(),
        delay: message.delay || 1200
      };

      // Log removido para reduzir verbosidade

      const response = await fetch(
        `${this.config.apiUrl}/message/sendText/${this.config.instanceName}`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(payload)
        }
      );

      const responseText = await response.text();
      // Log removido para reduzir verbosidade

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        
        // Tentar extrair erro específico da resposta
        try {
          const errorData = JSON.parse(responseText);
          if (errorData.message) {
            errorMessage += ` - ${errorData.message}`;
          }
          if (errorData.error) {
            errorMessage += ` - ${errorData.error}`;
          }
        } catch {
          // Se não conseguir fazer parse, usar o texto da resposta
          if (responseText) {
            errorMessage += ` - ${responseText}`;
          }
        }
        
        throw new Error(errorMessage);
      }

      const data = JSON.parse(responseText);
      // Log removido para reduzir verbosidade

      return {
        success: true,
        data
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro ao enviar mensagem';
      // Log removido para reduzir verbosidade
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Create new Evolution API instance
   */
  async createInstance(): Promise<EvolutionAPIResponse> {
    try {
      // ✅ CORREÇÃO: Usar URL do N8N (não Supabase Functions)
      const webhookUrl = await getN8nWebhookUrl();
      console.log('[EvolutionAPI] ✅ Usando URL do N8N para webhook:', webhookUrl);

      const response = await fetch(
        `${this.config.apiUrl}/instance/create`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify({
            instanceName: this.config.instanceName,
            integration: 'WHATSAPP-BAILEYS',
            token: this.config.apiKey,
            webhook_url: webhookUrl,
            webhook_by_events: true,
            events: [
              'APPLICATION_STARTUP',
              'QRCODE_UPDATED',
              'CONNECTION_UPDATE',
              'MESSAGES_UPSERT',
              'MESSAGES_UPDATE'
            ]
          })
        }
      );

      if (!response.ok) {
        const contentType = response.headers.get('content-type') || '';
        let errorDetails = '';
        try {
          if (contentType.includes('application/json')) {
            const errorJson = await response.json();
            errorDetails = JSON.stringify(errorJson);
          } else {
            errorDetails = await response.text();
          }
        } catch {
          errorDetails = 'Erro desconhecido';
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}\n${errorDetails.substring(0, 200)}`);
      }

      // Verificar Content-Type antes de fazer parse
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const textResponse = await response.text();
        throw new Error(`Resposta não é JSON. Content-Type: ${contentType}\nResposta: ${textResponse.substring(0, 200)}`);
      }

      const data = await response.json();
      return {
        success: true,
        data
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro ao criar instância'
      };
    }
  }

  /**
   * Get QR Code for WhatsApp connection
   */
  async getQRCode(): Promise<EvolutionAPIResponse> {
    try {
      // Validar URL antes de fazer requisição
      if (!this.config.apiUrl || (!this.config.apiUrl.startsWith('http://') && !this.config.apiUrl.startsWith('https://'))) {
        throw new Error(`URL da API inválida: "${this.config.apiUrl}". Deve ser uma URL absoluta (http:// ou https://)`);
      }

      const baseUrl = this.config.apiUrl.replace(/\/$/, '');
      const response = await fetch(
        `${baseUrl}/instance/connectionState/${this.config.instanceName}`,
        {
          method: 'GET',
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        const contentType = response.headers.get('content-type') || '';
        let errorDetails = '';
        try {
          if (contentType.includes('application/json')) {
            const errorJson = await response.json();
            errorDetails = JSON.stringify(errorJson);
          } else {
            errorDetails = await response.text();
          }
        } catch {
          errorDetails = 'Erro desconhecido';
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}\n${errorDetails.substring(0, 200)}`);
      }

      // Verificar Content-Type antes de fazer parse
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        const textResponse = await response.text();
        throw new Error(`Resposta não é JSON. Content-Type: ${contentType}\nResposta: ${textResponse.substring(0, 200)}`);
      }

      const data = await response.json();
      return {
        success: true,
        data
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro ao obter QR Code'
      };
    }
  }

  /**
   * Get instance information
   */
  async getInstance(): Promise<EvolutionAPIResponse> {
    try {
      const response = await fetch(
        `${this.config.apiUrl}/instance/fetchInstances`,
        {
          method: 'GET',
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      // Procurar a instância específica na lista
      const instance = Array.isArray(data) 
        ? data.find(inst => 
            inst.instanceName === this.config.instanceName || 
            inst.name === this.config.instanceName
          )
        : data;

      return {
        success: true,
        data: instance
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro ao buscar instância'
      };
    }
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: EvolutionAPIConfig) {
    this.config = newConfig;
  }

  /**
   * Get current configuration
   */
  getConfig(): EvolutionAPIConfig {
    return { ...this.config };
  }
}

/**
 * Factory function to create Evolution API instance
 */
export const createEvolutionAPI = (config: EvolutionAPIConfig): EvolutionAPI => {
  return new EvolutionAPI(config);
};
