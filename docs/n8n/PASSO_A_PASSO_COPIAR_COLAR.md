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

1. Abra o node **"Code - Prepare Conversation SQL"** no seu workflow n8n
2. Selecione TODO o código atual (Ctrl+A)
3. **DELETE** o código antigo
4. **COLE** o código abaixo (Ctrl+V):
5. **✅ PRONTO!** O código agora busca `hub_company_id` e `assigned_to` automaticamente do webhook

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
// ✅ Buscar user_id e hub_company_id do webhook (data)
// ==============================================================================
// Agora esses valores vêm do webhook, não precisa mais hardcoded!

let editFields = {};
try {
  const editNode = $('Edit Fields');
  editFields = editNode?.item?.json || editNode?.items?.[0]?.json || {};
} catch (e) {
  editFields = {};
}

const GLOBAL_INSTANCE_ID = editFields.instance_id || editFields.body?.data?.instance_id || null;
const GLOBAL_COMPANY_ID = editFields.company_id || editFields.body?.data?.company_id || editFields.body?.data?.hub_company_id || null;
// ✅ Buscar assigned_to (user_id) do webhook
const GLOBAL_ASSIGNED_TO = editFields.assigned_to || editFields.body?.data?.assigned_to || editFields.body?.assigned_to || null;

const items = $input.all();
const out = [];

for (const item of items) {
  const m = item.json || {};
  const meta = m.crypto_metadata || {};
  const msg = m.message || {};

  const instanceId = m.instance_id || meta.instanceId || GLOBAL_INSTANCE_ID || null;
  const companyId = m.company_id || GLOBAL_COMPANY_ID || null;
  const assignedTo = m.assigned_to || GLOBAL_ASSIGNED_TO || null;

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

  // ✅ Validação: assigned_to também é necessário para o trigger funcionar
  if (!assignedTo) {
    out.push({
      json: {
        ...m,
        sql_conversation: null,
        _error: 'assigned_to (user_id) obrigatorio nao encontrado. Certifique-se de que o webhook envia assigned_to no data.'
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
    import_user_id: assignedTo
  };

  // Valores SQL
  const v_whatsappId = literal(whatsappId);
  const v_instanceId = instanceId ? literal(instanceId) : 'NULL';
  const v_companyId = literal(companyId);
  const v_assignedTo = literal(assignedTo); // ✅ Buscado do webhook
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
try {
  // ===== Helpers com validação =====
  function sqlStr(value) {
    try {
      if (value === null || value === undefined) return 'NULL';
      const str = String(value);
      const escaped = str
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "''")
        .replace(/\r\n/g, ' ')
        .replace(/\n/g, ' ')
        .replace(/\r/g, ' ');
      return `'${escaped}'`;
    } catch (e) {
      return 'NULL';
    }
  }

  function sqlBool(value) {
    try {
      if (value === null || value === undefined) return 'NULL';
      return value ? 'TRUE' : 'FALSE';
    } catch (e) {
      return 'NULL';
    }
  }

  function sqlNum(value) {
    try {
      if (value === null || value === undefined) return 'NULL';
      const num = Number(value);
      if (!Number.isFinite(num)) return 'NULL';
      return String(num);
    } catch (e) {
      return 'NULL';
    }
  }

  function ensureIsoTimestamp(value) {
    try {
      if (!value && value !== 0) return null;
      
      if (typeof value === 'string') {
        if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
          return value;
        }
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          return date.toISOString();
        }
        return null;
      }

      if (typeof value === 'number') {
        const num = Number(value);
        if (!Number.isFinite(num)) return null;
        const millis = String(Math.abs(num)).length <= 10 ? num * 1000 : num;
        const date = new Date(millis);
        if (isNaN(date.getTime())) return null;
        return date.toISOString();
      }

      if (value instanceof Date) {
        if (isNaN(value.getTime())) return null;
        return value.toISOString();
      }

      return null;
    } catch (e) {
      return null;
    }
  }

  function sqlTimestampValue(value) {
    try {
      if (typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value))) {
        const num = Number(value);
        if (Number.isFinite(num) && num > 0) {
          const seconds = String(Math.abs(num)).length > 10 ? num / 1000.0 : num;
          return `TO_TIMESTAMP(${sqlNum(seconds)})`;
        }
      }

      const iso = ensureIsoTimestamp(value);
      if (!iso) return 'NULL';

      const pgFormat = iso.replace('T', ' ').replace('Z', '+00');
      return `${sqlStr(pgFormat)}::timestamptz`;
    } catch (e) {
      return 'NULL';
    }
  }

  function sqlJson(value, cast = 'jsonb') {
    try {
      if (value === null || value === undefined) return 'NULL';
      
      let jsonStr;
      
      // Se já é string JSON válida, usa diretamente
      if (typeof value === 'string') {
        try {
          JSON.parse(value); // Valida se é JSON válido
          jsonStr = value;
        } catch {
          // Não é JSON válido, trata como string normal
          return sqlStr(value);
        }
      } else {
        // Converte objeto para JSON
        jsonStr = JSON.stringify(value);
      }
      
      // ✅ CORREÇÃO CRÍTICA: Escapa apenas aspas simples para SQL string literal
      // IMPORTANTE: NÃO escapa backslashes - eles são parte válida do JSON
      // O PostgreSQL aceita backslashes dentro de strings JSON válidas
      let escaped = jsonStr
        .replace(/'/g, "''");  // Escapa apenas aspas simples (backslashes são válidos no JSON)
      
      // ✅ NOVO: Escapa padrões específicos que o n8n pode interpretar como expressões
      // Escapa apenas padrões conhecidos do n8n: $json, $input, $('Node'), $node, etc.
      // Preserva $1, $2, etc. (prepared statements) e outros $ válidos
      const n8nExpressionPatterns = [
        /\$json\./g,      // $json.field
        /\$input\./g,     // $input.field
        /\$node\./g,      // $node.field
        /\$\('([^']+)'\)/g,  // $('Node Name')
        /\$\{/g,          // ${expression}
      ];
      
      // Escapa cada padrão encontrado
      n8nExpressionPatterns.forEach(pattern => {
        escaped = escaped.replace(pattern, (match) => {
          // Escapa o $ duplicando-o para que o n8n não o interprete
          return match.replace(/\$/g, '\\$');
        });
      });
      
      // ✅ CORREÇÃO: NÃO escapa {{ e }} - eles estão dentro de uma string SQL ('...'::jsonb)
      // e não precisam ser escapados. O node Sanitize SQL também não escapa mais esses padrões.
      
      return `'${escaped}'::${cast}`;
    } catch (e) {
      return 'NULL';
    }
  }

  function literal(value) {
    try {
      if (value === null || value === undefined) return 'NULL';
      if (typeof value === 'boolean') return sqlBool(value);
      if (typeof value === 'number') return sqlNum(value);
      if (typeof value === 'string') return sqlStr(value);
      // Para objetos, usa sqlJson
      return sqlJson(value);
    } catch (e) {
      return 'NULL';
    }
  }

  // ===== Validação de entrada =====
  if (!items || items.length === 0) {
    return [{
      json: {
        _error: 'Nenhum item recebido',
        _debug: 'O node não recebeu nenhum item para processar'
      }
    }];
  }

  // ✅ CORREÇÃO: Buscar instance_id e company_id de múltiplas fontes
  let instanceId = null;
  let companyId = null;
  
  // Tentativa 1: Buscar do node "Edit Fields" (mais comum e confiável)
  try {
    const editFieldsNode = $('Edit Fields');
    if (editFieldsNode) {
      // Tentar múltiplas formas de acessar os dados
      const editFieldsData = editFieldsNode.item?.json 
        || editFieldsNode.items?.[0]?.json 
        || editFieldsNode.json 
        || null;
      
      if (editFieldsData) {
        instanceId = instanceId || editFieldsData.instance_id || null;
        companyId = companyId || editFieldsData.company_id || null;
      }
    }
  } catch (e) {
    // Silencioso - não encontrou, vai tentar outras fontes
  }

  // Tentativa 2: Buscar do $input (dados originais do webhook)
  if ((!instanceId || !companyId)) {
    try {
      const inputFirst = $input.first();
      if (inputFirst?.json) {
        instanceId = instanceId || inputFirst.json.instance_id || inputFirst.json.body?.instance_id || inputFirst.json.body?.data?.instance_id || null;
        companyId = companyId || inputFirst.json.company_id || inputFirst.json.body?.company_id || inputFirst.json.body?.data?.company_id || null;
      }
    } catch (e) {
      // Silencioso
    }
  }

  // Tentativa 3: Buscar dos items atuais (podem ter sido preservados por nodes anteriores)
  if ((!instanceId || !companyId) && items && items.length > 0) {
    // Tenta buscar do primeiro item
    const firstItem = items[0]?.json;
    if (firstItem) {
      instanceId = instanceId || firstItem.instance_id || null;
      companyId = companyId || firstItem.company_id || null;
    }
    
    // Se ainda não encontrou, tenta buscar de todos os items (pode estar em algum)
    if ((!instanceId || !companyId)) {
      for (const item of items) {
        const itemData = item?.json;
        if (itemData) {
          instanceId = instanceId || itemData.instance_id || null;
          companyId = companyId || itemData.company_id || null;
          if (instanceId && companyId) break; // Se encontrou ambos, para de buscar
        }
      }
    }
  }

  // Tentativa 4: Buscar de nodes anteriores na cadeia (Code4, HTTP - Fetch All Pages, etc.)
  if ((!instanceId || !companyId)) {
    try {
      // Tenta buscar do node Code4 (anterior imediato)
      const code4Node = $('Code4');
      if (code4Node) {
        const code4Data = code4Node.item?.json || code4Node.items?.[0]?.json || null;
        if (code4Data) {
          instanceId = instanceId || code4Data.instance_id || null;
          companyId = companyId || code4Data.company_id || null;
        }
      }
    } catch (e) {
      // Silencioso
    }
  }

  // Debug: Log apenas se não encontrou (para não poluir logs quando está funcionando)
  if (!instanceId || !companyId) {
    console.log('⚠️ Code - Prepare Conversation SQL: instance_id ou company_id não encontrados', {
      instanceId: instanceId || 'não encontrado',
      companyId: companyId || 'não encontrado',
      totalItems: items?.length || 0,
      firstItemKeys: items?.[0]?.json ? Object.keys(items[0].json) : []
    });
  }

  const out = [];
  let errorCount = 0;

  for (const item of items) {
    try {
      const m = item.json ?? {};

      // Validação crítica: campos obrigatórios
      const instanceIdentifier = m?.crypto_metadata?.instanceId ?? null;
      const remoteJid = m?.crypto_metadata?.remoteJid ?? null;
      
      if (!instanceIdentifier || !remoteJid) {
        errorCount++;
        continue;
      }

      const whatsappId = (instanceIdentifier && remoteJid)
        ? `${instanceIdentifier}|${remoteJid}`
        : remoteJid ?? m?.wa_message_id;

      if (!whatsappId) {
        errorCount++;
        continue;
      }

      const rawPhone = remoteJid ? remoteJid.replace(/\D+/g, '') : null;
      const contactPhone =
        rawPhone && rawPhone.length > 0
          ? rawPhone
          : (remoteJid || whatsappId || 'unknown');

      const contactName = m.sender_type === 'client'
        ? (m.sender_name || null)
        : null;

      const lastMessage = m.msg_content ?? m.message_text ?? null;
      const lastMessageAt = m.wa_timestamp ?? m.ts_message ?? m.last_message_at ?? null;
      const unreadIncrement = m.sender_type === 'client' ? 1 : 0;

      const metadataObj = {
        wa_remote_jid: remoteJid,
        wa_instance_identifier: instanceIdentifier,
        last_import_source: 'n8n_batch',
      };
      
      let metadataJson;
      try {
        metadataJson = JSON.stringify(metadataObj);
      } catch (e) {
        metadataJson = '{}';
      }

      // ✅ CORREÇÃO: Determinar instance_id e company_id para usar no SQL
      // Prioridade: 1) companyId do Edit Fields (mais confiável), 2) instanceId do Edit Fields + lookup, 3) lookup via instanceIdentifier
      let instanceIdSql = 'NULL';
      let companyIdSql = 'NULL';
      
      // Prioridade 1: Se temos companyId do Edit Fields, usar diretamente (mais confiável)
      if (companyId) {
        companyIdSql = literal(companyId);
      }
      
      // Determinar instanceId
      if (instanceId) {
        // Se temos instanceId do Edit Fields, usar ele
        instanceIdSql = literal(instanceId);
        
        // Se não temos companyId ainda, buscar da instância usando instanceId
        if (companyIdSql === 'NULL') {
          companyIdSql = `(SELECT hub_company_id FROM mod_comercial_atendimento_whatsapp_instances WHERE id = ${literal(instanceId)} LIMIT 1)`;
        }
      } else if (instanceIdentifier) {
        // Tentar lookup usando instanceIdentifier como id, instance_key ou instance_name
        instanceIdSql = `(SELECT id FROM mod_comercial_atendimento_whatsapp_instances WHERE id = ${literal(instanceIdentifier)} OR instance_key = ${literal(instanceIdentifier)} OR instance_name = ${literal(instanceIdentifier)} LIMIT 1)`;
        
        // Se não temos companyId ainda, buscar usando o mesmo lookup
        if (companyIdSql === 'NULL') {
          companyIdSql = `(SELECT hub_company_id FROM mod_comercial_atendimento_whatsapp_instances WHERE id = ${literal(instanceIdentifier)} OR instance_key = ${literal(instanceIdentifier)} OR instance_name = ${literal(instanceIdentifier)} LIMIT 1)`;
        }
      }

      // Validação final: hub_company_id é obrigatório
      // Se o lookup pode retornar NULL, usar COALESCE para tentar pegar da conversa existente (no ON CONFLICT)
      if (companyIdSql === 'NULL') {
        errorCount++;
        out.push({
          json: {
            ...m,
            sql_conversation: null,
            _whatsapp_id: whatsappId,
            _error: 'hub_company_id é obrigatório mas não foi encontrado. Adicione o campo "company_id" no node "Edit Fields" com valor ={{ $json.body.data.company_id }}',
            _debug: {
              instanceId: instanceId || 'não encontrado',
              companyId: companyId || 'não encontrado',
              instanceIdentifier: instanceIdentifier || 'não encontrado',
              message: 'O campo company_id deve ser adicionado no node "Edit Fields" para que o hub_company_id seja salvo corretamente'
            }
          }
        });
        continue;
      }
      
      // ⚠️ IMPORTANTE: Se companyIdSql é uma subquery que pode retornar NULL, o INSERT vai falhar
      // A solução é garantir que o lookup funcione ou que companyId seja sempre fornecido do "Edit Fields"
      // Por isso, é CRÍTICO adicionar os campos instance_id e company_id no node "Edit Fields"
      
      // Validação adicional: Se companyIdSql é uma subquery, adicionar aviso no debug
      if (companyIdSql.startsWith('(SELECT')) {
        // Subquery pode retornar NULL se o lookup falhar
        // Isso vai causar erro no INSERT porque hub_company_id é NOT NULL
        // A solução é garantir que o campo "company_id" seja adicionado no "Edit Fields"
      }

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
      `.trim();

      out.push({ 
        json: { 
          ...m,  // ✅ PASSA TODOS OS DADOS ORIGINAIS DA MENSAGEM
          sql_conversation: sql,
          _whatsapp_id: whatsappId,
          _instance_id: instanceId || instanceIdentifier,
          _error: null
        } 
      });
    } catch (itemError) {
      errorCount++;
      out.push({
        json: {
          ...(item.json || {}),
          sql_conversation: null,
          _error: itemError.message
        }
      });
    }
  }

  // Se não processou nenhum item, retorna erro útil
  if (out.length === 0) {
    return [{
      json: {
        _error: 'Nenhum item foi processado',
        _debug: {
          totalItems: items.length,
          instanceId: instanceId || 'não encontrado',
          companyId: companyId || 'não encontrado',
          errorCount: errorCount
        }
      }
    }];
  }
  
  return out;

} catch (globalError) {
  // Se items estiver vazio ou undefined, retorna erro útil
  if (!items || items.length === 0) {
    return [{
      json: {
        _error: 'Erro global no processamento',
        _error_message: globalError.message
      }
    }];
  }
  
  // Retorna erro para cada item
  return items.map(item => ({
    json: {
      ...(item.json || {}),
      sql_conversation: null,
      _error: globalError.message
    }
  }));
}
```

5. Clique em **"Save"** ou **"Execute Node"** para testar

---

## ✅ PRONTO

Agora o workflow deve funcionar corretamente. O código vai:

1. ✅ Buscar `instance_id` e `company_id` do node "Edit Fields"
2. ✅ Se não encontrar, tentar buscar de outras fontes
3. ✅ Usar esses valores no SQL para salvar as conversas corretamente
4. ✅ Evitar o erro `hub_company_id NULL`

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

## 🚨 Erro: `user_id` NULL em `mod_comercial_atendimento_clients`

Se você encontrar o erro:

```
null value in column "user_id" of relation "mod_comercial_atendimento_clients" violates not-null constraint
```

**Solução:**

1. Adicione o campo `user_id` no node **"Edit Fields"**:
   - **Name:** `user_id`
   - **Value:** `={{ $json.body.data.user_id }}`
   - **Type:** `string`

2. Se você tem um node que cria clientes (ex: "Code - Prepare Client SQL"), certifique-se de que ele inclui `user_id` no SQL.

📋 **Documentação completa:** `docs/n8n/ERRO_USER_ID_NULL_ATENDIMENTO_CLIENTS.md`
