/**
 * Configuração Específica - APIs e Integrações deste Projeto
 * 
 * Apenas DADOS específicos, toda UI vem do core/settings-system
 */

import { SettingConfig } from '@/core/modules/settings-system';

/**
 * Configuração de APIs DESTE projeto
 * 
 * Usa o sistema genérico do core, apenas define os campos específicos
 */
export const apisSettingConfig: SettingConfig = {
  id: 'external_apis',
  category: 'integracoes',
  title: 'APIs e Integrações Externas',
  description: 'Configure integrações com serviços externos e APIs',
  
  fields: [
    {
      name: 'enabled',
      type: 'boolean',
      label: 'Integrações Ativas',
      description: 'Habilitar/desabilitar todas as integrações',
      defaultValue: true
    },
    {
      name: 'webhook_url',
      type: 'url',
      label: 'URL do Webhook',
      description: 'URL para receber notificações de eventos',
      placeholder: 'https://seu-servidor.com/webhook'
    },
    {
      name: 'api_timeout',
      type: 'number',
      label: 'Timeout (segundos)',
      description: 'Tempo máximo de espera para requisições',
      defaultValue: 30,
      validation: (value) => {
        if (value < 5) return 'Mínimo 5 segundos';
        if (value > 300) return 'Máximo 300 segundos';
        return true;
      }
    },
    {
      name: 'retry_attempts',
      type: 'number',
      label: 'Tentativas de Retry',
      description: 'Número de tentativas em caso de falha',
      defaultValue: 3
    },
    {
      name: 'log_requests',
      type: 'boolean',
      label: 'Registrar Requisições',
      description: 'Salvar log de todas as requisições de API',
      defaultValue: false
    }
  ],
  
  // Valores padrão ESPECÍFICOS deste projeto
  defaultValues: {
    enabled: true,
    webhook_url: '',
    api_timeout: 30,
    retry_attempts: 3,
    log_requests: false
  },
  
  // Teste customizado
  onTest: async (values) => {
    try {
      // Exemplo: testar webhook URL
      if (values.webhook_url) {
        const response = await fetch(values.webhook_url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ test: true })
        });
        
        return {
          success: response.ok,
          message: response.ok 
            ? 'Webhook respondeu com sucesso!' 
            : `Webhook retornou ${response.status}`
        };
      }
      
      return {
        success: true,
        message: 'Configurações válidas (sem webhook para testar)'
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Erro ao testar'
      };
    }
  }
};



