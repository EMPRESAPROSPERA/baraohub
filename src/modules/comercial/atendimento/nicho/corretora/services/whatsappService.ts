/**
 * Serviço de WhatsApp - Usa integração Evolution API existente
 * Replicado do mp-consorcio e adaptado para usar integração do Baron Hub
 */

export class WhatsAppService {
  /**
   * Enviar mensagem via WhatsApp usando Evolution API
   * Nota: Este serviço deve usar a integração Evolution existente em @/integrations/evolution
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
        throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText}`);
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
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const instance = data.find((inst: unknown) => inst.instance.instanceName === instanceName);
      
      if (!instance) {
        return { isConnected: false };
      }

      return {
        isConnected: instance.instance.status === 'open',
        status: instance.instance.status
      };
    } catch (error) {
      console.error('❌ Erro ao verificar status da instância:', error);
      return { isConnected: false };
    }
  }
}

