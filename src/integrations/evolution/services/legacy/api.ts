import * as axios from 'axios';

/**
 * 🚀 Evolution API Client
 * Cliente HTTP centralizado para todas as chamadas Evolution API
 */

export interface EvolutionAPIConfig {
  baseURL?: string;
  apiKey: string;
  timeout?: number;
  instanceName?: string; // compat
  apiUrl?: string; // compatibilidade
}

export class EvolutionAPIClient {
  private client: axios.AxiosInstance;

  constructor(config: EvolutionAPIConfig) {
    const baseURL = config.baseURL || config.apiUrl || '';
    this.client = axios.default.create({
      baseURL,
      headers: {
        'Content-Type': 'application/json',
        'apikey': config.apiKey,
      },
      timeout: config.timeout || 15000,
    });

    // Interceptors para logging e tratamento de erro
    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        console.log('🌐 Evolution API Request:', {
          method: config.method?.toUpperCase(),
          url: config.url,
          data: config.data
        });
        return config;
      },
      (error) => {
        console.error('❌ Evolution API Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => {
        console.log('✅ Evolution API Response:', {
          status: response.status,
          data: response.data
        });
        return response;
      },
      (error) => {
        console.error('❌ Evolution API Response Error:', {
          status: error.response?.status,
          message: error.response?.data?.message || error.message
        });
        return Promise.reject(error);
      }
    );
  }

  // Instance Management
  async getInstanceInfo(instance: string) {
    const { data } = await this.client.get(`/instance/get-information/${instance}`);
    return data;
  }

  async getInstanceStatus(instance: string) {
    const { data } = await this.client.get(`/instance/status/${instance}`);
    return data;
  }

  // Message Operations
  async sendTextMessage(instance: string, payload: {
    number: string;
    text: string;
  }) {
    const { data } = await this.client.post(`/message/sendText/${instance}`, payload);
    return data;
  }

  async sendMediaMessage(instance: string, payload: {
    number: string;
    media: {
      url: string;
      type: 'image' | 'video' | 'audio' | 'document';
      caption?: string;
    };
  }) {
    const { data } = await this.client.post(`/message/sendMedia/${instance}`, payload);
    return data;
  }

  // Message Fetching
  async fetchMessages(instance: string, params: {
    where: {
      key: {
        remoteJid: string;
      };
    };
    limit?: number;
  }) {
    const { data } = await this.client.post(`/chat/fetchMessages/${instance}`, params);
    return data;
  }

  // Health Check
  async getHealth() {
    const { data } = await this.client.get('/status/health');
    return data;
  }

  // Webhook Management
  async setWebhook(instance: string, webhookUrl: string) {
    const { data } = await this.client.post(`/webhook/set/${instance}`, {
      url: webhookUrl,
      enabled: true
    });
    return data;
  }

  async getWebhook(instance: string) {
    const { data } = await this.client.get(`/webhook/find/${instance}`);
    return data;
  }
}

// Factory function para criar cliente
export const createEvolutionAPIClient = (config: EvolutionAPIConfig) => {
  return new EvolutionAPIClient(config);
};
