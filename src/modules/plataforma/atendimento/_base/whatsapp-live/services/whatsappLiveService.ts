/**
 * WhatsApp Live Service - Integração com Evolution API v2
 * 
 * Este serviço centraliza todas as operações do WhatsApp Live,
 * integrando com a Evolution API v2 para funcionalidades completas.
 */

import { evo } from '@/integrations/evolution/base';
import type {
  CreateInstanceRequest,
  EvolutionResponse,
  InstanceSettings,
  InstanceStatus,
  InstanceWebhook,
  MessageType,
  PresenceType,
  ReactionType,
  SendAudioRequest,
  SendButtonsRequest,
  SendContactRequest,
  SendListRequest,
  SendLocationRequest,
  SendMediaRequest,
  SendPollRequest,
  SendReactionRequest,
  SendStickerRequest,
  SendTextRequest
} from '@/integrations/evolution/types/evolution-v2';

import type {
  EvolutionConfig,
  LiveAPIResponse,
  LiveStats,
  MessageFilter,
  WhatsAppInstance
} from '../types/index';

export class WhatsAppLiveService {
  private baseURL: string;
  private apiKey: string;
  private instanceName: string;

  constructor(config: EvolutionConfig) {
    this.baseURL = config.baseURL;
    this.apiKey = config.apiKey;
    this.instanceName = config.instanceName;
  }

  // ===== CONFIGURAÇÃO E CONEXÃO =====

  /**
   * Testa a conexão com a Evolution API
   */
  async testConnection(): Promise<LiveAPIResponse<{ status: InstanceStatus }>> {
    try {
      const response = await evo.get(`/instance/connectionState/${this.instanceName}`);
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Obtém informações da instância
   */
  async getInstanceInfo(): Promise<LiveAPIResponse<unknown>> {
    try {
      const response = await evo.get(`/instance/fetchInstances`, {
        params: { instanceName: this.instanceName }
      });
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Conecta a instância
   */
  async connectInstance(): Promise<LiveAPIResponse<unknown>> {
    try {
      const response = await evo.post(`/instance/connect`, {
        instanceName: this.instanceName
      });
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  // ===== ENVIO DE MENSAGENS =====

  /**
   * Envia mensagem de texto
   */
  async sendTextMessage(number: string, text: string, delay: number = 1200): Promise<LiveAPIResponse<unknown>> {
    try {
      const payload: SendTextRequest = {
        instanceName: this.instanceName,
        number,
        text
      };

      const response = await evo.post(`/message/sendText/${this.instanceName}`, payload);
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Envia mensagem com mídia
   */
  async sendMediaMessage(number: string, media: string, caption?: string, fileName?: string): Promise<LiveAPIResponse<unknown>> {
    try {
      const payload: SendMediaRequest = {
        instanceName: this.instanceName,
        number,
        media,
        caption,
        fileName
      };

      const response = await evo.post(`/message/sendMedia/${this.instanceName}`, payload);
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Envia áudio
   */
  async sendAudioMessage(number: string, audio: string, fileName?: string): Promise<LiveAPIResponse<unknown>> {
    try {
      const payload: SendAudioRequest = {
        instanceName: this.instanceName,
        number,
        audio,
        fileName
      };

      const response = await evo.post(`/message/sendAudio/${this.instanceName}`, payload);
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Envia sticker
   */
  async sendStickerMessage(number: string, sticker: string): Promise<LiveAPIResponse<unknown>> {
    try {
      const payload: SendStickerRequest = {
        instanceName: this.instanceName,
        number,
        sticker
      };

      const response = await evo.post(`/message/sendSticker/${this.instanceName}`, payload);
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Envia localização
   */
  async sendLocationMessage(number: string, latitude: number, longitude: number, description?: string): Promise<LiveAPIResponse<unknown>> {
    try {
      const payload: SendLocationRequest = {
        instanceName: this.instanceName,
        number,
        latitude,
        longitude,
        description
      };

      const response = await evo.post(`/message/sendLocation/${this.instanceName}`, payload);
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Envia contato
   */
  async sendContactMessage(number: string, contacts: Array<{ name: string; number: string; organization?: string }>): Promise<LiveAPIResponse<unknown>> {
    try {
      const payload: SendContactRequest = {
        instanceName: this.instanceName,
        number,
        contacts
      };

      const response = await evo.post(`/message/sendContact/${this.instanceName}`, payload);
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Envia reação
   */
  async sendReactionMessage(number: string, messageId: string, reaction: ReactionType): Promise<LiveAPIResponse<unknown>> {
    try {
      const payload: SendReactionRequest = {
        instanceName: this.instanceName,
        number,
        messageId,
        reaction
      };

      const response = await evo.post(`/message/sendReaction/${this.instanceName}`, payload);
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Envia enquete
   */
  async sendPollMessage(number: string, question: string, options: Array<{ name: string }>): Promise<LiveAPIResponse<unknown>> {
    try {
      const payload: SendPollRequest = {
        instanceName: this.instanceName,
        number,
        question,
        options
      };

      const response = await evo.post(`/message/sendPoll/${this.instanceName}`, payload);
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Envia lista
   */
  async sendListMessage(
    number: string, 
    title: string, 
    description: string, 
    buttonText: string, 
    sections: Array<{ title: string; rows: Array<{ title: string; description?: string; rowId: string }> }>
  ): Promise<LiveAPIResponse<unknown>> {
    try {
      const payload: SendListRequest = {
        instanceName: this.instanceName,
        number,
        title,
        description,
        buttonText,
        sections
      };

      const response = await evo.post(`/message/sendList/${this.instanceName}`, payload);
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Envia botões
   */
  async sendButtonsMessage(
    number: string, 
    title: string, 
    description: string, 
    buttons: Array<{ id: string; body: string }>
  ): Promise<LiveAPIResponse<unknown>> {
    try {
      const payload: SendButtonsRequest = {
        instanceName: this.instanceName,
        number,
        title,
        description,
        buttons
      };

      const response = await evo.post(`/message/sendButtons/${this.instanceName}`, payload);
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  // ===== CONTROLE DE CHAT =====

  /**
   * Verifica se um número é WhatsApp
   */
  async checkIsWhatsApp(number: string): Promise<LiveAPIResponse<{ isWhatsApp: boolean; number: string }>> {
    try {
      const response = await evo.post(`/chat/checkIsWhatsApp`, {
        instanceName: this.instanceName,
        number
      });
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Marca mensagem como lida
   */
  async markAsRead(messageId: string): Promise<LiveAPIResponse<{ success: boolean; messageId: string }>> {
    try {
      const response = await evo.post(`/chat/markAsRead`, {
        instanceName: this.instanceName,
        messageId
      });
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Arquivar chat
   */
  async archiveChat(number: string): Promise<LiveAPIResponse<{ success: boolean; number: string }>> {
    try {
      const response = await evo.post(`/chat/archiveChat`, {
        instanceName: this.instanceName,
        number
      });
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Deletar mensagem para todos
   */
  async deleteMessageForEveryone(messageId: string): Promise<LiveAPIResponse<{ success: boolean; messageId: string }>> {
    try {
      const response = await evo.post(`/chat/deleteMessageForEveryone`, {
        instanceName: this.instanceName,
        messageId
      });
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  // ===== CONFIGURAÇÕES =====

  /**
   * Define configurações da instância
   */
  async setInstanceSettings(settings: InstanceSettings): Promise<LiveAPIResponse<unknown>> {
    try {
      const response = await evo.post(`/settings/set`, {
        instanceName: this.instanceName,
        settings
      });
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Obtém configurações da instância
   */
  async getInstanceSettings(): Promise<LiveAPIResponse<InstanceSettings>> {
    try {
      const response = await evo.post(`/settings/get`, {
        instanceName: this.instanceName
      });
      
      return {
        status: 200,
        data: response.data.settings,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Define webhook
   */
  async setWebhook(webhook: InstanceWebhook): Promise<LiveAPIResponse<unknown>> {
    try {
      const response = await evo.post(`/webhook/set`, {
        instanceName: this.instanceName,
        webhook
      });
      
      return {
        status: 200,
        data: response.data,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Obtém webhook
   */
  async getWebhook(): Promise<LiveAPIResponse<InstanceWebhook>> {
    try {
      const response = await evo.post(`/webhook/get`, {
        instanceName: this.instanceName
      });
      
      return {
        status: 200,
        data: response.data.webhook,
        timestamp: Date.now()
      };
    } catch (error: unknown) {
      return {
        status: error?.response?.status ?? 500,
        error: error?.response?.data?.message || error.message,
        timestamp: Date.now()
      };
    }
  }

  // ===== UTILITÁRIOS =====

  /**
   * Converte arquivo para base64
   */
  async fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64 = reader.result as string;
        // Remove o prefixo "data:image/jpeg;base64," ou similar
        const base64Data = base64.split(',')[1];
        resolve(base64Data);
      };
      reader.onerror = error => reject(error);
    });
  }

  /**
   * Valida número de telefone
   */
  validatePhoneNumber(number: string): boolean {
    // Remove todos os caracteres não numéricos
    const cleanNumber = number.replace(/\D/g, '');
    // Deve ter pelo menos 10 dígitos
    return cleanNumber.length >= 10;
  }

  /**
   * Formata número de telefone
   */
  formatPhoneNumber(number: string): string {
    const cleanNumber = number.replace(/\D/g, '');
    if (cleanNumber.startsWith('55')) {
      return cleanNumber;
    }
    return `55${cleanNumber}`;
  }
}
