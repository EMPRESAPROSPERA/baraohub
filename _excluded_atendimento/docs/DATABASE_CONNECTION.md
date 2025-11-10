# Conexão com Banco de Dados - Módulo de Atendimento

## Visão Geral

O módulo de atendimento se conecta ao **Supabase** (PostgreSQL) para gerenciar conversas, mensagens e integrações de WhatsApp. Este documento explica como essa conexão funciona e como utilizá-la corretamente.

## Arquitetura de Conexão

```
┌─────────────────────────────────────────────────────────────┐
│                    Módulo de Atendimento                     │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  Components/Hooks                                             │
│  (useConversations, useMessages, etc.)                        │
│       │                                                        │
│       ↓                                                        │
│  React Query Layer                                            │
│  (useQuery, useMutation, queryClient)                         │
│       │                                                        │
│       ↓                                                        │
│  Database Service Layer                                       │
│  (src/modules/atendimento/services/database/)                 │
│       │                                                        │
│       ↓                                                        │
│  Supabase Client                                              │
│  (@/integrations/supabase/client)                             │
│       │                                                        │
│       ↓                                                        │
│  Supabase (PostgreSQL)                                        │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## Tabelas Utilizadas

### 1. `chat_conversations`

Armazena as conversas do WhatsApp/chat.

**Campos principais:**

- `id`: UUID único da conversa
- `client_name`: Nome do cliente
- `client_phone`: Telefone do cliente
- `status`: Status da conversa (open, pending, assigned, closed, etc.)
- `wa_instance_name`: Nome da instância WhatsApp
- `assigned_to`: ID do usuário atribuído
- `last_message`: Última mensagem da conversa
- `last_message_at`: Data/hora da última mensagem

### 2. `chat_conversations_messages`

Armazena as mensagens individuais de cada conversa.

**Campos principais:**

- `id`: UUID único da mensagem
- `conversation_id`: Referência à conversa
- `message`: Conteúdo da mensagem
- `sender_type`: Tipo do remetente (client, agent)
- `from_agent`: Booleano indicando se é do agente
- `timestamp`: Data/hora da mensagem
- `wa_timestamp`: Timestamp do WhatsApp

### 3. `whatsapp_instances`

Armazena as instâncias do WhatsApp conectadas.

**Campos principais:**

- `id`: UUID único
- `instance_name`: Nome da instância
- `api_url`: URL da Evolution API
- `api_key`: Chave de API
- `is_active`: Status de ativação

### 4. `seller_assignments`

Atribuições de vendedores a instâncias.

**Campos principais:**

- `seller_id`: ID do vendedor
- `wa_instance_name`: Nome da instância atribuída

## Como Usar a Conexão

### 1. Importar o Cliente

```typescript
import { supabase } from '@/modules/atendimento/services/database';
```

Este é o cliente centralizado que deve ser usado em todo o módulo.

### 2. Queries Simples

```typescript
// Buscar todas as conversas
const { data, error } = await supabase
  .from('chat_conversations')
  .select('*')
  .eq('status', 'open');

if (error) {
  console.error('Erro:', error);
  return;
}

console.log('Conversas abertas:', data);
```

### 3. Com React Query (Recomendado)

```typescript
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/modules/atendimento/services/database';

function useOpenConversations() {
  return useQuery({
    queryKey: ['conversations', 'open'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('chat_conversations')
        .select('*')
        .eq('status', 'open');
      
      if (error) throw error;
      return data;
    }
  });
}
```

### 4. Mutations (Inserir/Atualizar)

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/modules/atendimento/services/database';

function useSendMessage() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ conversationId, message }) => {
      const { data, error } = await supabase
        .from('chat_conversations_messages')
        .insert([{
          conversation_id: conversationId,
          message,
          sender_type: 'agent'
        }])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      // Invalidar cache para atualizar a UI
      queryClient.invalidateQueries(['messages']);
    }
  });
}
```

### 5. Realtime Subscriptions

```typescript
import { useEffect } from 'react';
import { supabase } from '@/modules/atendimento/services/database';

function useConversationSubscription(conversationId: string) {
  useEffect(() => {
    const channel = supabase
      .channel(`conversation-${conversationId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'chat_conversations',
        filter: `id=eq.${conversationId}`
      }, (payload) => {
        console.log('Conversa atualizada:', payload);
        // Atualizar estado/cache aqui
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId]);
}
```

## Queries Pré-definidas

O módulo fornece queries centralizadas em `src/modules/atendimento/services/database/queries.ts`:

```typescript
import { 
  conversationQueries,
  messageQueries,
  instanceQueries,
  assignmentQueries,
  subscriptions
} from '@/modules/atendimento/services/database';

// Buscar conversas
const conversations = await conversationQueries.getAll();
const openConversations = await conversationQueries.getByStatus('open');

// Buscar mensagens
const messages = await messageQueries.getByConversation(conversationId);

// Subscribe a mudanças
const channel = subscriptions.subscribeToConversations((payload) => {
  console.log('Nova atualização:', payload);
});
```

## Boas Práticas

### 1. Sempre Use React Query

- Gerencia cache automaticamente
- Evita requisições duplicadas
- Facilita atualização da UI

### 2. Tratamento de Erros

```typescript
const { data, error, isLoading } = useQuery({
  queryKey: ['conversations'],
  queryFn: async () => {
    const { data, error } = await supabase
      .from('chat_conversations')
      .select('*');
    
    if (error) throw error;
    return data;
  }
});

if (error) {
  return <div>Erro: {error.message}</div>;
}
```

### 3. Invalidação de Cache

Sempre invalide o cache após mutações:

```typescript
onSuccess: () => {
  queryClient.invalidateQueries(['conversations']);
  queryClient.invalidateQueries(['messages', conversationId]);
}
```

### 4. Cleanup de Subscriptions

Sempre faça cleanup de subscriptions no useEffect:

```typescript
useEffect(() => {
  const channel = supabase.channel('name').subscribe();
  
  return () => {
    supabase.removeChannel(channel);
  };
}, []);
```

## Performance

### Limitação de Resultados

```typescript
.select('*')
.limit(50)
```

### Paginação

```typescript
.select('*')
.range(0, 49)  // Primeiros 50
.range(50, 99) // Próximos 50
```

### Ordenação

```typescript
.order('last_message_at', { ascending: false })
```

### Filtros Compostos

```typescript
.or('status.eq.open,status.eq.pending')
.in('wa_instance_name', ['instance1', 'instance2'])
```

## Troubleshooting

### Erro: "Failed to fetch"

- Verificar URL do Supabase
- Verificar credenciais (anon key)
- Verificar conexão de rede

### Erro: "Row Level Security"

- Verificar políticas RLS no Supabase
- Verificar autenticação do usuário

### Dados não atualizam em tempo real

- Verificar se subscription está ativa
- Verificar se o channel está subscribed
- Verificar filtros do subscription

### Query retorna vazio

- Verificar filtros aplicados
- Verificar RLS policies
- Verificar dados no banco usando dashboard Supabase

## Referências

- [Documentação Supabase](https://supabase.com/docs)
- [React Query](https://tanstack.com/query/latest)
- [Supabase Realtime](https://supabase.com/docs/guides/realtime)

