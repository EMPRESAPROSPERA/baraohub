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
