# 📨 Importação de Mensagens - Updates Diretos do N8N

## 🎯 Sem Edge Functions - Apenas REST API

O N8N atualiza **diretamente** o Supabase via REST API para cada lote de mensagens processado.

## 🔄 Fluxo Completo

```
┌─────────────────────────────────────────────────────┐
│ N8N: Busca mensagens da Evolution API              │
│ Total: 1215 páginas (~32.805 mensagens)            │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ LOOP: Para cada página (1 até 1215)                │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ 1. SALVAR MENSAGENS                                 │
│    POST /rest/v1/mod_comercial_atendimento_         │
│         whatsapp_messages                           │
│    Body: Array com 27 mensagens                     │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ 2. ATUALIZAR PROGRESSO                              │
│    PATCH /rest/v1/mod_comercial_atendimento_        │
│          whatsapp_n8n_setup?id=eq.{setup_id}        │
│    Body: {                                          │
│      step_messages_imported: 432,                   │
│      step_messages_total: 32805,                    │
│      import_progress: 1                             │
│    }                                                │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Frontend: Recebe update via Supabase Realtime       │
│ UI atualiza automaticamente: "432 de 32805 (1%)"   │
└─────────────────────────────────────────────────────┘
```

## 📡 Requisições HTTP do N8N

### 1. Salvar Lote de Mensagens

**Endpoint:**
```
POST https://soaajmlthzewgdqlcwuj.supabase.co/rest/v1/mod_comercial_atendimento_whatsapp_messages
```

**Headers:**
```json
{
  "apikey": "SUA_SUPABASE_ANON_KEY",
  "Authorization": "Bearer SUA_SUPABASE_ANON_KEY",
  "Content-Type": "application/json",
  "Prefer": "return=minimal"
}
```

**Body (Array de mensagens):**
```json
[
  {
    "instance_id": "4d9f48fb-efcf-4de6-bfef-2cb9b1309617",
    "company_id": "ca5a72d0-55af-4367-bb99-255b2c43c580",
    "conversation_id": null,
    "wa_message_id": "3A8097F65484F3117832",
    "message_content": "A cara do mlk… e ainda mete 7 no perfil",
    "message_type": "text",
    "sender_name": "10316612133066",
    "sender_type": "client",
    "is_from_agent": false,
    "timestamp": "2025-10-23T00:21:18.000Z",
    "wa_timestamp": 1761178878000,
    "media_url": null,
    "media_type": null,
    "media_size": null,
    "media_filename": null,
    "media_key": null,
    "media_has_media": false,
    "is_read": false,
    "is_delivered": false,
    "delivery_status": "received",
    "metadata": {
      "crypto": {},
      "remote_jid": "120363384692575127@g.us",
      "pagination": {
        "page_current": 16,
        "page_total": 1215,
        "item_index": 1,
        "item_total": 27
      }
    }
  },
  // ... mais 26 mensagens
]
```

### 2. Atualizar Progresso

**Endpoint:**
```
PATCH https://soaajmlthzewgdqlcwuj.supabase.co/rest/v1/mod_comercial_atendimento_whatsapp_n8n_setup?id=eq.25ba94d3-bde7-4763-a6f7-9eef7805bd7d
```

**Headers:**
```json
{
  "apikey": "SUA_SUPABASE_ANON_KEY",
  "Authorization": "Bearer SUA_SUPABASE_ANON_KEY",
  "Content-Type": "application/json",
  "Prefer": "return=minimal"
}
```

**Body:**
```json
{
  "step_messages_imported": 432,
  "step_messages_total": 32805,
  "import_progress": 1,
  "import_progress_current": 432,
  "import_progress_total": 32805,
  "updated_at": "2025-11-05T14:30:00Z"
}
```

## 🔢 Cálculo de Progresso

```javascript
// Dentro do loop do N8N
const currentPage = 16;
const totalPages = 1215;
const messagesInThisPage = 27;

// Total acumulado até agora
const totalProcessed = currentPage * messagesInThisPage;

// Total estimado de mensagens
const estimatedTotal = totalPages * 27; // ~32.805

// Progresso em %
const progressPercentage = Math.round((currentPage / totalPages) * 100);

// Update no Supabase
await fetch(supabaseUrl, {
  method: 'PATCH',
  headers: { /* ... */ },
  body: JSON.stringify({
    step_messages_imported: totalProcessed,
    step_messages_total: estimatedTotal,
    import_progress: progressPercentage,
    import_progress_current: totalProcessed,
    import_progress_total: estimatedTotal
  })
});
```

## 🎬 Workflow N8N Sugerido

### Node 1: HTTP Request - Buscar Mensagens Evolution API
```yaml
Method: GET
URL: {{evolution_api_url}}/message/findMessages/{{instance_name}}
Headers:
  apikey: {{evolution_api_key}}
Pagination: Yes
Page Size: 27
```

### Node 2: Loop - Para Cada Página
```yaml
Type: Split in Batches
Batch Size: 1 (processar página por página)
```

### Node 3: Function - Transformar Dados
```javascript
// Transformar mensagens do formato Evolution para Supabase
const messages = $input.all().map(msg => ({
  instance_id: '{{instance_id}}',
  company_id: '{{company_id}}',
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
  media_has_media: msg.media_has,
  is_read: msg.delivery_is_read,
  delivery_status: msg.delivery_status,
  metadata: {
    crypto: msg.crypto_metadata,
    pagination: {
      page_current: msg._page_current,
      page_total: msg._page_total
    }
  }
}));

return { messages };
```

### Node 4: HTTP Request - Salvar Mensagens no Supabase
```yaml
Method: POST
URL: {{supabase_url}}/rest/v1/mod_comercial_atendimento_whatsapp_messages
Headers:
  apikey: {{supabase_anon_key}}
  Authorization: Bearer {{supabase_anon_key}}
  Content-Type: application/json
  Prefer: return=minimal
Body: {{$json.messages}}
```

### Node 5: Function - Calcular Progresso
```javascript
const currentPage = $json.messages[0].metadata.pagination.page_current;
const totalPages = $json.messages[0].metadata.pagination.page_total;
const messagesInPage = $json.messages.length;

const totalProcessed = currentPage * 27; // Assumindo média de 27/página
const estimatedTotal = totalPages * 27;
const progressPercentage = Math.round((currentPage / totalPages) * 100);

return {
  setup_id: '{{setup_id}}',
  step_messages_imported: totalProcessed,
  step_messages_total: estimatedTotal,
  import_progress: progressPercentage,
  import_progress_current: totalProcessed,
  import_progress_total: estimatedTotal
};
```

### Node 6: HTTP Request - Atualizar Progresso
```yaml
Method: PATCH
URL: {{supabase_url}}/rest/v1/mod_comercial_atendimento_whatsapp_n8n_setup?id=eq.{{setup_id}}
Headers:
  apikey: {{supabase_anon_key}}
  Authorization: Bearer {{supabase_anon_key}}
  Content-Type: application/json
  Prefer: return=minimal
Body:
  step_messages_imported: {{$json.step_messages_imported}}
  step_messages_total: {{$json.step_messages_total}}
  import_progress: {{$json.import_progress}}
  import_progress_current: {{$json.import_progress_current}}
  import_progress_total: {{$json.import_progress_total}}
```

### Node 7: IF - Última Página?
```yaml
Condition: {{$json.messages[0].metadata.pagination.page_current}} === {{$json.messages[0].metadata.pagination.page_total}}
True: Ir para Node 8 (Finalizar)
False: Voltar para Node 2 (Próxima página)
```

### Node 8: HTTP Request - Finalizar Importação
```yaml
Method: PATCH
URL: {{supabase_url}}/rest/v1/mod_comercial_atendimento_whatsapp_n8n_setup?id=eq.{{setup_id}}
Body:
  step_messages_status: "completed"
  step_messages_completed_at: "{{$now}}"
  import_progress: 100
```

## 🔑 Credenciais Necessárias

No N8N, configure estas variáveis:

```
SUPABASE_URL=https://soaajmlthzewgdqlcwuj.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
EVOLUTION_API_URL=https://sua-evolution-api.com
EVOLUTION_API_KEY=sua_api_key
```

## ⏱️ Performance

- **27 mensagens por página**
- **1215 páginas total**
- **~32.805 mensagens**
- **Tempo estimado**: 10-20 minutos (depende da velocidade)
- **Updates de progresso**: 1215 (um por página)

## ✅ Vantagens

1. ✅ **Sem Edge Functions**: Apenas REST API
2. ✅ **Progresso em tempo real**: Frontend atualiza automaticamente
3. ✅ **Resiliente**: Se falhar, continua de onde parou
4. ✅ **Escalável**: Funciona com qualquer quantidade
5. ✅ **Simples**: N8N → Supabase direto

---

**Status:** ✅ Pronto para implementação no N8N

