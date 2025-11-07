import { WhatsAppIntegration } from '../types';

export class WhatsAppService {
  /**
   * Enviar mensagem via WhatsApp usando Evolution API
   */
  static async sendWhatsAppMessage(
    phoneNumber: string,
    message: string,
    instanceName: string,
    apiUrl: string,
    apiKey: string
  ): Promise<boolean> {
    try {
      // Limpar número do telefone
      const cleanNumber = phoneNumber.replace(/\D/g, '');
      
      if (!cleanNumber || cleanNumber.length < 10) {
        throw new Error(`Número inválido: ${phoneNumber}`);
      }

      if (!message || message.trim().length === 0) {
        throw new Error('Mensagem não pode estar vazia');
      }

      const payload = {
        number: cleanNumber,
        text: message.trim(),
        delay: 1200
      };

      const response = await fetch(
        `${apiUrl}/message/sendText/${instanceName}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': apiKey,
          },
          body: JSON.stringify(payload)
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.conv_status}: ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Mensagem WhatsApp enviada com sucesso:', data);
      
      return true;
    } catch (error) {
      console.error('❌ Erro ao enviar mensagem WhatsApp:', error);
      return false;
    }
  }

  /**
   * Verificar status da instância WhatsApp
   */
  static async checkInstanceStatus(
    instanceName: string,
    apiUrl: string,
    apiKey: string
  ): Promise<{ isConnected: boolean; status?: string }> {
    try {
      const response = await fetch(
        `${apiUrl}/instance/fetchInstances`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'apikey': apiKey,
          }
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.conv_status}: ${response.statusText}`);
      }

      const data = await response.json();
      const instance = data.find((inst: any) => inst.instance.instanceName === instanceName);
      
      if (!instance) {
        return { isConnected: false };
      }

      return {
        isConnected: instance.instance.conv_status === 'open',
        status: instance.instance.conv_status
      };
    } catch (error) {
      console.error('❌ Erro ao verificar status da instância:', error);
      return { isConnected: false };
    }
  }

  /**
   * Criar nova instância WhatsApp
   */
  static async createInstance(
    instanceName: string,
    apiUrl: string,
    apiKey: string,
    webhookUrl: string
  ): Promise<boolean> {
    try {
      const response = await fetch(
        `${apiUrl}/instance/create`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': apiKey,
          },
          body: JSON.stringify({
            instanceName,
            integration: 'WHATSAPP-BAILEYS',
            token: apiKey,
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
        const errorText = await response.text();
        throw new Error(`HTTP ${response.conv_status}: ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      console.log('✅ Instância WhatsApp criada com sucesso:', data);
      
      return true;
    } catch (error) {
      console.error('❌ Erro ao criar instância WhatsApp:', error);
      return false;
    }
  }

  /**
   * Deletar instância WhatsApp
   */
  static async deleteInstance(
    instanceName: string,
    apiUrl: string,
    apiKey: string
  ): Promise<boolean> {
    try {
      const response = await fetch(
        `${apiUrl}/instance/delete/${instanceName}`,
        {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'apikey': apiKey,
          }
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.conv_status}: ${response.statusText} - ${errorText}`);
      }

      console.log('✅ Instância WhatsApp deletada com sucesso');
      return true;
    } catch (error) {
      console.error('❌ Erro ao deletar instância WhatsApp:', error);
      return false;
    }
  }

  /**
   * Obter QR Code da instância
   */
  static async getQRCode(
    instanceName: string,
    apiUrl: string,
    apiKey: string
  ): Promise<string | null> {
    try {
      const response = await fetch(
        `${apiUrl}/instance/connect/${instanceName}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'apikey': apiKey,
          }
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.conv_status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.qrcode) {
        return data.qrcode;
      }

      return null;
    } catch (error) {
      console.error('❌ Erro ao obter QR Code:', error);
      return null;
    }
  }
}
