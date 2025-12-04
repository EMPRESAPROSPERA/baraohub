# N8N - Formato de Retorno para Importação de Mensagens (COM PAGINAÇÃO)

## 📋 Visão Geral

Este documento especifica o formato que o workflow N8N deve retornar ao frontend para importação de mensagens.

**IMPORTANTE:** O frontend agora suporta PAGINAÇÃO! O N8N pode retornar mensagens em múltiplas páginas.

## ✅ Formato Esperado pelo Frontend

### Com Paginação (RECOMENDADO para muitas mensagens)

```json
{
  "success": true,
  "data": {
    "messages": [
      // ... array com até 100-200 mensagens por página ...
    ],
    "pagination": {
      "current_page": 1,
      "total_pages": 10,
      "total_messages": 1000,
      "per_page": 100,
      "has_next_page": true,
      "has_previous_page": false
    }
  }
}
```

### Sem Paginação (para poucos mensagens)

```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "key": {
          "id": "3EB0B430B6F1D1E9ABBD",
          "fromMe": true,
          "remoteJid": "5511999887766@s.whatsapp.net"
        },
        "messageTimestamp": 1699123456,
        "message": {
          "conversation": "Olá, tudo bem?"
        },
        "pushName": "João Silva"
      },
      {
        "key": {
          "id": "BAE5F8D4C2A...",
          "fromMe": false,
          "remoteJid": "554499887766@s.whatsapp.net"
        },
        "messageTimestamp": 1699123500,
        "message": {
          "extendedTextMessage": {
            "text": "Tudo ótimo! E você?"
          }
        },
        "pushName": "Maria Santos"
      },
      {
        "key": {
          "id": "A1B2C3D4E5F...",
          "fromMe": true,
          "remoteJid": "120363123456789012@g.us"
        },
        "messageTimestamp": 1699123600,
        "message": {
          "imageMessage": {
            "caption": "Olha só essa foto!",
            "mimetype": "image/jpeg",
            "url": "https://..."
          }
        },
        "pushName": "Você"
      }
    ],
    "_metadata": {
      "total_pages": 1215,
      "total_messages": 32805,
      "processed_at": "2024-11-05T10:30:00Z",
      "instance": "baron-uni",
      "server_url": "https://api.chatprospero.com.br"
    }
  }
}
```

## 📝 Estrutura Detalhada

### Root Object
```typescript
{
  success: boolean;        // true se sucesso, false se erro
  error?: string;          // Mensagem de erro (se success = false)
  data: {
    messages: Message[];   // Array de mensagens
    _metadata?: object;    // Metadados opcionais
  }
}
```

### Message Object

Cada mensagem deve conter:

```typescript
{
  key: {
    id: string;           // ID único da mensagem no WhatsApp
    fromMe: boolean;      // true se enviada por nós
    remoteJid: string;    // ID do chat (número@s.whatsapp.net ou grupo@g.us)
  },
  messageTimestamp: number;  // Unix timestamp (segundos)
  pushName?: string;         // Nome do contato
  message: {
    // Tipo de mensagem (apenas UM dos abaixo):
    conversation?: string;                    // Texto simples
    extendedTextMessage?: {                   // Texto formatado
      text: string;
    },
    imageMessage?: {                          // Imagem
      caption?: string;
      mimetype: string;
      url: string;
    },
    videoMessage?: { ... },                   // Vídeo
    audioMessage?: { ... },                   // Áudio
    documentMessage?: { ... },                // Documento
    stickerMessage?: { ... },                 // Sticker
    // ... outros tipos
  }
}
```

## 🎯 Campos Obrigatórios vs Opcionais

### ✅ Obrigatórios
- `key.id` - ID único da mensagem
- `key.fromMe` - Quem enviou
- `key.remoteJid` - Para quem/de quem
- `messageTimestamp` - Quando foi enviada
- `message` - Conteúdo da mensagem

### 📌 Opcionais
- `pushName` - Nome do contato
- `message.conversation` ou outro tipo
- `_metadata` - Metadados adicionais

## 🔍 Exemplos de Tipos de Mensagem

### 1. Texto Simples
```json
{
  "key": { "id": "ABC...", "fromMe": true, "remoteJid": "5511..." },
  "messageTimestamp": 1699123456,
  "message": {
    "conversation": "Olá!"
  }
}
```

### 2. Texto Formatado / Link
```json
{
  "key": { "id": "DEF...", "fromMe": false, "remoteJid": "5511..." },
  "messageTimestamp": 1699123456,
  "message": {
    "extendedTextMessage": {
      "text": "Confira: https://example.com"
    }
  }
}
```

### 3. Imagem
```json
{
  "key": { "id": "GHI...", "fromMe": true, "remoteJid": "5511..." },
  "messageTimestamp": 1699123456,
  "message": {
    "imageMessage": {
      "caption": "Olha essa foto!",
      "mimetype": "image/jpeg",
      "url": "https://...",
      "fileLength": 123456
    }
  }
}
```

### 4. Mensagem de Grupo
```json
{
  "key": {
    "id": "JKL...",
    "fromMe": false,
    "remoteJid": "120363123456789012@g.us"  // Termina com @g.us
  },
  "messageTimestamp": 1699123456,
  "pushName": "João do Grupo",
  "message": {
    "conversation": "Mensagem do grupo!"
  }
}
```

## ⚙️ Como o Frontend Processa

### 1. Validação
```typescript
const rawMessages = result.data?.messages || result.data || [];

if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
  // Exibir "Nenhuma mensagem encontrada"
  return;
}
```

### 2. Normalização
```typescript
const normalized = rawMessages.map(msg => ({
  wa_key_id: msg.key?.id,
  wa_timestamp: msg.messageTimestamp,
  ts_message: new Date(msg.messageTimestamp * 1000).toISOString(),
  
  sender_type: msg.key?.fromMe ? 'agent' : 'client',
  sender_name: msg.pushName || null,
  sender_wa_id: msg.key?.remoteJid,
  sender_wa_number: msg.key?.remoteJid?.split('@')[0],
  
  message_type: Object.keys(msg.message || {})[0] || 'unknown',
  message_text: 
    msg.message?.conversation 
    || msg.message?.extendedTextMessage?.text
    || msg.message?.imageMessage?.caption
    || '',
  
  from_me: msg.key?.fromMe || false,
  is_group: (msg.key?.remoteJid || '').endsWith('@g.us'),
  
  raw_data: msg,  // Mantém dados originais
}));
```

### 3. Salvamento em Lotes
```typescript
for (let i = 0; i < normalized.length; i += 100) {
  const batch = normalized.slice(i, i + 100);
  
  await supabase
    .from('mod_comercial_atendimento_chat_conversations_messages')
    .upsert(batch, { 
      onConflict: 'wa_key_id',
      ignoreDuplicates: true 
    });
}
```

## 🚨 Casos de Erro

### Erro: Formato Inválido
```json
{
  "success": false,
  "error": "Failed to fetch messages from Evolution API"
}
```

**Frontend trata assim:**
```typescript
if (!result.success) {
  throw new Error(result.error || 'Falha ao buscar mensagens do N8N');
}
```

### Erro: Array Vazio
```json
{
  "success": true,
  "data": {
    "messages": []
  }
}
```

**Frontend exibe:**
"Nenhuma mensagem encontrada"

## 🎯 Workflow N8N Recomendado

```
Webhook → Switch → Get First Page → Generate Pages
  ↓
Loop Pages (5 por vez) → Fetch Page → Wait 300ms
  ↓
Aggregate All Messages → Normalize Format
  ↓
Respond to Webhook
```

### Node "Normalize Format" (Code)

```javascript
// Pegar todas as mensagens de todos os items
const allMessages = items.flatMap(item => item.json);

// Retornar no formato esperado
return [{
  json: {
    success: true,
    data: {
      messages: allMessages,
      _metadata: {
        total_pages: $('Get First Page').item.json._page_total,
        total_messages: allMessages.length,
        processed_at: new Date().toISOString(),
        instance: $('Edit Fields').item.json.instance
      }
    }
  }
}];
```

### Node "Respond to Webhook"

```json
{
  "respondWith": "json",
  "responseBody": "={{ $json }}"
}
```

## ✅ Checklist de Validação

Antes de enviar para o frontend, verifique:

- [ ] `data.messages` é um array?
- [ ] Cada mensagem tem `key.id`?
- [ ] Cada mensagem tem `key.fromMe` (boolean)?
- [ ] Cada mensagem tem `key.remoteJid`?
- [ ] Cada mensagem tem `messageTimestamp` (número)?
- [ ] Cada mensagem tem `message` com pelo menos um tipo?
- [ ] IDs são únicos (sem duplicatas)?

## 🎉 Resumo

**O que o N8N DEVE fazer:**
1. ✅ Buscar TODAS as páginas de mensagens
2. ✅ Agregar em um único array
3. ✅ Retornar `{ success: true, data: { messages: [...] } }`

**O que o N8N NÃO PRECISA fazer:**
1. ❌ Salvar no banco (frontend faz isso)
2. ❌ Normalizar formato (frontend faz isso)
3. ❌ Atualizar progresso (frontend faz isso)
4. ❌ Processar em lotes (apenas buscar)

---

**Última atualização**: 2024-11-05  
**Autor**: Baron Uni Nexus Team

