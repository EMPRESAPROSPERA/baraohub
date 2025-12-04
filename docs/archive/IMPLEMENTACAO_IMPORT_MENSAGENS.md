# 📨 Implementação Completa - Importação de Mensagens em Lotes

## 📅 Data de Implementação: 05/11/2025

---

## 🎯 Objetivo

Implementar sistema completo de importação de mensagens do WhatsApp via N8N com:
- ✅ Progresso em tempo real
- ✅ Processamento em lotes (batches)
- ✅ Atualização automática da UI
- ✅ Sem Edge Functions (apenas REST API)

---

## 📊 Estrutura de Dados

### Formato Recebido do N8N

Cada lote contém ~27 mensagens com metadados de paginação:

```json
[
  {
    "sys_conversation_id": null,
    "msg_content": "Texto da mensagem",
    "msg_type": "text",
    "sender_name": "10316612133066",
    "sender_type": "client",
    "sender_is_agent": false,
    "ts_message": "2025-10-23T00:21:18.000Z",
    "wa_message_id": "3A8097F65484F3117832",
    "wa_timestamp": 1761178878000,
    "media_url": null,
    "media_type": null,
    "delivery_status": "received",
    "delivery_is_read": false,
    "_page_current": 16,        // ← Página atual
    "_page_total": 1215,         // ← Total de páginas
    "_page_item_index": 1,       // ← Índice nesta página
    "_page_item_total": 27       // ← Total de itens na página
  }
]
```

**Total Estimado**: 1215 páginas × 27 mensagens = **~32.805 mensagens**

---

## 🗄️ Tabelas do Banco de Dados

### 1. `mod_comercial_atendimento_whatsapp_n8n_setup`

Campos de progresso para importação:

| Campo | Tipo | Descrição | Exemplo |
|-------|------|-----------|---------|
| `step_messages_status` | TEXT | Status da importação | `'processing'` |
| `step_messages_total` | INTEGER | Total de mensagens | `32805` |
| `step_messages_imported` | INTEGER | Mensagens já importadas | `432` |
| `step_messages_completed_at` | TIMESTAMPTZ | Data de conclusão | `NULL` ou timestamp |
| `step_messages_error` | TEXT | Mensagem de erro | `NULL` |
| `step_messages_data` | JSONB | Metadados adicionais | `{}` |
| `import_progress` | INTEGER | Progresso em % (0-100) | `1` |
| `import_progress_current` | INTEGER | Itens processados | `432` |
| `import_progress_total` | INTEGER | Total de itens | `32805` |

**Migration:** `015_add_import_progress_fields.sql` ✅ **APLICADA**

### 2. `mod_comercial_atendimento_chat_conversations_messages`

Tabela onde as mensagens são salvas:

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | UUID | ID único |
| `conversation_id` | UUID | ID da conversa |
| `instance_id` | UUID | ID da instância |
| `wa_message_id` | TEXT | ID único do WhatsApp |
| `message_content` | TEXT | Conteúdo da mensagem |
| `message_type` | TEXT | Tipo (text, image, video, etc.) |
| `sender_name` | TEXT | Nome do remetente |
| `is_from_agent` | BOOLEAN | Se foi enviado por agente |
| `timestamp` | TIMESTAMPTZ | Data/hora da mensagem |
| `wa_timestamp` | BIGINT | Timestamp Unix do WhatsApp |
| `media_url` | TEXT | URL da mídia |
| `media_type` | TEXT | Tipo de mídia |
| `is_read` | BOOLEAN | Se foi lida |
| `delivery_status` | TEXT | Status de entrega |
| `metadata` | JSONB | Metadados completos |

---

## 🔧 Implementação

### Backend: Mapeamento Step → DB

**Arquivo:** `src/modules/comercial/atendimento/services/n8nSetupService.ts`

**Correção Aplicada:**

```typescript
// Linha 170-180
let dbStepKey: string = step;
if (step === 'create_instance') {
  dbStepKey = 'create';
} else if (step === 'find_contacts') {
  dbStepKey = 'contacts';
} else if (step === 'import_messages') {
  dbStepKey = 'messages';  // ✅ ADICIONADO
}
```

**Problema resolvido:** 
- ❌ Antes: Tentava usar `step_import_messages_status` (não existe)
- ✅ Agora: Usa `step_messages_status` (existe)

### Frontend: Remoção do Campo "Dias para Importar"

**Arquivo:** `src/modules/comercial/atendimento/components/evolution-setup/StepImportMessages.tsx`

**Alterações:**

1. ❌ **Removido:** Estado `daysToImport`
2. ❌ **Removido:** Input para selecionar dias
3. ❌ **Removido:** Labels e descrições
4. ❌ **Removido:** Parâmetro `days` do payload
5. ✅ **Mantido:** Progresso em tempo real
6. ✅ **Mantido:** Barra de progresso
7. ✅ **Mantido:** Contador de mensagens

**Resultado:** Interface mais limpa que importa todo o histórico disponível.

---

## 🚀 Workflow N8N (Sem Edge Functions)

### Visão Geral

```
┌─────────────────────────────────────────────────┐
│ 1. HTTP Request - Buscar Mensagens Evolution   │
│    GET /message/findMessages/{instance_name}    │
│    Paginação automática (27 msgs/página)        │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│ 2. Loop - Para cada página (1-1215)            │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│ 3. Function - Transformar para formato Supabase│
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│ 4. HTTP Request - Salvar Mensagens             │
│    POST /rest/v1/mod_comercial_atendimento_     │
│         chat_conversations_messages             │
│    Body: [msg1, msg2, ..., msg27]              │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│ 5. Function - Calcular Progresso               │
│    currentPage = 16                             │
│    totalPages = 1215                            │
│    progress = (16/1215) * 100 = 1%             │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│ 6. HTTP Request - Atualizar Progresso          │
│    PATCH /rest/v1/mod_comercial_atendimento_    │
│          whatsapp_n8n_setup?id=eq.{setup_id}    │
│    Body: {                                      │
│      step_messages_imported: 432,               │
│      step_messages_total: 32805,                │
│      import_progress: 1                         │
│    }                                            │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│ 7. IF - É a última página?                     │
│    Se SIM → Node 8 (Finalizar)                 │
│    Se NÃO → Volta para Node 2 (próxima página) │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│ 8. HTTP Request - Finalizar Importação         │
│    PATCH /rest/v1/...n8n_setup?id=eq.{setup_id} │
│    Body: {                                      │
│      step_messages_status: "completed",         │
│      step_messages_completed_at: NOW(),         │
│      import_progress: 100                       │
│    }                                            │
└─────────────────────────────────────────────────┘
```

### Configuração Detalhada

#### Node 3: Function - Transformar Dados

```javascript
// Extrair metadados de paginação
const firstMessage = $input.all()[0].json;
const pageCurrent = firstMessage._page_current;
const pageTotal = firstMessage._page_total;

// Transformar mensagens
const messages = $input.all().map(item => {
  const msg = item.json;
  return {
    instance_id: '{{instance_id}}',
    company_id: '{{company_id}}',
    conversation_id: null,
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
    media_key: msg.media_key,
    media_has_media: msg.media_has,
    is_read: msg.delivery_is_read,
    is_delivered: msg.delivery_is_delivered,
    delivery_status: msg.delivery_status,
    metadata: {
      crypto: msg.crypto_metadata,
      attachments: msg.msg_attachments,
      interactions: {
        reply_to: msg.interaction_reply_to,
        reply_context: msg.interaction_reply_context,
        is_forwarded: msg.interaction_is_forwarded,
        forward_count: msg.interaction_forward_count,
        reactions: msg.interaction_reactions,
        mentions: msg.interaction_mentions,
        location: msg.interaction_location,
        contact_info: msg.interaction_contact_info
      },
      remote_jid: msg.crypto_metadata?.remoteJid,
      source: msg.crypto_metadata?.source,
      pagination: {
        page_current: msg._page_current,
        page_total: msg._page_total,
        page_info: msg._page_info,
        item_index: msg._page_item_index,
        item_total: msg._page_item_total
      }
    }
  };
});

return {
  messages,
  pageCurrent,
  pageTotal
};
```

#### Node 5: Function - Calcular Progresso

```javascript
const currentPage = $json.pageCurrent;
const totalPages = $json.pageTotal;
const messagesInPage = $json.messages.length;

// Acumulado até agora
const totalProcessed = currentPage * 27;

// Estimativa total
const estimatedTotal = totalPages * 27;

// Progresso em %
const progressPercentage = Math.round((currentPage / totalPages) * 100);

return {
  step_messages_imported: totalProcessed,
  step_messages_total: estimatedTotal,
  import_progress: progressPercentage,
  import_progress_current: totalProcessed,
  import_progress_total: estimatedTotal,
  updated_at: new Date().toISOString()
};
```

---

## 🎨 Frontend: Atualização Automática

### Component: StepImportMessages.tsx

```typescript
// Monitora mudanças em tempo real via Supabase Realtime
useEffect(() => {
  if (setupData?.step_messages_total && setupData?.step_messages_imported) {
    const calc = Math.round(
      (setupData.step_messages_imported / setupData.step_messages_total) * 100
    );
    setProgress(calc);
  }
}, [setupData]); // ← Executado a cada update do banco
```

### UI - Barra de Progresso

```tsx
{(isProcessing || isImporting) && (
  <div className="space-y-2">
    <div className="flex justify-between text-sm">
      <span>Importando mensagens...</span>
      <span>{progress}%</span>
    </div>
    <Progress value={progress} />
    <p className="text-xs text-muted-foreground text-center">
      {setupData.step_messages_imported || 0} de {setupData.step_messages_total || 0} mensagens
    </p>
  </div>
)}
```

**Resultado:**
```
Importando mensagens...                             1%
[████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░]
432 de 32805 mensagens
```

---

## 📡 Requisições HTTP (N8N → Supabase)

### 1. Salvar Mensagens (Batch Insert)

```http
POST https://soaajmlthzewgdqlcwuj.supabase.co/rest/v1/mod_comercial_atendimento_chat_conversations_messages
apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
Prefer: return=minimal

[
  {mensagem1},
  {mensagem2},
  ...
  {mensagem27}
]
```

### 2. Atualizar Progresso

```http
PATCH https://soaajmlthzewgdqlcwuj.supabase.co/rest/v1/mod_comercial_atendimento_whatsapp_n8n_setup?id=eq.25ba94d3-bde7-4763-a6f7-9eef7805bd7d
apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
Prefer: return=minimal

{
  "step_messages_imported": 432,
  "step_messages_total": 32805,
  "import_progress": 1,
  "import_progress_current": 432,
  "import_progress_total": 32805,
  "updated_at": "2025-11-05T14:30:00Z"
}
```

### 3. Finalizar Importação (Última Página)

```http
PATCH https://soaajmlthzewgdqlcwuj.supabase.co/rest/v1/mod_comercial_atendimento_whatsapp_n8n_setup?id=eq.25ba94d3-bde7-4763-a6f7-9eef7805bd7d

{
  "step_messages_status": "completed",
  "step_messages_completed_at": "2025-11-05T14:35:00Z",
  "step_messages_imported": 32805,
  "step_messages_total": 32805,
  "import_progress": 100,
  "import_progress_current": 32805,
  "import_progress_total": 32805
}
```

---

## 🔢 Exemplo de Progressão

| Página | Mensagens | Total Acum. | Progresso % | UI Mostra |
|--------|-----------|-------------|-------------|-----------|
| 1 | 27 | 27 | 0% | "27 de 32805 (0%)" |
| 10 | 27 | 270 | 1% | "270 de 32805 (1%)" |
| 100 | 27 | 2700 | 8% | "2700 de 32805 (8%)" |
| 500 | 27 | 13500 | 41% | "13500 de 32805 (41%)" |
| 1000 | 27 | 27000 | 82% | "27000 de 32805 (82%)" |
| 1215 | 27 | 32805 | 100% | "✓ 32805 de 32805 (100%)" |

---

## ⚙️ Correções Implementadas

### 1. Mapeamento de Steps (n8nSetupService.ts)

**Problema:** 
```
PGRST204: Could not find column 'step_import_messages_status'
```

**Solução:**
```typescript
else if (step === 'import_messages') {
  dbStepKey = 'messages';
}
```

**Status:** ✅ **CORRIGIDO**

### 2. Remoção de "Dias para Importar"

**Antes:**
- Campo de input para selecionar dias (1-365)
- Parâmetro `days` enviado ao N8N

**Agora:**
- Interface limpa sem configuração de dias
- Importa todo o histórico disponível
- Configuração default no backend

**Status:** ✅ **REMOVIDO**

---

## 📚 Documentação Criada

| Arquivo | Descrição |
|---------|-----------|
| `docs/N8N_MESSAGE_IMPORT_STRUCTURE.md` | Estrutura completa dos dados de mensagens |
| `docs/N8N_MESSAGE_BATCH_DIRECT_UPDATE.md` | Workflow N8N com REST API direta |
| `docs/N8N_PROGRESS_BATCH_IMPORT.md` | Conceitos de importação em lotes |
| `docs/IMPLEMENTACAO_IMPORT_MENSAGENS.md` | **Este documento** - Visão completa |

---

## 🧪 Teste Completo

### 1. Clicar em "Importar Mensagens"

**Esperado:**
- Status muda para `'processing'`
- Progresso inicia em 0%
- Barra de progresso aparece

### 2. N8N Processa Lotes

**A cada página processada:**
- ✅ 27 mensagens salvas no banco
- ✅ Progresso atualizado (1%, 2%, 3%...)
- ✅ UI atualiza automaticamente via Realtime
- ✅ Contador mostra: "432 de 32805 mensagens"

### 3. Finalização

**Quando completar:**
- Status muda para `'completed'`
- Progresso = 100%
- Botão mostra: "✓ Mensagens Importadas"
- Timestamp de conclusão salvo

---

## 🔐 Segurança

### RLS (Row Level Security)

Todas as tabelas têm RLS habilitado:

```sql
-- Apenas o usuário que criou pode ver/editar
CREATE POLICY "Users can read own setups"
ON mod_comercial_atendimento_whatsapp_n8n_setup
FOR SELECT
USING (created_by = auth.uid() OR check_user_has_scope_access(company_id));
```

### Autenticação N8N

O N8N usa **Supabase Anon Key** que respeita todas as policies RLS.

---

## ⚡ Performance

### Estimativas

- **Total de Mensagens**: ~32.805
- **Páginas**: 1.215
- **Mensagens por Página**: ~27
- **Tempo Estimado**: 10-20 minutos
- **Updates de Progresso**: 1.215 (um por página)
- **Batch Inserts**: 1.215 (27 mensagens por vez)

### Otimizações

1. ✅ **Batch Inserts**: 27 mensagens de uma vez
2. ✅ **Índices**: `wa_message_id`, `conversation_id`, `timestamp`
3. ✅ **Sem Duplicatas**: `UNIQUE(wa_message_id)` ou `ON CONFLICT`
4. ✅ **Realtime Throttle**: Updates a cada página (não a cada mensagem)

---

## 📊 Monitoramento

### Logs no Console

```javascript
console.log('[N8N] Página 16/1215 - 432 mensagens processadas (1%)');
console.log('[N8N] Página 500/1215 - 13500 mensagens processadas (41%)');
console.log('[N8N] ✅ Importação concluída - 32805 mensagens (100%)');
```

### Query de Validação

```sql
-- Ver progresso atual
SELECT 
  id,
  step_messages_status,
  step_messages_imported,
  step_messages_total,
  import_progress,
  updated_at
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE instance_id = '4d9f48fb-efcf-4de6-bfef-2cb9b1309617';

-- Ver total de mensagens importadas
SELECT COUNT(*) as total_messages
FROM mod_comercial_atendimento_chat_conversations_messages
WHERE instance_id = '4d9f48fb-efcf-4de6-bfef-2cb9b1309617';
```

---

## ✅ Checklist de Implementação

- [x] Migration 015 aplicada (campos de progresso)
- [x] Mapeamento `import_messages → messages` corrigido
- [x] Campo "Dias para Importar" removido
- [x] Documentação completa criada
- [x] Estrutura de dados documentada
- [x] Workflow N8N documentado
- [ ] **TODO:** Atualizar README do módulo
- [ ] **TODO:** Configurar workflow no N8N
- [ ] **TODO:** Testar importação completa

---

## 🎯 Próximos Passos

1. ✅ **Correção aplicada** - Teste importação agora
2. 🔧 **Configure N8N** - Use os exemplos deste documento
3. 📊 **Monitore progresso** - Acompanhe via UI
4. ✅ **Valide dados** - Verifique mensagens no banco

---

**Status:** ✅ **PRONTO PARA TESTES**  
**Data:** 05/11/2025  
**Implementado por:** AI Assistant via MCP Supabase

