# ❌ Erro: Foreign Key Constraint `assigned_to_fkey`

## 🔴 Problema

```
insert or update on table "mod_comercial_atendimento_chat_conversations" 
violates foreign key constraint "mod_comercial_atendimento_chat_conversations_assigned_to_fkey"
Key (assigned_to)=(ca5a72d0-55af-4367-bb99-255b2c43c580) is not present in table "core_profiles"
```

## 🔍 Causa

O SQL está tentando inserir `assigned_to` com um UUID que **não existe** na tabela `core_profiles`.

**Possíveis causas:**

1. Outro node no workflow está adicionando `assigned_to` ao SQL
2. O valor de `hub_company_id` está sendo usado incorretamente como `assigned_to`
3. Há um campo `assigned_to` sendo passado do webhook ou de outro node

## ✅ Solução

### Opção 1: Remover `assigned_to` do SQL (Recomendado)

O código do node **"Code - Prepare Conversation SQL"** **NÃO** deve incluir `assigned_to` no INSERT, pois:

- Na importação de mensagens, não temos um vendedor atribuído
- `assigned_to` é opcional (pode ser NULL)
- O campo só deve ser preenchido quando um vendedor for explicitamente atribuído

**Verifique se o SQL gerado NÃO inclui `assigned_to`:**

```sql
-- ✅ CORRETO (sem assigned_to)
INSERT INTO mod_comercial_atendimento_chat_conversations (
  whatsapp_id,
  instance_id,
  hub_company_id,
  contact_name,
  contact_phone,
  status,
  last_message,
  last_message_at,
  unread_count,
  metadata,
  created_at,
  updated_at
)
VALUES (...)
```

```sql
-- ❌ ERRADO (com assigned_to)
INSERT INTO mod_comercial_atendimento_chat_conversations (
  whatsapp_id,
  instance_id,
  hub_company_id,
  assigned_to,  -- ❌ REMOVER ESTA LINHA
  contact_name,
  ...
)
VALUES (...)
```

### Opção 2: Garantir que `assigned_to` seja NULL

Se por algum motivo `assigned_to` precisar ser incluído, garanta que seja `NULL`:

```sql
INSERT INTO mod_comercial_atendimento_chat_conversations (
  ...
  assigned_to,  -- Só incluir se for NULL
  ...
)
VALUES (
  ...
  NULL,  -- ✅ Sempre NULL na importação
  ...
)
```

## 🔧 Como Verificar

1. **Verifique o output do node "Code - Prepare Conversation SQL"**
   - Abra o node no n8n
   - Execute o workflow
   - Veja o output do node
   - Procure por `assigned_to` no SQL gerado

2. **Verifique outros nodes que modificam o SQL**
   - Procure por nodes que possam estar adicionando `assigned_to`
   - Verifique o node "Edit Fields" se tem um campo `assigned_to`
   - Verifique se há algum node "Set" ou "Code" que modifique o SQL

3. **Verifique o webhook payload**
   - Veja se o webhook está enviando `assigned_to`
   - Se sim, ignore esse campo no código

## 📝 Código Correto

O código do node **"Code - Prepare Conversation SQL"** deve gerar SQL **SEM** `assigned_to`:

```javascript
const sql = `
INSERT INTO mod_comercial_atendimento_chat_conversations (
  whatsapp_id,
  instance_id,
  hub_company_id,
  contact_name,
  contact_phone,
  status,
  last_message,
  last_message_at,
  unread_count,
  metadata,
  created_at,
  updated_at
)
VALUES (
  ${literal(whatsappId)},
  ${instanceIdSql},
  ${companyIdSql},
  ${literal(contactName)},
  ${literal(contactPhone)},
  'active',
  ${literal(lastMessage)},
  ${sqlTimestampValue(lastMessageAt)},
  ${sqlNum(unreadIncrement)},
  ${sqlJson(metadataJson)},
  NOW(),
  NOW()
)
ON CONFLICT (whatsapp_id)
DO UPDATE SET
  instance_id     = COALESCE(NULLIF(EXCLUDED.instance_id, NULL), mod_comercial_atendimento_chat_conversations.instance_id),
  hub_company_id  = COALESCE(NULLIF(EXCLUDED.hub_company_id, NULL), mod_comercial_atendimento_chat_conversations.hub_company_id),
  contact_name    = COALESCE(EXCLUDED.contact_name, mod_comercial_atendimento_chat_conversations.contact_name),
  contact_phone   = COALESCE(EXCLUDED.contact_phone, mod_comercial_atendimento_chat_conversations.contact_phone),
  last_message    = EXCLUDED.last_message,
  last_message_at = EXCLUDED.last_message_at,
  unread_count    = CASE
                      WHEN ${sqlNum(unreadIncrement)} > 0
                        THEN COALESCE(mod_comercial_atendimento_chat_conversations.unread_count, 0) + ${sqlNum(unreadIncrement)}
                      ELSE mod_comercial_atendimento_chat_conversations.unread_count
                    END,
  metadata        = COALESCE(mod_comercial_atendimento_chat_conversations.metadata, '{}'::jsonb)
                    || ${sqlJson(metadataJson)},
  updated_at      = NOW()
RETURNING id, whatsapp_id;
`;
```

**⚠️ IMPORTANTE:** O SQL acima **NÃO** inclui `assigned_to` porque:

- É opcional (pode ser NULL)
- Não temos essa informação na importação de mensagens
- Só deve ser preenchido quando um vendedor for explicitamente atribuído

## 🎯 Resumo

1. ✅ **Remova `assigned_to` do SQL** se estiver presente
2. ✅ **Verifique outros nodes** que possam estar adicionando `assigned_to`
3. ✅ **Garanta que `assigned_to` seja NULL** se precisar ser incluído
4. ✅ **Use o código correto** que não inclui `assigned_to` no INSERT


























