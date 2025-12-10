# N8N - Importação de Mensagens em Lotes com Salvamento no Banco

## 📋 Visão Geral

Este documento descreve o workflow do N8N para importar mensagens do WhatsApp em lotes, salvando-as diretamente no banco de dados Supabase com atualização de progresso em tempo real.

## 🔄 Diferenças em Relação ao Workflow Anterior

### ❌ Workflow Antigo (Problemático)
- Processava TODAS as 1215 páginas
- Retornava TUDO de uma vez no final
- **NÃO salvava no banco de dados**
- Sem atualização de progresso
- Timeout em grandes volumes

### ✅ Workflow Novo (Otimizado)
- Processa páginas em lotes de 5
- Salva cada lote no banco **imediatamente**
- Atualiza progresso em tempo real via PATCH
- Frontend recebe atualizações via Supabase Realtime
- Escalável para milhares de mensagens

---

## 📊 Estrutura do Workflow

```mermaid
graph TD
    A[Webhook POST] --> B[Edit Fields]
    B --> C{Switch}
    C -->|import_messages| D[Find Messages]
    D --> E[Generate Pages Array]
    E --> F[Loop Over Items - Batch 5]
    F --> G[HTTP Fetch Page]
    G --> H[Normalize Messages]
    H --> I[Save to Supabase]
    I --> J[Update Progress]
    J --> K{More pages?}
    K -->|Yes| F
    K -->|No| L[Mark Complete]
    L --> M[Respond to Webhook]
```

---

## 🎯 Nodes do Workflow

### 1. **Webhook** (Início)
- **Tipo**: `n8n-nodes-base.webhook`
- **Método**: POST
- **Path**: `/evolution-setup`
- **Função**: Recebe solicitação do frontend

**Payload Esperado**:
```json
{
  "data": {
    "action_type": "import_messages",
    "ev_instance_name": "my-instance",
    "setup_id": "uuid-do-setup",
    "instance_id": "uuid-da-instancia",
    "company_id": "uuid-da-empresa",
    "user_id": "uuid-do-usuario"
  }
}
```

---

### 2. **Edit Fields** (Extração de Variáveis)
- **Tipo**: `n8n-nodes-base.set`
- **Função**: Extrai e prepara variáveis globais

**Saída**:
```json
{
  "server_url": "https://api.chatprospero.com.br",
  "api_key_global": "{{KEY}}",
  "action_type": "import_messages",
  "instance": "my-instance",
  "setup_id": "uuid",
  "instance_id": "uuid",
  "company_id": "uuid",
  "user_id": "uuid"
}
```

---

### 3. **Switch** (Roteamento)
- **Tipo**: `n8n-nodes-base.switch`
- **Condição**: `action_type === 'import_messages'`
- **Saída**: Rota "Find Messages"

---

### 4. **Find Messages** (Primeira Requisição)
- **Tipo**: `n8n-nodes-base.httpRequest`
- **Método**: POST
- **URL**: `{{server_url}}/chat/findMessages/{{instance}}`
- **Header**: `apikey: {{api_key_global}}`
- **Função**: Busca metadados (total de páginas)

**Resposta**:
```json
{
  "messages": {
    "currentPage": 1,
    "pages": 1215,
    "records": [...]
  }
}
```

---

### 5. **Generate Pages Array** (Code Node)
- **Tipo**: `n8n-nodes-base.code`
- **Função**: Gera array com todas as páginas (1 até totalPages)

**Código**:
```javascript
const totalPages = Number(items?.[0]?.json?.messages?.pages ?? 1);
const { server_url, instance, api_key_global, setup_id, instance_id, company_id, user_id } = $json;

const out = [];
for (let p = 1; p <= totalPages; p++) {
  out.push({
    json: {
      page: p,
      currentPage: p,
      totalPages: totalPages,
      server_url,
      instance,
      api_key_global,
      setup_id,
      instance_id,
      company_id,
      user_id,
      batch_id: `batch-${Date.now()}-${setup_id}` // ID único do batch
    },
  });
}
return out;
```

---

### 6. **Loop Over Items** (Processamento em Lotes)
- **Tipo**: `n8n-nodes-base.splitInBatches`
- **Batch Size**: 5 páginas por vez
- **Função**: Processa 5 páginas simultaneamente

---

### 7. **HTTP Fetch Page** (Buscar Página)
- **Tipo**: `n8n-nodes-base.httpRequest`
- **Método**: POST
- **URL**: `{{server_url}}/chat/findMessages/{{instance}}`
- **Body**: `{ "page": {{$json.page}} }`
- **Retry**: 3 tentativas com 5s de intervalo

---

### 8. **Normalize Messages** (Code Node - Normalização)
- **Tipo**: `n8n-nodes-base.code`
- **Função**: Converte dados da Evolution API para formato do banco

**Mapeamento de Campos**:

| Campo Evolution API | Campo Banco | Transformação |
|---------------------|-------------|---------------|
| `key.id` | `whatsapp_message_id` | Direto |
| `messageTimestamp` | `wa_timestamp` | `ts * 1000` |
| `messageTimestamp` | `ts_message` | `new Date(ts * 1000).toISOString()` |
| `key.fromMe` | `is_from_me` | Direto |
| `key.fromMe` | `sender_type` | `fromMe ? 'agent' : 'client'` |
| `pushName` | `sender_name` | Direto |
| `messageType` | `message_type` | Normalizado (`conversation`→`text`, `imageMessage`→`image`) |
| Texto extraído | `content` | Função `extractText()` |
| `message.imageMessage.url` | `media_url` | Condicional |
| `MessageUpdate[].status` | `delivery_status` | Mapeado (`READ`, `DELIVERED`, `SENT`) |

**Código Completo**: Ver arquivo JSON do workflow anexo

---

### 9. **Save to Supabase** (HTTP Request - Batch Insert)
- **Tipo**: `n8n-nodes-base.httpRequest`
- **Método**: POST
- **URL**: `https://soaajmlthzewgdqlcwuj.supabase.co/rest/v1/mod_comercial_atendimento_chat_conversations_messages`
- **Headers**:
  - `apikey`: Supabase Anon Key
  - `Authorization`: Bearer + Anon Key
  - `Content-Type`: application/json
  - `Prefer`: resolution=ignore-duplicates,return=minimal

**Body**:
```json
[
  {
    "whatsapp_message_id": "3A...",
    "conversation_id": null, // Será preenchido depois
    "instance_id": "uuid",
    "content": "Mensagem...",
    "message_type": "text",
    "wa_timestamp": 1761603200000,
    "ts_message": "2025-10-27T22:13:20.000Z",
    "sender_type": "client",
    "sender_name": "João",
    "media_has": false,
    "delivery_status": "received",
    "crypto_metadata": {...},
    "import_batch_id": "batch-1730923456-uuid",
    "import_page_number": 16,
    "import_page_total": 1215
  }
]
```

**Configuração Importante**:
- `Prefer: resolution=ignore-duplicates` → Ignora mensagens duplicadas (idempotência)
- `return=minimal` → Não retorna dados (performance)

---

### 10. **Update Progress** (HTTP Request - PATCH)
- **Tipo**: `n8n-nodes-base.httpRequest`
- **Método**: PATCH
- **URL**: `https://soaajmlthzewgdqlcwuj.supabase.co/rest/v1/mod_comercial_atendimento_whatsapp_n8n_setup?id=eq.{{setup_id}}`
- **Headers**:
  - `apikey`: Supabase Anon Key
  - `Authorization`: Bearer + Anon Key
  - `Content-Type`: application/json
  - `Prefer`: return=minimal

**Body** (calculado dinamicamente):
```json
{
  "import_progress": {{Math.round((currentPage / totalPages) * 100)}},
  "import_progress_current": {{currentPage * 25}}, // estimativa: 25 mensagens/página
  "import_progress_total": {{totalPages * 25}},
  "step_messages_status": "processing",
  "step_messages_imported": {{currentPage * 25}}
}
```

**Realtime**: O Supabase Realtime detecta a mudança e atualiza o frontend automaticamente

---

### 11. **Wait** (Rate Limiting)
- **Tipo**: `n8n-nodes-base.wait`
- **Duração**: 300ms
- **Função**: Evitar sobrecarga da API Evolution

---

### 12. **Mark Complete** (HTTP Request - Finalização)
- **Tipo**: `n8n-nodes-base.httpRequest`
- **Método**: PATCH
- **Condição**: Executado apenas quando `isLastBatch === true`

**Body**:
```json
{
  "step_messages_status": "completed",
  "step_messages_total": {{totalMessages}},
  "step_messages_imported": {{totalMessages}},
  "import_progress": 100,
  "step_messages_completed_at": "{{$now.toISO()}}"
}
```

---

### 13. **Respond to Webhook** (Resposta)
- **Tipo**: `n8n-nodes-base.respondToWebhook`
- **Função**: Retorna sucesso ao frontend

**Resposta**:
```json
{
  "success": true,
  "total_pages": 1215,
  "estimated_messages": 30375,
  "batch_id": "batch-1730923456-uuid"
}
```

---

## 📥 Dados Salvos no Banco

### Exemplo de Mensagem de Texto:
```json
{
  "whatsapp_message_id": "3A8CDAA9F851FFD9F938",
  "conversation_id": null,
  "instance_id": "4d9f48fb-efcf-4de6-bfef-2cb9b1309617",
  "content": "Olá, tudo bem?",
  "message_type": "text",
  "wa_timestamp": 1761591924000,
  "ts_message": "2025-10-27T19:05:24.000Z",
  "ts_read": null,
  "sender_type": "client",
  "sender_name": "5511999948961",
  "sender_is_agent": false,
  "media_has": false,
  "delivery_channel": "whatsapp",
  "delivery_status": "received",
  "delivery_is_read": false,
  "delivery_is_delivered": false,
  "crypto_metadata": {
    "ev_source": "ios",
    "ev_remoteJid": "5511999948961@s.whatsapp.net",
    "ev_instanceId": "78a5eaff-ed38-4a86-8766-f9452e8bde1e"
  },
  "import_source": "n8n_batch",
  "import_batch_id": "batch-1730923456-abc123",
  "import_page_number": 16,
  "import_page_total": 1215,
  "created_at": "2025-11-05T06:10:00.000Z"
}
```

### Exemplo de Mensagem com Imagem:
```json
{
  "whatsapp_message_id": "3EB071F94E8BDA143D115C",
  "conversation_id": null,
  "instance_id": "4d9f48fb-efcf-4de6-bfef-2cb9b1309617",
  "content": "Imagem: 🚨 É HOJE! 19h, ao vivo no YouTube...",
  "message_type": "image",
  "wa_timestamp": 1761665508000,
  "ts_message": "2025-10-28T15:31:48.000Z",
  "sender_type": "client",
  "sender_name": "152626545078455",
  "sender_is_agent": false,
  "media_has": true,
  "media_url": "https://mmg.whatsapp.net/o1/v/t24/...",
  "media_type": "image",
  "media_size": 126584,
  "media_width": 1080,
  "media_height": 1350,
  "media_key": "SVGQT6qsxQ+pSWmnu2v9ZiefuL2Yw3U3waAWJVXMsLo=",
  "media_mimetype": "image/jpeg",
  "msg_attachments": {
    "ev_directPath": "/o1/v/t24/f2/m235/...",
    "ev_fileSha256": "FYBc...",
    "ev_fileEncSha256": "3u0abJ...",
    "ev_imageSourceType": "USER_IMAGE"
  },
  "delivery_status": "received",
  "import_batch_id": "batch-1730923456-abc123",
  "import_page_number": 16,
  "import_page_total": 1215
}
```

---

## 🔧 Implementação do Workflow N8N

### Node: Save to Supabase (Código Completo)

```javascript
// ===== Configuração Supabase =====
const SUPABASE_URL = 'https://soaajmlthzewgdqlcwuj.supabase.co';
const SUPABASE_ANON_KEY = '{{SUA_ANON_KEY}}'; // Buscar do config

// ===== Metadados do Batch =====
const setupId = $('Edit Fields').item.json.setup_id;
const instanceId = $('Edit Fields').item.json.instance_id;
const companyId = $('Edit Fields').item.json.company_id;
const batchId = $('Edit Fields').item.json.batch_id;
const currentPage = $json._page_current;
const totalPages = $json._page_total;

// ===== Preparar Mensagens para Insert =====
const messages = items.map(item => {
  const msg = item.json;
  
  return {
    // IDs
    whatsapp_message_id: msg.ev_wa_message_id,
    conversation_id: null, // Será preenchido posteriormente via função
    instance_id: instanceId,
    
    // Conteúdo
    content: msg.ev_msg_content,
    message_type: msg.ev_msg_type,
    
    // Timestamps
    wa_timestamp: msg.ev_wa_timestamp,
    ts_message: msg.ev_ts_message,
    ts_read: msg.ev_ts_read || null,
    
    // Remetente
    sender_type: msg.ev_sender_type,
    sender_name: msg.ev_sender_name,
    sender_is_agent: msg.ev_sender_is_agent,
    
    // Mídia
    media_has: msg.ev_media_has,
    media_url: msg.ev_media_url,
    media_type: msg.ev_media_type,
    media_size: msg.ev_media_size,
    media_filename: msg.ev_media_filename,
    media_key: msg.ev_media_key,
    media_mimetype: msg.ev_media_mimetype,
    media_width: msg.ev_media_width,
    media_height: msg.ev_media_height,
    media_duration: msg.ev_media_duration,
    media_thumbnail: msg.ev_media_thumbnail,
    media_decrypted_url: msg.ev_media_decrypted_url,
    media_is_decrypted: msg.ev_media_is_decrypted,
    msg_attachments: msg.ev_msg_attachments,
    
    // Entrega
    delivery_channel: msg.ev_delivery_channel,
    delivery_status: msg.ev_delivery_status,
    delivery_is_read: msg.ev_delivery_is_read,
    delivery_is_delivered: msg.ev_delivery_is_delivered,
    
    // Interações
    interaction_reply_to: msg.ev_interaction_reply_to,
    interaction_reply_context: msg.ev_interaction_reply_context,
    interaction_is_forwarded: msg.ev_interaction_is_forwarded,
    interaction_forward_count: msg.ev_interaction_forward_count,
    interaction_reactions: msg.ev_interaction_reactions,
    interaction_mentions: msg.ev_interaction_mentions,
    interaction_location: msg.ev_interaction_location,
    interaction_contact_info: msg.ev_interaction_contact_info,
    
    // Criptografia
    crypto_metadata: msg.ev_crypto_metadata,
    
    // Import tracking
    import_source: 'n8n_batch',
    import_batch_id: batchId,
    import_page_number: msg.ev__page_current,
    import_page_total: msg.ev__page_total,
  };
});

// ===== HTTP Request para Supabase =====
const options = {
  method: 'POST',
  url: `${SUPABASE_URL}/rest/v1/mod_comercial_atendimento_chat_conversations_messages`,
  headers: {
    'apikey': SUPABASE_ANON_KEY,
    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    'Prefer': 'resolution=ignore-duplicates,return=minimal'
  },
  body: JSON.stringify(messages)
};

return [{ json: { ...options, messagesCount: messages.length, currentPage, totalPages } }];
```

---

### Node: Update Progress (Código)

```javascript
const setupId = $('Edit Fields').item.json.setup_id;
const currentPage = $json.currentPage;
const totalPages = $json.totalPages;
const messagesCount = $json.messagesCount;

// Estimar total de mensagens (baseado em ~25 msg/página)
const avgMsgPerPage = 25;
const currentTotal = currentPage * avgMsgPerPage;
const estimatedTotal = totalPages * avgMsgPerPage;
const progress = Math.round((currentPage / totalPages) * 100);

const SUPABASE_URL = 'https://soaajmlthzewgdqlcwuj.supabase.co';
const SUPABASE_ANON_KEY = '{{SUA_ANON_KEY}}';

return [{
  json: {
    method: 'PATCH',
    url: `${SUPABASE_URL}/rest/v1/mod_comercial_atendimento_whatsapp_n8n_setup?id=eq.${setupId}`,
    headers: {
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal'
    },
    body: JSON.stringify({
      step_messages_status: 'processing',
      import_progress: progress,
      import_progress_current: currentTotal,
      import_progress_total: estimatedTotal,
      step_messages_imported: currentTotal
    })
  }
}];
```

---

## 📈 Exemplo de Progresso em Tempo Real

### Estado no Banco (Durante Processamento):

| Página | Progresso | Current | Total | Status |
|--------|-----------|---------|-------|--------|
| 1/1215 | 0% | 25 | 30,375 | processing |
| 16/1215 | 1% | 400 | 30,375 | processing |
| 121/1215 | 10% | 3,025 | 30,375 | processing |
| 607/1215 | 50% | 15,175 | 30,375 | processing |
| 1215/1215 | 100% | 30,375 | 30,375 | completed |

### Frontend (Via Realtime):
```
Importando Mensagens...
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 50%
15.175 de 30.375 mensagens (Página 607/1215)
```

---

## 🎯 Vantagens do Novo Workflow

✅ **Escalabilidade**: Suporta milhares de mensagens sem timeout
✅ **Progresso em Tempo Real**: Frontend atualiza automaticamente
✅ **Idempotência**: Re-executar não cria duplicatas
✅ **Performance**: Batch inserts de ~25 mensagens por vez
✅ **Confiabilidade**: Retry automático em falhas
✅ **Auditoria**: Rastreamento completo via `import_batch_id`

---

## 🚀 Próximos Passos

1. ✅ Aplicar migration 017 (campos estendidos)
2. ⏳ Modificar workflow N8N (adicionar nodes de save + progress)
3. ⏳ Implementar UI com progresso em tempo real
4. ⏳ Testar importação completa
5. ⏳ Documentar para equipe

---

## ⚠️ Notas Importantes

- **conversation_id será NULL** inicialmente (preenchido depois via função)
- **instance_id é salvo corretamente** nas conversas através do node "Code - Prepare Conversation SQL":
  - Busca `instance_id` do node "Edit Fields" usando `$('Edit Fields').item.json.instance_id`
  - Se não estiver disponível, faz lookup usando `wa_instance_identifier` do metadata via subquery SQL
  - Atualiza conversas existentes que tenham `instance_id` NULL no `ON CONFLICT`
- **Estimativa de ~25 msg/página** pode variar conforme conversas
- **Batch de 5 páginas** = ~125 mensagens por lote
- **1215 páginas** ÷ 5 = 243 lotes
- **Tempo estimado**: ~243 lotes × 1.5s = **~6 minutos**

