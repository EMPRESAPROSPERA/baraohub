/**
 * EXEMPLO DE USO - N8N Service
 * 
 * Este arquivo demonstra como usar o n8nService para integrar com N8N
 */

import { sendToN8n, processAndSendToN8n } from './n8nService';

// ==========================================
// EXEMPLO 1: Enviar evento simples
// ==========================================

async function exemploEnvioSimples() {
  await sendToN8n(
    'message_received',
    {
      message: 'Olá!',
      phone: '5511999999999',
    },
    'instancia-principal',
    'atendimento-principal'
  );
}

// ==========================================
// EXEMPLO 2: Enviar evento com dados do banco
// ==========================================

async function exemploComDadosBanco() {
  // Busca automaticamente dados da instância e envia para N8N
  await processAndSendToN8n(
    'conversation_started',  // Tipo do evento
    'instancia-principal',   // Nome da instância
    'atendimento-principal', // Tag da instância
    {
      additional: 'data',    // Dados adicionais opcionais
    }
  );
}

// ==========================================
// EXEMPLO 3: Usar em um hook do React
// ==========================================

// Em um componente React, você pode usar assim:

import { useEffect } from 'react';
import { sendToN8n } from '@/modules/crm/comercial/atendimento/services/n8nService';

function useN8nIntegration() {
  const handleMessageReceived = async (message: any) => {
    await sendToN8n(
      'message_received',
      message,
      'instancia-principal',
      'atendimento-principal'
    );
  };

  return { handleMessageReceived };
}

// ==========================================
// EXEMPLO 4: Integrar com sistema de atendimento
// ==========================================

// Em mod_comercial/atendimento/services/

import { processAndSendToN8n } from '@/modules/crm/comercial/atendimento/services/n8nService';

async function onNewMessage(messageData: any) {
  // Processar mensagem normalmente...
  
  // Enviar para N8N se configurado
  await processAndSendToN8n(
    'new_message',
    messageData.instanceName,
    messageData.instanceTag,
    {
      message: messageData.content,
      from: messageData.from,
      conversation_id: messageData.conversationId,
    }
  );
}

async function onConversationAssigned(conversationData: any) {
  // Assinar conversa normalmente...
  
  // Enviar para N8N
  await processAndSendToN8n(
    'conversation_assigned',
    conversationData.instanceName,
    conversationData.instanceTag,
    conversationData
  );
}

async function onLeadCreated(leadData: any) {
  // Criar lead normalmente...
  
  // Enviar para N8N
  await processAndSendToN8n(
    'lead_created',
    leadData.instanceName,
    leadData.instanceTag,
    leadData
  );
}

