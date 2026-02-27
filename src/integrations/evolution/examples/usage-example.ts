/**
 * 🚀 Exemplo de Uso - Evolution API Melhorada
 * Usa re-exports centralizados do index.ts (evita conflitos de tipos).
 */

import { type EvolutionAPIConfig, createEvolutionAPIClient } from '../services/legacy/api';
import type { FetchMessagesParams, SendMessagePayload } from '../types/evolution-v2';
import { 
  useEvolutionMessages,
} from '../index';

// ===== CONFIGURAÇÃO =====

// Pegue a instância de forma dinâmica (sem hardcode):
const INSTANCE =
  (import.meta as unknown)?.env?.VITE_EVOLUTION_INSTANCE ||
  'SUA_INSTANCIA_EXEMPLO'; // ajuste via .env em tempo de execução

const config: EvolutionAPIConfig = {
  baseURL: 'https://sua-evolution-api.com',
  apiKey: 'sua-api-key',
  timeout: 15000,
};

// Criar cliente
const evolutionClient = createEvolutionAPIClient(config);

// ===== EXEMPLOS DE USO =====

/** 1) Enviar Mensagem de Texto */
async function sendTextMessage() {
  try {
    const payload: SendMessagePayload = {
      instance: INSTANCE,
      number: '5511999999999',
      text: 'Olá! Esta é uma mensagem de teste.',
    };

    const response = await evolutionClient.sendTextMessage(payload.instance, {
      number: payload.number,
      text: payload.text!,
    });

    console.log('✅ Mensagem enviada:', response);
    return response;
  } catch (error) {
    console.error('❌ Erro ao enviar mensagem:', error);
    throw error;
  }
}

/** 2) Enviar Mensagem com Mídia */
async function sendMediaMessage() {
  try {
    const response = await evolutionClient.sendMediaMessage(INSTANCE, {
      number: '5511999999999',
      media: {
        url: 'https://exemplo.com/imagem.jpg',
        type: 'image',
        caption: 'Imagem de teste',
      },
    });

    console.log('✅ Mídia enviada:', response);
    return response;
  } catch (error) {
    console.error('❌ Erro ao enviar mídia:', error);
    throw error;
  }
}

/** 3) Buscar Mensagens */
async function fetchMessages() {
  try {
    const params: FetchMessagesParams = {
      instance: INSTANCE,
      where: {
        key: { remoteJid: '5511999999999@s.whatsapp.net' },
      },
      limit: 50,
    };

    const response = await evolutionClient.fetchMessages(params.instance, params);
    console.log('✅ Mensagens buscadas:', response.messages?.length ?? 0);
    return response;
  } catch (error) {
    console.error('❌ Erro ao buscar mensagens:', error);
    throw error;
  }
}

/** 4) Verificar Status da Instância */
async function checkInstanceStatus() {
  try {
    const status = await evolutionClient.getInstanceStatus(INSTANCE);
    console.log('📱 Status da instância:', status);
    return status;
  } catch (error) {
    console.error('❌ Erro ao verificar status:', error);
    throw error;
  }
}

/** 5) Verificar Saúde da API */
async function checkAPIHealth() {
  try {
    const health = await evolutionClient.getHealth();
    console.log('🏥 Saúde da API:', health);
    return health;
  } catch (error) {
    console.error('❌ Erro ao verificar saúde:', error);
    throw error;
  }
}

/** 6) Configurar Webhook */
async function setupWebhook() {
  try {
    const webhookUrl = 'https://seu-dominio.com/webhook';
    const response = await evolutionClient.setWebhook(INSTANCE, webhookUrl);
    console.log('🔗 Webhook configurado:', response);
    return response;
  } catch (error) {
    console.error('❌ Erro ao configurar webhook:', error);
    throw error;
  }
}

// ===== USO COM HOOKS REACT (exemplo rápido) =====

// import { useEvolutionMessages } from '../hooks/useEvolutionMessages'; // Already imported above

function useEvolutionExample() {
  const { fetchMessages, isFetching, error } = useEvolutionMessages();

  const handleFetchMessages = async () => {
    try {
      await fetchMessages({
        conversationId: 'conversation-123',
        phoneNumber: '5511999999999',
        instanceName: INSTANCE, // sem hardcode
        limit: 50,
      });
    } catch (error) {
      console.error('Erro ao buscar mensagens:', error);
    }
  };

  return { handleFetchMessages, isFetching, error };
}

export {
  sendTextMessage,
  sendMediaMessage,
  fetchMessages,
  checkInstanceStatus,
  checkAPIHealth,
  setupWebhook,
  useEvolutionExample,
};
