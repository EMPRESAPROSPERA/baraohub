# 📋 Colunas da Tabela `mod_comercial_atendimento_chat_conversations`

## ✅ Colunas Existentes na Tabela

Baseado na estrutura real da tabela, aqui estão **TODAS** as colunas disponíveis:

| Coluna | Tipo | Nullable | Default | Descrição |
|--------|------|----------|---------|-----------|
| `id` | `uuid` | NO | `gen_random_uuid()` | ID único da conversa |
| `whatsapp_id` | `text` | NO | - | Identificador único do WhatsApp (chave única) |
| `instance_id` | `uuid` | YES | - | FK para `mod_comercial_atendimento_whatsapp_instances.id` |
| `contact_name` | `text` | YES | - | Nome do contato |
| `contact_phone` | `text` | NO | - | Telefone do contato |
| `contact_avatar_url` | `text` | YES | - | URL do avatar do contato |
| `last_message` | `text` | YES | - | Última mensagem da conversa |
| `last_message_at` | `timestamptz` | YES | - | Data/hora da última mensagem |
| `unread_count` | `integer` | YES | `0` | Contador de mensagens não lidas |
| `status` | `text` | YES | `'active'` | Status: `'active'`, `'resolved'`, `'archived'` |
| `assigned_to` | `uuid` | YES | - | FK para `core_profiles.user_id` (vendedor atribuído) |
| `company_id` | `uuid` | YES | - | FK para `mod_comercial_crm_companies.id` |
| `negocio_id` | `uuid` | YES | - | FK para `mod_comercial_crm_negocios.id` |
| `tags` | `text[]` | YES | `'{}'` | Array de tags |
| `metadata` | `jsonb` | YES | `'{}'` | Metadados em JSON |
| `created_at` | `timestamptz` | YES | `now()` | Data de criação |
| `updated_at` | `timestamptz` | YES | `now()` | Data de atualização |
| `scope_set_id` | `uuid` | YES | - | FK para `core_hub_scope_sets.id` |
| `is_global` | `boolean` | YES | `true` | Se é global ou por empresa |
| `effective_scope` | `hub_tenant_scope` | YES | `'global'` | Escopo efetivo: `'global'`, `'per_company'`, `'per_unit'`, `'hybrid'` |
| `hub_company_id` | `uuid` | NO | - | **OBRIGATÓRIO** - FK para `core_hub_companies.id` |

---

## ❌ Colunas que NÃO EXISTEM (remover do SQL)

As seguintes colunas **NÃO EXISTEM** na tabela e devem ser **REMOVIDAS** do SQL:

- ❌ `conversation_source` - **NÃO EXISTE**
- ❌ `crypto_metadata` - **NÃO EXISTE** (use `metadata` JSONB)
- ❌ `is_imported` - **NÃO EXISTE**

---

## ✅ SQL Correto para INSERT/UPDATE

### Estrutura Correta do INSERT

```sql
INSERT INTO mod_comercial_atendimento_chat_conversations (
  whatsapp_id,
  instance_id,
  hub_company_id,
  contact_name,
  contact_phone,
  contact_avatar_url,
  last_message,
  last_message_at,
  unread_count,
  status,
  assigned_to,
  company_id,
  negocio_id,
  tags,
  metadata,
  created_at,
  updated_at,
  scope_set_id,
  is_global,
  effective_scope
)
VALUES (
  'valor_whatsapp_id',
  'uuid_instance_id',
  'uuid_hub_company_id',  -- OBRIGATÓRIO
  'nome_contato',
  'telefone_contato',
  'url_avatar',
  'ultima_mensagem',
  TO_TIMESTAMP(1234567890),
  0,
  'active',
  'uuid_assigned_to',
  'uuid_company_id',
  'uuid_negocio_id',
  ARRAY['tag1', 'tag2'],
  '{"key": "value"}'::jsonb,
  NOW(),
  NOW(),
  'uuid_scope_set_id',
  true,
  'global'
)
ON CONFLICT (whatsapp_id)
DO UPDATE SET
  instance_id     = COALESCE(EXCLUDED.instance_id, mod_comercial_atendimento_chat_conversations.instance_id),
  hub_company_id  = COALESCE(EXCLUDED.hub_company_id, mod_comercial_atendimento_chat_conversations.hub_company_id),
  contact_name    = COALESCE(EXCLUDED.contact_name, mod_comercial_atendimento_chat_conversations.contact_name),
  contact_phone   = COALESCE(EXCLUDED.contact_phone, mod_comercial_atendimento_chat_conversations.contact_phone),
  last_message    = EXCLUDED.last_message,
  last_message_at = EXCLUDED.last_message_at,
  unread_count    = CASE
                      WHEN EXCLUDED.unread_count > 0
                        THEN COALESCE(mod_comercial_atendimento_chat_conversations.unread_count, 0) + EXCLUDED.unread_count
                      ELSE mod_comercial_atendimento_chat_conversations.unread_count
                    END,
  metadata        = COALESCE(mod_comercial_atendimento_chat_conversations.metadata, '{}'::jsonb)
                    || EXCLUDED.metadata,
  updated_at      = NOW();
```

---

## 🔍 Como Usar `metadata` JSONB

Se você precisa salvar dados de `crypto_metadata`, salve dentro de `metadata`:

```sql
metadata = '{
  "wa_remote_jid": "5515997233414@s.whatsapp.net",
  "wa_instance_identifier": "542fc955-c67c-48d7-8666-0dddde593029",
  "last_import_source": "n8n_batch",
  "crypto_metadata": {
    "instanceId": "542fc955-c67c-48d7-8666-0dddde593029",
    "remoteJid": "5515997233414@s.whatsapp.net",
    "source": "web"
  }
}'::jsonb
```

---

## ⚠️ Campos Obrigatórios

- ✅ `whatsapp_id` - **OBRIGATÓRIO** (NOT NULL, UNIQUE)
- ✅ `contact_phone` - **OBRIGATÓRIO** (NOT NULL)
- ✅ `hub_company_id` - **OBRIGATÓRIO** (NOT NULL)

---

## 📝 Campos Opcionais (podem ser NULL)

- `instance_id`
- `contact_name`
- `contact_avatar_url`
- `last_message`
- `last_message_at`
- `unread_count` (default: 0)
- `status` (default: 'active')
- `assigned_to`
- `company_id`
- `negocio_id`
- `tags` (default: '{}')
- `metadata` (default: '{}')
- `scope_set_id`
- `is_global` (default: true)
- `effective_scope` (default: 'global')

---

## 🎯 Resumo para o n8n

**USE estas colunas:**

- ✅ `whatsapp_id`, `instance_id`, `hub_company_id`, `contact_name`, `contact_phone`, `last_message`, `last_message_at`, `unread_count`, `status`, `metadata`

**NÃO USE estas colunas:**

- ❌ `conversation_source`
- ❌ `crypto_metadata` (salve dentro de `metadata` JSONB)
- ❌ `is_imported`


























