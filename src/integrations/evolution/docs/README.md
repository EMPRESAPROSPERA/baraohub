# 🚀 Evolution API - Sistema Centralizado

## 📋 Visão Geral

Este diretório centraliza **TODAS** as funcionalidades relacionadas à Evolution API, eliminando duplicação de código e facilitando a manutenção.

## 🏗️ Estrutura

```
src/services/evolution-api/
├── hooks/                    # Hooks React centralizados
│   ├── useEvolutionAPI.ts    # Hook principal da Evolution API
│   ├── useWhatsAppIntegration.ts  # Gestão de integrações WhatsApp
│   ├── useWhatsAppRealtime.ts     # Tempo real do WhatsApp
│   ├── useHealthMonitor.ts        # Monitoramento de saúde
│   └── useEvolutionMessages.ts    # Busca de mensagens históricas
├── services/                 # Serviços de backend
│   ├── api.ts               # 🆕 Cliente HTTP Axios
│   ├── supabase.ts          # Operações Supabase
│   ├── HealthManager.ts     # Gerenciador de saúde
│   └── LoggingService.ts    # Sistema de logs
├── types/                   # 🆕 Tipos TypeScript centralizados
│   └── evolution.ts         # Todas as interfaces e tipos
├── examples/                # 🆕 Exemplos de uso
│   └── usage-example.ts     # Exemplos práticos
├── components/              # Componentes React
├── contexts/               # Contextos React
├── lib/                    # Utilitários
└── index.ts               # Exports centralizados
```

## 🆕 Novidades - Cliente HTTP Axios

### **Antes (fetch direto):**

```typescript
const response = await fetch(url, {
  method: 'POST',
  headers: { 'apikey': apiKey },
  body: JSON.stringify(data)
});
```

### **Agora (Axios centralizado):**

```typescript
import { createEvolutionAPIClient } from '@/services/evolution-api';

const client = createEvolutionAPIClient({
  baseURL: 'https://sua-api.com',
  apiKey: 'sua-key'
});

const response = await client.sendTextMessage('ANNAMP', {
  number: '5511999999999',
  text: 'Olá!'
});
```

## 🔧 Hooks Disponíveis

### `useEvolutionAPI`

Hook principal para interação com a Evolution API.

```typescript
import { useEvolutionAPI } from '@/services/evolution-api';

const { status, sendMessage, isConnected } = useEvolutionAPI();
```

### `useWhatsAppIntegration`

Gestão de integrações WhatsApp.

```typescript
import { useWhatsAppIntegration } from '@/services/evolution-api';

const { integrations, createIntegration, updateIntegration } = useWhatsAppIntegration();
```

### `useWhatsAppRealtime`

Tempo real do WhatsApp.

```typescript
import { useWhatsAppRealtime } from '@/services/evolution-api';

const { isConnected, connectionStatus } = useWhatsAppRealtime();
```

### `useHealthMonitor`

Monitoramento de saúde da API.

```typescript
import { useHealthMonitor } from '@/services/evolution-api';

const { healthStatus, lastCheck } = useHealthMonitor();
```

### `useEvolutionMessages`

Busca de mensagens históricas da Evolution API.

```typescript
import { useEvolutionMessages } from '@/services/evolution-api';

const { fetchMessages, isFetching, error } = useEvolutionMessages();

// Buscar mensagens
await fetchMessages({
  conversationId: 'conversation-id',
  phoneNumber: '5511999999999',
  instanceName: 'ANNAMP',
  limit: 50
});
```

## 📡 Arquitetura das Chamadas

### **Webhooks (Recebimento Automático)**

```
WhatsApp → Evolution API → Webhook → Edge Function → Supabase
```

### **Requisições Demandadas (Solicitações Ativas)**

```
Frontend → useEvolutionMessages → Evolution API → Supabase
```

## 🔄 Migração de Código

### ❌ **ANTES (Código Duplicado)**

```typescript
// src/modules/atendimento/hooks/useEvolutionMessages.ts
import { useEvolutionMessages } from '../../hooks/useEvolutionMessages';
```

### ✅ **DEPOIS (Centralizado)**

```typescript
// src/modules/atendimento/components/conversation/ConversationChat.tsx
import { useEvolutionMessages } from '@/services/evolution-api';
```

## 🎯 Benefícios da Centralização

1. **✅ Eliminação de Duplicação**: Código único para cada funcionalidade
2. **✅ Manutenção Simplificada**: Mudanças em um local só
3. **✅ Consistência**: Mesma lógica em toda aplicação
4. **✅ Testabilidade**: Hooks centralizados são mais fáceis de testar
5. **✅ Performance**: Menos código duplicado = menor bundle
6. **🆕 Tipagem Forte**: TypeScript centralizado e consistente
7. **🆕 Cliente HTTP Robusto**: Axios com interceptors e tratamento de erro

## 🚀 Como Usar

### Importação Centralizada

```typescript
import {
  useEvolutionAPI,
  useWhatsAppIntegration,
  useWhatsAppRealtime,
  useHealthMonitor,
  useEvolutionMessages,
  createEvolutionAPIClient,
  type SendMessagePayload,
  type EvolutionMessage
} from '@/services/evolution-api';
```

### Configuração da Evolution API

```typescript
// Configuração do cliente
const client = createEvolutionAPIClient({
  baseURL: 'https://sua-evolution-api.com',
  apiKey: 'sua-api-key'
});

// Uso em hooks
const { sendMessage, isConnected } = useEvolutionAPI();
```

## 🆕 Cliente HTTP Axios

### **Criação do Cliente:**

```typescript
import { createEvolutionAPIClient, type EvolutionAPIConfig } from '@/services/evolution-api';

const config: EvolutionAPIConfig = {
  baseURL: 'https://sua-evolution-api.com',
  apiKey: 'sua-api-key',
  timeout: 15000
};

const client = createEvolutionAPIClient(config);
```

### **Métodos Disponíveis:**

```typescript
// Enviar mensagem de texto
await client.sendTextMessage('ANNAMP', {
  number: '5511999999999',
  text: 'Olá!'
});

// Enviar mídia
await client.sendMediaMessage('ANNAMP', {
  number: '5511999999999',
  media: {
    url: 'https://exemplo.com/imagem.jpg',
    type: 'image',
    caption: 'Imagem de teste'
  }
});

// Buscar mensagens
await client.fetchMessages('ANNAMP', {
  where: {
    key: {
      remoteJid: '5511999999999@s.whatsapp.net'
    }
  },
  limit: 50
});

// Verificar status da instância
await client.getInstanceStatus('ANNAMP');

// Verificar saúde da API
await client.getHealth();

// Configurar webhook
await client.setWebhook('ANNAMP', 'https://seu-dominio.com/webhook');
```

## 🆕 Tipos TypeScript Centralizados

### **Importação de Tipos:**

```typescript
import type {
  SendMessagePayload,
  SendMessageResponse,
  EvolutionMessage,
  InstanceInfo,
  WebhookConfig,
  HealthStatus
} from '@/services/evolution-api';
```

### **Tipos Principais:**

```typescript
// Payload para envio de mensagem
interface SendMessagePayload {
  instance: string;
  number: string;
  text?: string;
  media?: {
    url: string;
    type: 'image' | 'video' | 'audio' | 'document';
    caption?: string;
  };
}

// Resposta de envio
interface SendMessageResponse {
  success: boolean;
  id?: string;
  error?: string;
  timestamp?: number;
}

// Informações da instância
interface InstanceInfo {
  instance: string;
  status: 'online' | 'offline' | 'connecting' | 'disconnected';
  phone?: {
    number: string;
    battery?: number;
    plugged?: boolean;
  };
}
```

## 🆕 Exemplos Práticos

Veja `examples/usage-example.ts` para exemplos completos de uso.

## ⚠️ Regras Importantes

1. **NUNCA** crie hooks Evolution API fora de `@/services/evolution-api/`
2. **SEMPRE** use imports centralizados: `@/services/evolution-api`
3. **MANTENHA** a estrutura organizada
4. **DOCUMENTE** novos hooks no README
5. **🆕 USE** o cliente Axios para todas as chamadas HTTP
6. **🆕 IMPORTE** tipos do arquivo centralizado

## 🔍 Verificação

Para verificar se a migração foi bem-sucedida:

1. **Teste os imports**:

   ```typescript
   import { useEvolutionMessages } from '@/services/evolution-api';
   ```

2. **Verifique se não há duplicação**:
   - Não deve existir `useEvolutionMessages` em outros locais
   - Todos os imports devem apontar para `@/services/evolution-api`

3. **Teste a funcionalidade**:
   - Botão de refresh deve funcionar
   - Mensagens devem ser carregadas corretamente
   - Logs devem aparecer no console

## 🆕 Próximos Passos

1. **Migrar hooks existentes** para usar o novo cliente Axios
2. **Adicionar testes** para os novos tipos e métodos
3. **Documentar** todos os tipos disponíveis
4. **Criar exemplos** para cada funcionalidade

## ✅ Status da Migração

### **Concluído:**

- ✅ `useEvolutionMessages` - Migrado para cliente Axios
- ✅ `useEvolutionAPI` - Migrado para cliente Axios
- ✅ Tipos centralizados - Implementados
- ✅ Cliente HTTP Axios - Implementado
- ✅ Documentação atualizada

### **Pendente:**

- 🔄 `useWhatsAppIntegration` - Já bem estruturado, não precisa migração
- 🔄 `useWhatsAppRealtime` - Verificar se precisa migração
- 🔄 `useHealthMonitor` - Verificar se precisa migração

## 🎉 Resultados da Migração

### **Benefícios Alcançados:**

1. **Código mais limpo** - Eliminação de duplicação
2. **Tipagem forte** - TypeScript centralizado
3. **Cliente HTTP robusto** - Axios com interceptors
4. **Manutenção simplificada** - Mudanças em um local só
5. **Performance melhorada** - Menos código duplicado

### **Funcionalidades Mantidas:**

- ✅ Botão de refresh funciona
- ✅ Envio de mensagens funciona
- ✅ Carregamento de mensagens funciona
- ✅ Logs de debug funcionam
- ✅ Build sem erros
- ✅ Compatibilidade mantida
