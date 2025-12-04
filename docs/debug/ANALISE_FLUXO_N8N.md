# Análise do Fluxo N8N - Criação de Campos na Base de Dados

## 📋 Resumo Executivo

Análise comparativa entre o fluxo N8N fornecido e a estrutura real das tabelas no Supabase para identificar campos faltantes, erros ou inconsistências.

---

## 🗂️ Tabela 1: `mod_comercial_atendimento_chat_conversations`

### ✅ Campos que o fluxo INSERE corretamente:

| Campo | Tipo BD | Status | Observação |
|-------|---------|--------|------------|
| `whatsapp_id` | text (NOT NULL) | ✅ OK | Campo único, usado no ON CONFLICT |
| `instance_id` | uuid (NULL) | ⚠️ ATENÇÃO | Inserido como NULL, mas existe FK |
| `contact_name` | text (NULL) | ✅ OK | |
| `contact_phone` | text (NOT NULL) | ✅ OK | |
| `status` | text (NULL) | ✅ OK | Default: 'active' |
| `last_message` | text (NULL) | ✅ OK | |
| `last_message_at` | timestamptz (NULL) | ✅ OK | |
| `unread_count` | integer (NULL) | ✅ OK | Default: 0 |
| `metadata` | jsonb (NULL) | ✅ OK | Default: '{}' |
| `created_at` | timestamptz (NULL) | ✅ OK | Default: now() |
| `updated_at` | timestamptz (NULL) | ✅ OK | Default: now() |

### ❌ Campos que EXISTEM na tabela mas NÃO são inseridos pelo fluxo:

| Campo | Tipo BD | Default | Impacto | Recomendação |
|-------|---------|---------|---------|--------------|
| `contact_avatar_url` | text (NULL) | NULL | 🟡 Baixo | Opcional - pode ser adicionado depois |
| `assigned_to` | uuid (NULL) | NULL | 🟡 Baixo | Opcional - relacionamento com usuário |
| `company_id` | uuid (NULL) | NULL | 🟡 Baixo | Opcional - relacionamento com empresa |
| `negocio_id` | uuid (NULL) | NULL | 🟡 Baixo | Opcional - relacionamento com negócio |
| `tags` | text[] (NULL) | '{}' | 🟡 Baixo | Opcional - array de tags |
| `scope_set_id` | uuid (NULL) | NULL | 🟡 Baixo | Opcional - relacionamento com scope |
| `is_global` | boolean (NULL) | true | 🟡 Baixo | Tem default, não precisa inserir |
| `effective_scope` | hub_tenant_scope (NULL) | 'global' | 🟡 Baixo | Tem default, não precisa inserir |

### 🔍 Observações Importantes:

1. **`instance_id` está sendo inserido como NULL**: 
   - Existe uma Foreign Key para `mod_comercial_atendimento_whatsapp_instances`
   - O fluxo tem acesso a `instanceIdentifier` via `crypto_metadata.instanceId`
   - **RECOMENDAÇÃO**: Se você tiver o ID da instância, deveria preenchê-lo

2. **Constraint UNIQUE em `whatsapp_id`**: ✅ O fluxo usa `ON CONFLICT (whatsapp_id)` corretamente

---

## 🗂️ Tabela 2: `mod_comercial_atendimento_chat_conversations_messages`

### ✅ Campos que o fluxo INSERE corretamente:

| Campo | Tipo BD | Status | Observação |
|-------|---------|--------|------------|
| `conversation_id` | uuid (NULL) | ✅ OK | Obtido via SELECT (correto) |
| `whatsapp_message_id` | text (NOT NULL) | ✅ OK | Campo único, usado no ON CONFLICT |
| `wa_timestamp` | numeric (NULL) | ✅ OK | |
| `ts_message` | timestamptz (NULL) | ✅ OK | |
| `ts_read` | timestamptz (NULL) | ✅ OK | |
| `sender_type` | text (NULL) | ✅ OK | |
| `sender_name` | text (NULL) | ✅ OK | |
| `sender_is_agent` | boolean (NULL) | ✅ OK | Default: false |
| `message_type` | text (NULL) | ✅ OK | Default: 'text' |
| `content` | text (NULL) | ✅ OK | |
| `media_url` | text (NULL) | ✅ OK | |
| `media_type` | text (NULL) | ✅ OK | |
| `media_size` | bigint (NULL) | ✅ OK | |
| `media_filename` | text (NULL) | ✅ OK | |
| `media_key` | text (NULL) | ✅ OK | |
| `media_thumbnail` | text (NULL) | ✅ OK | |
| `media_mimetype` | text (NULL) | ✅ OK | |
| `media_width` | integer (NULL) | ✅ OK | |
| `media_height` | integer (NULL) | ✅ OK | |
| `media_duration` | integer (NULL) | ✅ OK | |
| `media_has` | boolean (NULL) | ✅ OK | Default: false |
| `media_decrypted_url` | text (NULL) | ✅ OK | |
| `media_is_decrypted` | boolean (NULL) | ✅ OK | Default: false |
| `crypto_metadata` | jsonb (NULL) | ✅ OK | |
| `delivery_channel` | text (NULL) | ✅ OK | Default: 'whatsapp' |
| `delivery_status` | text (NULL) | ✅ OK | |
| `delivery_is_read` | boolean (NULL) | ✅ OK | Default: false |
| `delivery_is_delivered` | boolean (NULL) | ✅ OK | Default: false |
| `interaction_reply_to` | text (NULL) | ✅ OK | |
| `interaction_reply_context` | jsonb (NULL) | ✅ OK | |
| `interaction_is_forwarded` | boolean (NULL) | ✅ OK | Default: false |
| `interaction_forward_count` | integer (NULL) | ✅ OK | Default: 0 |
| `interaction_reactions` | jsonb (NULL) | ✅ OK | Default: '[]' |
| `interaction_mentions` | jsonb (NULL) | ✅ OK | Default: '[]' |
| `interaction_location` | jsonb (NULL) | ✅ OK | |
| `interaction_contact_info` | jsonb (NULL) | ✅ OK | |
| `import_page_number` | integer (NULL) | ✅ OK | |
| `import_page_total` | integer (NULL) | ✅ OK | |
| `import_source` | text (NULL) | ✅ OK | Default: 'n8n_batch' |
| `status` | text (NULL) | ✅ OK | Default: 'sent' |
| `is_from_me` | boolean (NULL) | ✅ OK | Default: false |
| `metadata` | jsonb (NULL) | ✅ OK | Default: '{}' |

### ❌ Campos que EXISTEM na tabela mas NÃO são inseridos pelo fluxo:

| Campo | Tipo BD | Default | Impacto | Observação |
|-------|---------|---------|---------|------------|
| `msg_attachments` | jsonb (NULL) | NULL | 🟡 Médio | **O fluxo gera este campo no Code4 mas não insere!** |
| `instance_id` | uuid (NULL) | NULL | 🟡 Baixo | Opcional - relacionamento com instância |
| `import_batch_id` | text (NULL) | NULL | 🟡 Baixo | Opcional - para rastreamento de batch |
| `scope_set_id` | uuid (NULL) | NULL | 🟡 Baixo | Opcional - relacionamento com scope |
| `is_global` | boolean (NULL) | true | 🟡 Baixo | Tem default, não precisa inserir |
| `effective_scope` | hub_tenant_scope (NULL) | 'global' | 🟡 Baixo | Tem default, não precisa inserir |

### 🔍 Observações Importantes:

1. **`msg_attachments` NÃO está sendo inserido**:
   - O campo `msg_attachments` é gerado no node "Code4" (função `extractMedia`)
   - Mas não está sendo incluído no INSERT do node "Code - Prepare Message SQL"
   - **RECOMENDAÇÃO**: Adicionar `msg_attachments` ao INSERT

2. **Constraint UNIQUE em `whatsapp_message_id`**: ✅ O fluxo usa `ON CONFLICT (whatsapp_message_id) DO NOTHING` corretamente

3. **Foreign Key `conversation_id`**: ✅ O fluxo obtém corretamente via SELECT

---

## 🚨 PROBLEMAS IDENTIFICADOS

### 🔴 CRÍTICO - Campo `msg_attachments` não está sendo inserido

**Localização**: Node "Code - Prepare Message SQL"

**Problema**: O campo `msg_attachments` é gerado no Code4 mas não está na lista de campos do INSERT.

**Solução**: Adicionar `msg_attachments` ao INSERT:

```sql
msg_attachments,
...
${sqlJson(m.msg_attachments)},
```

### 🟡 ATENÇÃO - Campo `instance_id` sempre NULL

**Localização**: Node "Code - Prepare Conversation SQL"

**Problema**: O `instance_id` está sendo inserido como NULL, mas existe uma Foreign Key.

**Impacto**: Se você precisar relacionar conversas com instâncias WhatsApp, este campo precisa ser preenchido.

**Solução**: Se você tiver o ID da instância (não apenas o identifier), deveria incluí-lo no INSERT.

---

## ✅ PONTOS POSITIVOS

1. ✅ Todos os campos obrigatórios (NOT NULL) estão sendo inseridos
2. ✅ Uso correto de `ON CONFLICT` nas constraints UNIQUE
3. ✅ Tratamento adequado de tipos de dados (timestamps, JSON, etc.)
4. ✅ Uso de `COALESCE` no UPDATE da conversa para preservar dados existentes
5. ✅ Uso de `SELECT` para obter `conversation_id` automaticamente
6. ✅ Tratamento de valores NULL adequado

---

## 📝 RECOMENDAÇÕES

### Prioridade ALTA:
1. **Adicionar `msg_attachments` ao INSERT de mensagens** - Este campo está sendo gerado mas não salvo

### Prioridade MÉDIA:
2. **Considerar preencher `instance_id`** - Se você tiver o ID da instância disponível
3. **Adicionar `import_batch_id`** - Para rastreamento de batches de importação (opcional)

### Prioridade BAIXA:
4. Os outros campos opcionais podem ser preenchidos posteriormente se necessário

---

## 🔧 CORREÇÃO SUGERIDA

No node **"Code - Prepare Message SQL"**, adicionar `msg_attachments`:

```javascript
// Na lista de campos do INSERT, adicionar:
msg_attachments,

// E nos valores, adicionar:
${sqlJson(m.msg_attachments)},
```

**Localização exata**: Entre `media_is_decrypted` e `crypto_metadata` no INSERT.

