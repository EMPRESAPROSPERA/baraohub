# Implementação de Importação de Mensagens - Frontend

## 📋 Visão Geral

Este documento descreve a implementação completa da importação de mensagens do WhatsApp, onde o **N8N busca as mensagens** e o **Frontend salva no Supabase** com progresso em tempo real.

## 🏗️ Arquitetura

```mermaid
sequenceDiagram
    participant UI as Frontend UI
    participant Service as messageImportService
    participant N8N as N8N Workflow
    participant Supabase as Supabase DB
    participant Realtime as Supabase Realtime

    UI->>Supabase: UPDATE step_messages_status = 'processing'
    UI->>N8N: POST /webhook (import_messages)
    N8N->>N8N: Buscar todas páginas (1-1215)
    N8N->>N8N: Normalizar mensagens
    N8N->>UI: Retornar array de mensagens
    
    UI->>Service: saveMessagesInBatches(messages)
    
    loop Para cada lote de 100 mensagens
        Service->>Supabase: UPSERT 100 mensagens
        Service->>Supabase: UPDATE progresso (current/total)
        Supabase->>Realtime: Notificar mudança
        Realtime->>UI: Atualizar barra de progresso
    end
    
    Service->>Supabase: UPDATE step_messages_status = 'completed'
    Realtime->>UI: Notificar conclusão
```

## 📂 Estrutura de Arquivos

### 1. Migration: `017_messages_extended_fields.sql`

Adiciona campos necessários na tabela de mensagens:

```sql
ALTER TABLE mod_comercial_atendimento_chat_conversations_messages
  -- IDs e identificadores
  ADD COLUMN IF NOT EXISTS instance_id UUID,
  ADD COLUMN IF NOT EXISTS wa_timestamp BIGINT,
  ADD COLUMN IF NOT EXISTS ts_message TIMESTAMPTZ,
  
  -- Remetente/Destinatário
  ADD COLUMN IF NOT EXISTS sender_type TEXT,
  ADD COLUMN IF NOT EXISTS sender_wa_id TEXT,
  ADD COLUMN IF NOT EXISTS message_type TEXT,
  ADD COLUMN IF NOT EXISTS from_me BOOLEAN,
  ADD COLUMN IF NOT EXISTS is_group BOOLEAN,
  
  -- Dados brutos
  ADD COLUMN IF NOT EXISTS raw_data JSONB;

-- Índice para performance
CREATE INDEX IF NOT EXISTS idx_messages_instance_timestamp 
  ON mod_comercial_atendimento_chat_conversations_messages(instance_id, wa_timestamp DESC);

-- Constraint para evitar duplicatas
ALTER TABLE mod_comercial_atendimento_chat_conversations_messages
  ADD CONSTRAINT uq_messages_wa_key_id UNIQUE (wa_key_id);
```

### 2. Service: `messageImportService.ts`

**Responsabilidades:**
- ✅ Normalizar mensagens do formato N8N
- ✅ Salvar em lotes de 100 mensagens
- ✅ Atualizar progresso em tempo real
- ✅ Tratamento de erros
- ✅ Evitar duplicatas (UPSERT)

**Funções principais:**

#### `normalizeMessagesFromN8n(rawMessages)`
Converte mensagens do formato Evolution API para o formato do banco:

```typescript
{
  key: { id: '3EB...', fromMe: true, remoteJid: '5511999...' },
  messageTimestamp: 1699123456,
  message: { conversation: 'Olá!' },
  pushName: 'João'
}
↓
{
  wa_key_id: '3EB...',
  wa_timestamp: 1699123456,
  ts_message: '2024-11-05T10:30:56.000Z',
  sender_type: 'agent',
  sender_wa_id: '5511999...',
  message_text: 'Olá!',
  from_me: true,
  is_group: false
}
```

#### `saveMessagesInBatches(messages, instanceId, setupId, onProgress)`
Salva mensagens em lotes:

```typescript
const BATCH_SIZE = 100;

for (let i = 0; i < messages.length; i += BATCH_SIZE) {
  const batch = messages.slice(i, i + BATCH_SIZE);
  
  // Inserir lote com UPSERT (evita duplicatas)
  await supabase
    .from('mod_comercial_atendimento_chat_conversations_messages')
    .upsert(batch, { onConflict: 'wa_key_id', ignoreDuplicates: true });
  
  // Atualizar progresso
  await supabase
    .from('mod_comercial_atendimento_whatsapp_n8n_setup')
    .update({
      step_messages_imported: currentCount,
      step_messages_total: totalMessages,
      import_progress: percentage,
    })
    .eq('id', setupId);
  
  // Callback para UI
  onProgress({ current: currentCount, total: totalMessages, percentage });
  
  // Aguardar 100ms entre lotes
  await sleep(100);
}
```

### 3. Component: `StepImportMessages.tsx`

**Responsabilidades:**
- ✅ Chamar N8N para buscar mensagens
- ✅ Processar mensagens retornadas
- ✅ Exibir progresso em tempo real
- ✅ Subscrever Realtime para atualizações

**Fluxo de importação:**

```typescript
const handleImport = async () => {
  // 1. Marcar como processando
  await supabase.update({ step_messages_status: 'processing' });
  
  // 2. Buscar mensagens do N8N
  const result = await executeSetupStep('import_messages', { ... });
  const rawMessages = result.data.messages; // Array com todas mensagens
  
  // 3. Normalizar mensagens
  const normalized = normalizeMessagesFromN8n(rawMessages);
  
  // 4. Salvar em lotes com progresso
  await saveMessagesInBatches(
    normalized,
    instanceId,
    setupId,
    (progress) => {
      setCurrentMessages(progress.current);
      setTotalMessages(progress.total);
      setProgress(progress.percentage);
    }
  );
};
```

**Subscrição Realtime:**

```typescript
useEffect(() => {
  const channel = supabase
    .channel(`n8n_setup_${setupData.id}`)
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'mod_comercial_atendimento_whatsapp_n8n_setup',
      filter: `id=eq.${setupData.id}`,
    }, (payload) => {
      const newData = payload.new;
      setCurrentMessages(newData.step_messages_imported);
      setTotalMessages(newData.step_messages_total);
      setProgress(Math.round((newData.step_messages_imported / newData.step_messages_total) * 100));
    })
    .subscribe();
    
  return () => supabase.removeChannel(channel);
}, [setupData?.id]);
```

## 🔄 Workflow N8N

O N8N deve retornar um array de mensagens no formato:

```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "key": {
          "id": "3EB0B430B6F...",
          "fromMe": true,
          "remoteJid": "5511999887766@s.whatsapp.net"
        },
        "messageTimestamp": 1699123456,
        "message": {
          "conversation": "Olá, tudo bem?"
        },
        "pushName": "João Silva"
      },
      // ... mais 32.804 mensagens
    ],
    "_metadata": {
      "total_pages": 1215,
      "total_messages": 32805,
      "processed_at": "2024-11-05T10:30:00Z"
    }
  }
}
```

### Exemplo de Workflow N8N

```json
{
  "nodes": [
    {
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "position": [0, 0]
    },
    {
      "name": "Switch",
      "type": "n8n-nodes-base.switch",
      "parameters": {
        "rules": {
          "rules": [
            {
              "value": "={{ $json.body.data.action_type }}",
              "operation": "equals",
              "value2": "import_messages"
            }
          ]
        }
      }
    },
    {
      "name": "Get First Page",
      "type": "n8n-nodes-base.httpRequest",
      "parameters": {
        "url": "={{ $json.server_url }}/chat/findMessages/{{ $json.instance }}",
        "method": "POST",
        "body": { "page": 1 }
      }
    },
    {
      "name": "Generate Pages",
      "type": "n8n-nodes-base.code",
      "parameters": {
        "code": "const totalPages = $json._page_total;\nreturn Array.from({ length: totalPages }, (_, i) => ({ page: i + 1 }));"
      }
    },
    {
      "name": "Loop Pages",
      "type": "n8n-nodes-base.splitInBatches",
      "parameters": {
        "batchSize": 5
      }
    },
    {
      "name": "Fetch Page",
      "type": "n8n-nodes-base.httpRequest",
      "parameters": {
        "url": "={{ $('Edit Fields').item.json.server_url }}/chat/findMessages/{{ $('Edit Fields').item.json.instance }}",
        "method": "POST",
        "body": { "page": "={{ $json.page }}" }
      }
    },
    {
      "name": "Wait",
      "type": "n8n-nodes-base.wait",
      "parameters": {
        "amount": 300
      }
    },
    {
      "name": "Normalize",
      "type": "n8n-nodes-base.code",
      "parameters": {
        "code": "// Normalizar todas as mensagens\nreturn items.flatMap(item => item.json);"
      }
    },
    {
      "name": "Respond",
      "type": "n8n-nodes-base.respondToWebhook",
      "parameters": {
        "respondWith": "json",
        "responseBody": "={{ { success: true, data: { messages: $json } } }}"
      }
    }
  ]
}
```

## 📊 Campos da Tabela de Mensagens

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | UUID | ID único da mensagem |
| `instance_id` | UUID | Referência para instância WhatsApp |
| `wa_key_id` | TEXT | ID único do WhatsApp (chave primária natural) |
| `wa_timestamp` | BIGINT | Timestamp Unix da mensagem |
| `ts_message` | TIMESTAMPTZ | Data/hora normalizada |
| `ts_read` | TIMESTAMPTZ | Data/hora de leitura |
| `sender_type` | TEXT | 'agent' ou 'client' |
| `sender_name` | TEXT | Nome do remetente |
| `sender_wa_id` | TEXT | ID WhatsApp do remetente |
| `sender_wa_number` | TEXT | Número do remetente |
| `recipient_type` | TEXT | 'agent' ou 'client' |
| `recipient_wa_id` | TEXT | ID WhatsApp do destinatário |
| `message_type` | TEXT | 'conversation', 'imageMessage', etc |
| `message_text` | TEXT | Texto da mensagem |
| `status` | TEXT | 'delivered', 'read', etc |
| `from_me` | BOOLEAN | Mensagem enviada por nós |
| `is_group` | BOOLEAN | Mensagem de grupo |
| `raw_data` | JSONB | Dados brutos originais |

## 🎯 Campos de Progresso no `n8n_setup`

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `step_messages_status` | TEXT | 'pending', 'processing', 'completed', 'failed' |
| `step_messages_total` | INTEGER | Total de mensagens a importar |
| `step_messages_imported` | INTEGER | Mensagens já importadas |
| `import_progress` | INTEGER | Porcentagem (0-100) |
| `import_progress_current` | INTEGER | Contador atual |
| `import_progress_total` | INTEGER | Total de itens |
| `step_messages_error` | TEXT | Mensagem de erro (se falhar) |
| `step_messages_completed_at` | TIMESTAMPTZ | Data/hora de conclusão |

## ✅ Vantagens desta Abordagem

1. **Sem Edge Functions**: Mais simples, sem deploy adicional
2. **Progresso em Tempo Real**: UI atualiza via Supabase Realtime
3. **Batch Processing**: Salva em lotes de 100 para não travar
4. **Sem Duplicatas**: Usa UPSERT com `wa_key_id` único
5. **Tratamento de Erros**: Captura e exibe erros detalhados
6. **Performance**: Índices otimizados para consultas
7. **Escalável**: Funciona com milhares de mensagens
8. **Testável**: Fácil de testar no frontend

## 🚀 Como Usar

### 1. No N8N

Configure o workflow para:
- Buscar todas as páginas de mensagens
- Normalizar o formato
- Retornar array completo

### 2. No Frontend

```typescript
// Ao clicar em "Importar Mensagens"
<Button onClick={handleImport}>
  Importar Mensagens
</Button>

// A UI exibirá:
// 📥 Importando mensagens... 42%
// 13.678 de 32.805 mensagens
```

### 3. Monitoramento

```sql
-- Ver progresso atual
SELECT 
  step_messages_status,
  step_messages_imported,
  step_messages_total,
  import_progress,
  step_messages_error
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE id = 'setup_id';

-- Ver mensagens importadas
SELECT COUNT(*) as total, is_group, from_me
FROM mod_comercial_atendimento_chat_conversations_messages
WHERE instance_id = 'instance_id'
GROUP BY is_group, from_me;
```

## 🐛 Troubleshooting

### Problema: "Nenhuma mensagem encontrada"
**Causa**: N8N retornou array vazio
**Solução**: Verificar se o workflow N8N está retornando `data.messages`

### Problema: "Erro ao salvar mensagens"
**Causa**: Dados mal formatados ou constraint violada
**Solução**: Verificar logs do Supabase e estrutura dos dados

### Problema: Progresso não atualiza
**Causa**: Supabase Realtime não subscrito
**Solução**: Verificar se o canal está ativo e se há updates no banco

### Problema: Duplicatas sendo criadas
**Causa**: Constraint `uq_messages_wa_key_id` não existe
**Solução**: Rodar migration 017 novamente

## 📝 Checklist de Implementação

- [x] Migration 017 aplicada
- [x] Service `messageImportService.ts` criado
- [x] Component `StepImportMessages.tsx` atualizado
- [x] Realtime subscrito
- [x] UI com progresso em tempo real
- [x] Tratamento de erros
- [x] Documentação criada
- [ ] Workflow N8N configurado
- [ ] Teste com mensagens reais

## 🎉 Status

✅ **Implementação Frontend completa!**  
⏳ **Aguardando configuração do workflow N8N**

---

**Próximos passos:**
1. Configurar workflow no N8N
2. Testar importação com mensagens reais
3. Validar progresso em tempo real
4. Verificar performance com grandes volumes

