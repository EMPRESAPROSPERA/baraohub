# 📨 Estrutura de Importação de Mensagens N8N

## 📊 Formato dos Dados Recebidos

O N8N envia as mensagens em **lotes paginados**:

### Metadados de Paginação

Cada mensagem contém informações de progresso:

```json
{
  "_page_current": 16,           // Página atual
  "_page_total": 1215,            // Total de páginas
  "_page_info": "Página 16 de 1215 — emitidos: 27",
  "_page_item_index": 1,          // Índice do item na página
  "_page_item_total": 27          // Total de itens nesta página
}
```

### Exemplo Completo

```json
[
  {
    "sys_conversation_id": null,
    "msg_content": "A cara do mlk… e ainda mete 7 no perfil",
    "msg_type": "text",
    "msg_attachments": null,
    "sender_type": "client",
    "sender_name": "10316612133066",
    "sender_is_agent": false,
    "ts_message": "2025-10-23T00:21:18.000Z",
    "ts_read": null,
    "wa_message_id": "3A8097F65484F3117832",
    "wa_timestamp": 1761178878000,
    "media_url": null,
    "media_type": null,
    "media_size": null,
    "media_filename": null,
    "media_key": null,
    "media_has": false,
    "crypto_metadata": { /* ... */ },
    "delivery_channel": "whatsapp",
    "delivery_status": "received",
    "delivery_is_read": false,
    "delivery_is_delivered": false,
    "_page_current": 16,
    "_page_total": 1215,
    "_page_info": "Página 16 de 1215 — emitidos: 27",
    "_page_item_index": 1,
    "_page_item_total": 27
  },
  // ... mais 26 mensagens nesta página
]
```

## 🔄 Fluxo de Processamento

### Página 1 (27 mensagens)
```
N8N → Supabase Edge Function → Salvar 27 mensagens
Progress: 27/32805 (0.08%)
```

### Página 16 (27 mensagens)
```
N8N → Supabase Edge Function → Salvar 27 mensagens
Progress: 432/32805 (1.32%)
```

### Página 1215 (últimas mensagens)
```
N8N → Supabase Edge Function → Salvar N mensagens
Progress: 32805/32805 (100%)
Status: 'completed'
```

## 📁 Campos Importantes

### Identificação da Mensagem
- `wa_message_id`: ID único do WhatsApp
- `wa_timestamp`: Timestamp Unix
- `ts_message`: ISO 8601 timestamp

### Conteúdo
- `msg_content`: Texto da mensagem
- `msg_type`: "text", "image", "video", "document", "sticker", "audio"
- `msg_attachments`: Metadados de mídia (se houver)

### Mídia
- `media_url`: URL da mídia criptografada
- `media_type`: Tipo de mídia
- `media_size`: Tamanho em bytes
- `media_filename`: Nome do arquivo
- `media_key`: Chave de criptografia
- `media_has`: Boolean indicando se tem mídia
- `media_mimetype`: MIME type

### Remetente
- `sender_type`: "client" ou "agent"
- `sender_name`: ID do remetente (número LID)
- `sender_is_agent`: Boolean

### Status de Entrega
- `delivery_channel`: "whatsapp"
- `delivery_status`: "received", "sent", "delivered", "read"
- `delivery_is_read`: Boolean
- `delivery_is_delivered`: Boolean

### Interações
- `interaction_reply_to`: ID da mensagem respondida
- `interaction_reply_context`: Contexto da resposta
- `interaction_is_forwarded`: Boolean
- `interaction_forward_count`: Número de forwards
- `interaction_reactions`: Array de reações
- `interaction_mentions`: Array de menções

### Criptografia
- `crypto_metadata`: Objeto complexo com chaves, contextos, etc.

## 🔢 Cálculo de Progresso

```javascript
const totalPages = 1215;
const currentPage = 16;
const totalMessages = totalPages * avgMessagesPerPage; // ~32805

// Para cada lote recebido:
const progressPercentage = Math.round((currentPage / totalPages) * 100);
const messagesProcessed = currentPage * avgMessagesPerPage;

// Update no banco:
UPDATE mod_comercial_atendimento_whatsapp_n8n_setup
SET
  step_messages_imported = messagesProcessed,
  step_messages_total = totalMessages,
  import_progress = progressPercentage,
  import_progress_current = messagesProcessed,
  import_progress_total = totalMessages
WHERE id = setup_id;
```

## 📊 Estatísticas do Exemplo

- **Total de Páginas**: 1215
- **Média de Mensagens por Página**: ~27
- **Total Estimado de Mensagens**: ~32.805
- **Páginas mostradas**: 16-20 (5 páginas = ~150 mensagens)

## 🎯 Tipos de Mensagem Identificados

1. **text**: Mensagens de texto simples
2. **image**: Imagens com URL e metadata
3. **video**: Vídeos (55s de duração no exemplo)
4. **document**: PDFs e outros documentos
5. **sticker**: Stickers/figurinhas
6. **viewOnceMessageV2**: Mensagens que desaparecem

## ⚡ Otimização de Processamento

### Batch Insert Recomendado

```typescript
// Processar lote de 27 mensagens de uma só vez
const batch = messages.map(msg => ({
  instance_id: setupData.instance_id,
  company_id: setupData.company_id,
  conversation_id: null, // Será vinculado depois
  wa_message_id: msg.wa_message_id,
  message_content: msg.msg_content,
  message_type: msg.msg_type,
  sender_name: msg.sender_name,
  sender_type: msg.sender_type,
  is_from_agent: msg.sender_is_agent,
  timestamp: msg.ts_message,
  wa_timestamp: msg.wa_timestamp,
  media_url: msg.media_url,
  media_type: msg.media_type,
  media_size: msg.media_size,
  media_filename: msg.media_filename,
  is_read: msg.delivery_is_read,
  is_delivered: msg.delivery_is_delivered,
  delivery_status: msg.delivery_status,
  metadata: {
    crypto: msg.crypto_metadata,
    attachments: msg.msg_attachments,
    interactions: {
      reply_to: msg.interaction_reply_to,
      is_forwarded: msg.interaction_is_forwarded,
      reactions: msg.interaction_reactions,
      mentions: msg.interaction_mentions
    },
    pagination: {
      page_current: msg._page_current,
      page_total: msg._page_total,
      page_info: msg._page_info,
      item_index: msg._page_item_index,
      item_total: msg._page_item_total
    }
  }
}));

// Inserir em batch
await supabase
  .from('mod_comercial_atendimento_whatsapp_messages')
  .insert(batch);
```

## 🔐 Campos de Segurança

- Todas as mensagens têm `crypto_metadata` com:
  - `messageSecret`: Chave secreta da mensagem
  - `contextInfo`: Contexto e configurações
  - `instanceId`: ID da instância Evolution
  - `remoteJid`: ID do chat/grupo

---

**Última atualização:** 05/11/2025  
**Status:** ✅ Estrutura documentada e pronta para implementação

