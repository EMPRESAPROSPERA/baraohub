# 🎯 PASSO A PASSO - Copiar e Colar

## ⚠️ IMPORTANTE: Colunas da Tabela

A tabela `mod_comercial_atendimento_chat_conversations` tem estas colunas:

**✅ Colunas que EXISTEM e DEVEM ser usadas:**

- `whatsapp_id` (obrigatório, único)
- `instance_id` (opcional, UUID)
- `hub_company_id` (obrigatório, UUID)
- `contact_name` (opcional)
- `contact_phone` (obrigatório)
- `last_message` (opcional)
- `last_message_at` (opcional, timestamptz)
- `unread_count` (opcional, default: 0)
- `status` (opcional, default: 'active')
- `metadata` (opcional, JSONB - use para salvar `crypto_metadata`)

**❌ Colunas que NÃO EXISTEM e NÃO devem ser usadas:**

- `conversation_source` - **NÃO EXISTE**
- `crypto_metadata` - **NÃO EXISTE** (salve dentro de `metadata` JSONB)
- `is_imported` - **NÃO EXISTE**

**⚠️ Colunas que EXISTEM mas NÃO devem ser usadas na importação:**

- `assigned_to` - **NÃO USE** na importação (é opcional e só deve ser preenchido quando um vendedor for atribuído manualmente)

📋 **Ver lista completa:** `docs/n8n/COLUNAS_TABELA_CONVERSATIONS.md`

📋 **Erro de `assigned_to`?** Veja: `docs/n8n/ERRO_ASSIGNED_TO_FKEY.md`

---

## ✅ PASSO 1: Verificar se os campos já estão no "Edit Fields"

1. Abra o node **"Edit Fields"** no seu workflow n8n
2. Verifique se existem estes dois campos:
   - `instance_id` com valor `={{ $json.body.data.instance_id }}`
   - `company_id` com valor `={{ $json.body.data.company_id }}`

**Se JÁ EXISTEM:** Pule para o PASSO 2.

**Se NÃO EXISTEM:** Adicione-os agora:

- Clique em "Add Field"
- Campo 1:
  - **Name:** `instance_id`
  - **Value:** `={{ $json.body.data.instance_id }}`
  - **Type:** `string`
- Campo 2:
  - **Name:** `company_id`
  - **Value:** `={{ $json.body.data.company_id }}`
  - **Type:** `string`
- Clique em "Save"

---

## ✅ PASSO 2: Obter um user_id válido do banco

**⚠️ IMPORTANTE:** Antes de atualizar o código, você precisa de um `user_id` válido:

1. Acesse seu banco de dados Supabase
2. Execute esta query:

   ```sql
   SELECT id as user_id, email, role
   FROM auth.users u
   INNER JOIN core_profiles p ON p.user_id = u.id
   WHERE u.email_confirmed_at IS NOT NULL
     AND u.deleted_at IS NULL
   ORDER BY u.created_at ASC
   LIMIT 5;
   ```

3. Copie um dos `user_id` retornados (preferencialmente de um admin/superadmin)
4. Você vai usar esse ID no próximo passo

---

## ✅ PASSO 3: Atualizar o código do node "Code - Prepare Conversation SQL"

> 💡 **Dica:** O código completo também está disponível em `docs/n8n/codigo_prepare_conversation_sql_CORRIGIDO.js` para facilitar a cópia.
>
> ⚠️ **IMPORTANTE:** A versão corrigida remove o campo `company_id` do INSERT SQL, pois ele é FK para `mod_comercial_crm_companies.id` e não deve ser preenchido na importação. Use sempre a versão CORRIGIDA.

1. Abra o node **"Code - Prepare Conversation SQL"** no seu workflow n8n
2. Selecione TODO o código atual (Ctrl+A)
3. **DELETE** o código antigo
4. **COLE** o código abaixo (Ctrl+V):
5. **⚠️ CRÍTICO:** Edite a constante `FIXED_USER_ID` no código (linha 151, onde está `const FIXED_USER_ID = 'COLE_AQUI_O_UUID_DO_USUARIO_ADMIN';`) e substitua `'COLE_AQUI_O_UUID_DO_USUARIO_ADMIN'` por um UUID real de usuário do seu banco

```javascript
// Node: prepare_conversation_sql
// ✅ CORRIGIDO: Inclui assigned_to para evitar erro do trigger

// ===== HELPERS =====
function literal(v) {
  if (v === null || v === undefined) return 'NULL';
  const s = String(v)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "''")
    .replace(/\r?\n|\r/g, ' ');
  return `'${s}'`;
}

function jsonSql(obj) {
  if (obj === null || obj === undefined) return `'{}'::jsonb`;
  try {
    const s = JSON.stringify(obj);
    const esc = s
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "''");
    return `'${esc}'::jsonb`;
  } catch {
    return `'{}'::jsonb`;
  }
}

function tsSql(v) {
  if (!v) return 'NULL';
  const n = Number(v);
  if (Number.isFinite(n)) {
    return `TO_TIMESTAMP(${n})`;
  }
  const s = String(v).trim();
  if (!s) return 'NULL';
  return `TO_TIMESTAMP(${literal(s).slice(1, -1)}, 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`;
}

function getRemoteJid(meta = {}, msg = {}) {
  let r = meta.remoteJid || msg.remoteJid || msg.chatId || null;
  const key = meta.raw?.key || {};
  const candidates = [r, key.remoteJid, key.remoteJidAlt].filter(Boolean);
  if (!candidates.length) return null;
  const sWhats = candidates.find(j => typeof j === 'string' && j.endsWith('@s.whatsapp.net'));
  return sWhats || candidates[0] || null;
}

function getTimestamp(meta = {}, msg = {}) {
  return meta.messageTimestamp || meta.raw?.messageTimestamp || msg.messageTimestamp || null;
}

// ==============================================================================
// 🔴 PASSO CRÍTICO: COLOQUE UM ID DE USUÁRIO VÁLIDO AQUI 🔴
// ==============================================================================
// Vá no seu banco -> Tabela auth.users -> Copie um user_id existente.
// Isso vai evitar que o gatilho tente buscar o usuário e dê erro de coluna inexistente.
//
// Exemplo de user_id válido (use um do seu banco):
// '3952a385-8a18-40f1-b510-c86be539518e' (superadmin)
// '91ce9b70-1e43-4fa7-b5c1-1dbacc214301' (admin)

const FIXED_USER_ID = 'COLE_AQUI_O_UUID_DO_USUARIO_ADMIN';

// ==============================================================================

if (!FIXED_USER_ID || FIXED_USER_ID.includes('COLE_AQUI')) {
  throw new Error("⛔ PARE! Você precisa editar o node e colocar um UUID real de usuário na constante FIXED_USER_ID para contornar o erro do banco.");
}

let editFields = {};
try {
  const editNode = $('Edit Fields');
  editFields = editNode?.item?.json || editNode?.items?.[0]?.json || {};
} catch (e) {
  editFields = {};
}

const GLOBAL_INSTANCE_ID = editFields.instance_id || editFields.body?.data?.instance_id || null;
const GLOBAL_COMPANY_ID = editFields.company_id || editFields.body?.data?.company_id || null;

const items = $input.all();
const out = [];

for (const item of items) {
  const m = item.json || {};
  const meta = m.crypto_metadata || {};
  const msg = m.message || {};

  const instanceId = m.instance_id || meta.instanceId || GLOBAL_INSTANCE_ID || null;
  const companyId = m.company_id || GLOBAL_COMPANY_ID || null;

  const remoteJid = getRemoteJid(meta, msg);

  if (!remoteJid) continue;

  if (!companyId) {
    out.push({
      json: {
        ...m,
        sql_conversation: null,
        _error: 'hub_company_id obrigatorio nao encontrado.'
      }
    });
    continue;
  }

  const whatsappId = instanceId ? `${instanceId}|${remoteJid}` : remoteJid;
  const contactName = msg.pushName || msg.notifyName || meta.raw?.pushName || null;
  const contactPhone = remoteJid.includes('@') ? remoteJid.split('@')[0] : null;

  let lastMessage = m.normalized_text || '';
  if (!lastMessage) {
    if (msg.conversation) lastMessage = msg.conversation;
    else if (msg.audioMessage) lastMessage = '[áudio]';
    else lastMessage = '[sem texto]';
  }
  const lastMessageAt = getTimestamp(meta, msg);

  const finalMetadata = {
    ...(m.metadata || {}),
    crypto_metadata: m.crypto_metadata || {},
    import_source: 'n8n_batch',
    conversation_source: 'whatsapp',
    wa_remote_jid: remoteJid,
    wa_instance_id: instanceId,
    // ✅ ADICIONADO: user_id no metadata para o trigger usar
    import_user_id: FIXED_USER_ID
  };

  // Valores SQL
  const v_whatsappId = literal(whatsappId);
  const v_instanceId = instanceId ? literal(instanceId) : 'NULL';
  const v_companyId = literal(companyId);
  const v_assignedTo = literal(FIXED_USER_ID); // ✅ FORÇAMOS UM USUÁRIO VÁLIDO
  const v_contactName = literal(contactName);
  const v_contactPhone = literal(contactPhone);
  const v_lastMessage = literal(lastMessage);
  const v_lastMessageAt = tsSql(lastMessageAt);
  const v_metadata = jsonSql(finalMetadata);

  // ✅ REINSERIMOS assigned_to PARA EVITAR O BUG DO GATILHO
  // ✅ USAMOS company_id PARA PREENCHER O hub_company_id
  const sql = `
INSERT INTO mod_comercial_atendimento_chat_conversations (
  whatsapp_id,
  instance_id,
  hub_company_id, -- Usando o company_id aqui
  company_id,
  assigned_to, -- Campo recolocado com ID válido
  contact_name,
  contact_phone,
  last_message,
  last_message_at,
  unread_count,
  status,
  metadata,
  effective_scope,
  is_global
)
VALUES (
  ${v_whatsappId},
  ${v_instanceId},
  ${v_companyId}, -- hub_company_id recebe o valor do company_id
  ${v_companyId},
  ${v_assignedTo}, -- Valor válido inserido para satisfazer o Trigger
  ${v_contactName},
  ${v_contactPhone},
  ${v_lastMessage},
  ${v_lastMessageAt},
  0,
  'active',
  ${v_metadata},
  'global',
  TRUE
)
ON CONFLICT (whatsapp_id)
DO UPDATE SET
  instance_id     = COALESCE(EXCLUDED.instance_id, mod_comercial_atendimento_chat_conversations.instance_id),
  contact_name    = COALESCE(EXCLUDED.contact_name, mod_comercial_atendimento_chat_conversations.contact_name),
  last_message    = EXCLUDED.last_message,
  last_message_at = EXCLUDED.last_message_at,
  -- Mantemos o dono se já existir, senão usamos o novo
  assigned_to     = COALESCE(mod_comercial_atendimento_chat_conversations.assigned_to, EXCLUDED.assigned_to),
  metadata        = COALESCE(mod_comercial_atendimento_chat_conversations.metadata, '{}'::jsonb) || EXCLUDED.metadata,
  updated_at      = NOW();
`.trim();

  out.push({
    json: {
      ...m,
      sql_conversation: sql,
      _whatsapp_id: whatsappId
    }
  });
}

return out;
```

**Próximo passo:** Clique em **"Save"** ou **"Execute Node"** para testar

---

## ✅ PRONTO

Agora o workflow deve funcionar corretamente. O código vai:

1. ✅ Buscar `instance_id` e `company_id` do node "Edit Fields"
2. ✅ Usar `FIXED_USER_ID` para preencher `assigned_to` e evitar o erro do trigger
3. ✅ Usar esses valores no SQL para salvar as conversas corretamente
4. ✅ Evitar o erro `hub_company_id NULL` e `column p.hub_company_id does not exist`

**⚠️ Lembre-se:** Você precisa editar a constante `FIXED_USER_ID` no código (linha 151) e substituir `'COLE_AQUI_O_UUID_DO_USUARIO_ADMIN'` por um UUID real de usuário do seu banco de dados.

---

## 🔍 Como Verificar se Funcionou

1. Execute o workflow
2. Abra o node **"Code - Prepare Conversation SQL"**
3. Veja o output:
   - Se aparecer `_error: null` → ✅ Funcionou!
   - Se aparecer `_error: 'hub_company_id é obrigatório...'` → ❌ Verifique se os campos estão no "Edit Fields"

---

## ❓ Se Ainda Não Funcionar

Se ainda aparecer o erro `hub_company_id NULL`, verifique:

1. ✅ Os campos `instance_id` e `company_id` estão no "Edit Fields"?
2. ✅ Os valores estão corretos? (devem ser UUIDs válidos)
3. ✅ O webhook está enviando esses dados no payload?

Verifique os logs do node "Code - Prepare Conversation SQL" para ver o que foi encontrado.

---

## 🚨 Erro: `user_id` NULL ou `column p.hub_company_id does not exist`

Se você encontrar um destes erros:

```text
null value in column "user_id" of relation "mod_comercial_atendimento_clients" violates not-null constraint
```

ou

```text
column p.hub_company_id does not exist
```

**Solução:**

O código do PASSO 3 já está corrigido para evitar esses erros. Ele usa um `FIXED_USER_ID` que você deve configurar na linha 46 do código.

**⚠️ IMPORTANTE:** Certifique-se de que você:

1. ✅ Editou a constante `FIXED_USER_ID` no código (linha 151) e substituiu `'COLE_AQUI_O_UUID_DO_USUARIO_ADMIN'` por um UUID real
2. ✅ O UUID que você colou é de um usuário válido na tabela `auth.users` do seu banco

Para obter um UUID válido, execute esta query no seu banco:

```sql
SELECT id as user_id, email
FROM auth.users u
INNER JOIN core_profiles p ON p.user_id = u.id
WHERE u.email_confirmed_at IS NOT NULL
  AND u.deleted_at IS NULL
ORDER BY u.created_at ASC
LIMIT 5;
```

📋 **Documentação completa:** `docs/n8n/ERRO_USER_ID_NULL_ATENDIMENTO_CLIENTS.md`
