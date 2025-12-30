# 📋 RESUMO: Colunas da Tabela e SQL Correto

## ✅ Colunas que EXISTEM na Tabela

```sql
-- Estrutura real da tabela mod_comercial_atendimento_chat_conversations
CREATE TABLE mod_comercial_atendimento_chat_conversations (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  whatsapp_id         TEXT NOT NULL UNIQUE,              -- ✅ OBRIGATÓRIO
  instance_id         UUID,                              -- ✅ Opcional
  hub_company_id      UUID NOT NULL,                     -- ✅ OBRIGATÓRIO
  contact_name        TEXT,                              -- ✅ Opcional
  contact_phone       TEXT NOT NULL,                     -- ✅ OBRIGATÓRIO
  contact_avatar_url   TEXT,                              -- ✅ Opcional
  last_message        TEXT,                              -- ✅ Opcional
  last_message_at     TIMESTAMPTZ,                       -- ✅ Opcional
  unread_count        INTEGER DEFAULT 0,                  -- ✅ Opcional (default: 0)
  status              TEXT DEFAULT 'active',             -- ✅ Opcional (default: 'active')
  assigned_to         UUID,                              -- ✅ Opcional
  company_id          UUID,                              -- ✅ Opcional
  negocio_id          UUID,                              -- ✅ Opcional
  tags                TEXT[] DEFAULT '{}',                -- ✅ Opcional
  metadata            JSONB DEFAULT '{}',                 -- ✅ Opcional (use para crypto_metadata)
  created_at          TIMESTAMPTZ DEFAULT now(),          -- ✅ Opcional
  updated_at          TIMESTAMPTZ DEFAULT now(),          -- ✅ Opcional
  scope_set_id        UUID,                              -- ✅ Opcional
  is_global           BOOLEAN DEFAULT true,               -- ✅ Opcional
  effective_scope     hub_tenant_scope DEFAULT 'global'    -- ✅ Opcional
);
```

---

## ❌ Colunas que NÃO EXISTEM (remover do SQL)

- ❌ `conversation_source` - **NÃO EXISTE**
- ❌ `crypto_metadata` - **NÃO EXISTE** (salve dentro de `metadata` JSONB)
- ❌ `is_imported` - **NÃO EXISTE**

---

## ✅ SQL Correto para INSERT/UPDATE

```sql
INSERT INTO mod_comercial_atendimento_chat_conversations (
  whatsapp_id,
  instance_id,
  hub_company_id,
  contact_name,
  contact_phone,
  last_message,
  last_message_at,
  unread_count,
  status,
  metadata,
  created_at,
  updated_at
)
VALUES (
  'f5e44ae9-1db3-47c3-8659-414043e98b55|5515988245554@s.whatsapp.net',
  'f5e44ae9-1db3-47c3-8659-414043e98b55',
  'ca5a72d0-55af-4367-bb99-255b2c43c580',
  'Barão das Madeiras',
  '5515988245554',
  'combinado',
  TO_TIMESTAMP(1765392807),
  0,
  'active',
  '{"wa_remote_jid":"5515988245554@s.whatsapp.net","wa_instance_identifier":"f5e44ae9-1db3-47c3-8659-414043e98b55","last_import_source":"n8n_batch","crypto_metadata":{"instanceId":"f5e44ae9-1db3-47c3-8659-414043e98b55","remoteJid":"5515988245554@s.whatsapp.net"}}'::jsonb,
  NOW(),
  NOW()
)
ON CONFLICT (whatsapp_id, hub_company_id)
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
  updated_at      = NOW()
RETURNING id, whatsapp_id;
```

---

## 🔍 Como Salvar `crypto_metadata`

Se você precisa salvar dados de `crypto_metadata`, salve dentro de `metadata` JSONB:

```javascript
const metadataObj = {
  wa_remote_jid: remoteJid,
  wa_instance_identifier: instanceIdentifier,
  last_import_source: 'n8n_batch',
  crypto_metadata: {
    instanceId: instanceIdentifier,
    remoteJid: remoteJid,
    source: 'web',
    // ... outros campos do crypto_metadata
  }
};
```

---

## ⚠️ Campos Obrigatórios

1. ✅ `whatsapp_id` - **OBRIGATÓRIO** (NOT NULL, UNIQUE)
2. ✅ `contact_phone` - **OBRIGATÓRIO** (NOT NULL)
3. ✅ `hub_company_id` - **OBRIGATÓRIO** (NOT NULL)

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

---

## 📚 Documentação Completa

- **Lista completa de colunas:** `docs/n8n/COLUNAS_TABELA_CONVERSATIONS.md`
- **Guia passo a passo:** `docs/n8n/PASSO_A_PASSO_COPIAR_COLAR.md`



























