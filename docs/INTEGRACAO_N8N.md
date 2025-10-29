# Integração N8N para Atendimento Live

## 📋 Visão Geral

Este documento descreve a integração do sistema com N8N para automação de workflows no atendimento live via WhatsApp.

## 🏗️ Arquitetura

```
┌─────────────────────────────────────────────┐
│         Sistema Baron (Frontend)            │
│                                             │
│  ┌───────────────────────────────────────┐ │
│  │  N8Q Integration Component            │ │
│  │  - Configuração de credenciais        │ │
│  │  - Seleção de instância WhatsApp      │ │
│  │  - Tag de identificação               │ │
│  └───────────────────────────────────────┘ │
│                      ↓                      │
│  ┌───────────────────────────────────────┐ │
│  │  N8N Service                          │ │
│  │  - Envio de eventos                   │ │
│  │  - Busca de dados do banco            │ │
│  │  - Comunicação com webhook N8N        │ │
│  └───────────────────────────────────────┘ │
└───────────────────┬─────────────────────────┘
                    ↓ HTTP POST
┌─────────────────────────────────────────────┐
│              N8N Instance                   │
│  ┌───────────────────────────────────────┐ │
│  │  Webhook Trigger                      │ │
│  │  - Recebe eventos                     │ │
│  │  - Processa workflows                 │ │
│  └───────────────────────────────────────┘ │
└─────────────────────────────────────────────┘
```

## 🚀 Como Configurar

### 1. Acessar Configurações

1. Acesse o sistema e vá para **WhatsApp Evolution API**
2. Clique em **Configurações** (no menu lateral)
3. Selecione a aba **N8N**

### 2. Preencher Credenciais

- **URL do N8N**: URL base da sua instância N8N (ex: `https://n8n.minhaempresa.com`)
- **API Key**: Chave de autenticação da API N8N
- **ID do Workflow**: ID do workflow principal (opcional)

### 3. Configurar Instância WhatsApp

- **Nome da Instância**: Selecione a instância do WhatsApp que será usada
- **Tag da Instância**: Defina uma tag única para identificar a instância no N8N
- **URL do Webhook**: Será gerada automaticamente, mas pode ser customizada

### 4. Salvar Configuração

Clique em **Salvar Configuração** para persistir as configurações.

## 📊 Estrutura de Dados

### Payload Enviado ao N8N

```typescript
interface N8nWebhookPayload {
  instance_name: string;      // Nome da instância WhatsApp
  instance_tag: string;       // Tag de identificação
  event_type: string;         // Tipo do evento
  data: any;                  // Dados do evento
  timestamp: string;          // Timestamp ISO 8601
}
```

### Tipos de Eventos

- `message_received` - Nova mensagem recebida
- `conversation_started` - Conversa iniciada
- `conversation_assigned` - Conversa atribuída
- `lead_created` - Lead criado
- `conversation_closed` - Conversa encerrada
- `custom_event` - Evento personalizado

### Dados Enviados

O service busca automaticamente do banco de dados:

- **Instância**: Dados da instância WhatsApp (`mod_comercial_atendimento_whatsapp_instances`)
- **Conversas**: Conversas ativas da instância (`mod_comercial_atendimento_chat_conversations`)
- **Mensagens**: Mensagens recentes (`mod_comercial_atendimento_chat_conversations_messages`)

## 💻 Uso no Código

### Exemplo 1: Enviar Evento Simples

```typescript
import { sendToN8n } from '@/services/n8nService';

await sendToN8n(
  'message_received',
  {
    message: 'Olá!',
    phone: '5511999999999',
  },
  'instancia-principal',
  'atendimento-principal'
);
```

### Exemplo 2: Enviar com Dados do Banco

```typescript
import { processAndSendToN8n } from '@/services/n8nService';

await processAndSendToN8n(
  'conversation_started',
  'instancia-principal',
  'atendimento-principal',
  {
    additional: 'data',
  }
);
```

### Exemplo 3: Em um Hook React

```typescript
import { useEffect } from 'react';
import { sendToN8n } from '@/services/n8nService';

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
```

## 🔧 Service API

### `loadN8nConfig()`

Carrega a configuração do N8N do banco de dados.

```typescript
const config = await loadN8nConfig();
```

### `sendToN8n(eventType, data, instanceName, instanceTag)`

Envia um payload diretamente para o webhook do N8N.

```typescript
await sendToN8n('event_type', data, 'instance', 'tag');
```

### `fetchInstanceData(instanceName)`

Busca dados da instância do banco de dados.

```typescript
const data = await fetchInstanceData('instancia-principal');
```

### `processAndSendToN8n(eventType, instanceName, instanceTag, additionalData?)`

Busca dados do banco e envia para o N8N.

```typescript
await processAndSendToN8n('event_type', 'instance', 'tag', extra);
```

## 🗄️ Armazenamento

As configurações são armazenadas na tabela `integration_configs`:

```sql
SELECT * FROM integration_configs 
WHERE integration_type = 'n8n' 
AND is_active = true;
```

### Estrutura do `config_data`

```json
{
  "url": "https://n8n.minhaempresa.com",
  "apiKey": "secret-key",
  "workflowId": "workflow-123",
  "instanceName": "instancia-principal",
  "instanceTag": "atendimento-principal",
  "webhookUrl": "https://n8n.minhaempresa.com/webhook/xyz"
}
```

## 🔍 Debugging

Para debugar problemas com a integração:

1. Verifique o console do navegador para mensagens de erro
2. Verifique se a configuração foi salva corretamente no banco
3. Teste o webhook no N8N usando a URL gerada
4. Verifique se a API Key está correta

## ⚠️ Importante

- As configurações são específicas por empresa (multi-tenant)
- O webhook é gerado automaticamente se não especificado
- A instância do WhatsApp deve estar ativa para o envio funcionar
- Os eventos são enviados de forma assíncrona (não bloqueia o fluxo)

## 📝 Exemplos de Workflows N8N

### Workflow de Notificação

1. Trigger: Webhook recebe evento
2. Filtro: Verifica tipo de evento
3. Ação: Envia notificação (Email, WhatsApp, etc.)

### Workflow de Roteamento

1. Trigger: Webhook recebe `conversation_started`
2. Lógica: Analisa dados da conversa
3. Ação: Atribui a vendedor específico

### Workflow de Análise

1. Trigger: Webhook recebe `message_received`
2. Processamento: Analisa sentimento da mensagem
3. Ação: Atualiza dados do lead

## 🔐 Segurança

- As chaves de API são armazenadas de forma segura
- Comunicação HTTPS obrigatória
- Validação de instância antes do envio
- Logs de auditoria de eventos enviados

