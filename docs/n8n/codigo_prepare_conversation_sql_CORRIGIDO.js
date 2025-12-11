// Node: prepare_conversation_sql
// ✅ CORRIGIDO: 
// 1. Removido company_id do INSERT (é FK para mod_comercial_crm_companies, não deve ser preenchido na importação)
// 2. Usa assigned_to dinâmico do webhook (não FIXED_USER_ID)
// 3. Mantém validações e tratamento de erros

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

// ===== INÍCIO DA LÓGICA =====

// 1. Busca dados globais do node "Edit Fields" ou do primeiro item
let editFields = {};
try {
  const editNode = $('Edit Fields');
  editFields = editNode?.item?.json || editNode?.items?.[0]?.json || {};
} catch (e) {
  editFields = {};
}

// Pega dados globais (webhook payload)
const GLOBAL_INSTANCE_ID = editFields.instance_id || editFields.body?.data?.instance_id || null;
// Nota: O webhook envia 'hub_company_id', mas as vezes mapeamos para 'company_id'
const GLOBAL_COMPANY_ID = editFields.hub_company_id || editFields.company_id || editFields.body?.data?.hub_company_id || editFields.body?.data?.company_id || null;
const GLOBAL_ASSIGNED_TO = editFields.assigned_to || editFields.body?.data?.assigned_to || null;

const items = $input.all();
const out = [];

for (const item of items) {
  const m = item.json || {};
  const meta = m.crypto_metadata || {};
  const msg = m.message || {};

  // 2. Determina IDs específicos para esta mensagem
  const instanceId = m.instance_id || meta.instanceId || GLOBAL_INSTANCE_ID || null;
  
  // hub_company_id é obrigatório
  const companyId = m.company_id || m.hub_company_id || GLOBAL_COMPANY_ID || null;

  // assigned_to é CRÍTICO para evitar o erro do gatilho do banco
  // Prioridade: item atual > global (webhook) > null
  const assignedTo = m.assigned_to || GLOBAL_ASSIGNED_TO || null;

  const remoteJid = getRemoteJid(meta, msg);

  if (!remoteJid) continue;

  if (!companyId) {
    out.push({
      json: {
        ...m,
        sql_conversation: null,
        _error: 'hub_company_id obrigatorio nao encontrado. Verifique o node Edit Fields.'
      }
    });
    continue;
  }

  // Se não tiver assigned_to, o gatilho do banco vai tentar buscar um usuário
  // Isso pode funcionar agora que corrigimos a migration, mas é melhor ter um assigned_to válido
  if (!assignedTo) {
    console.warn('⚠️ assigned_to não encontrado. O trigger do banco tentará buscar um usuário automaticamente.');
  }
  
  const whatsappId = instanceId ? `${instanceId}|${remoteJid}` : remoteJid;
  const contactName = msg.pushName || msg.notifyName || meta.raw?.pushName || null;
  // contact_phone é NOT NULL, então precisamos garantir um valor válido
  let contactPhone = remoteJid.includes('@') ? remoteJid.split('@')[0] : null;
  // Fallback: se não conseguir extrair do remoteJid, tenta do contact_phone do item
  if (!contactPhone || contactPhone === '') {
    contactPhone = m.contact_phone || meta.contactPhone || msg.contactPhone || '00000000000';
  }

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
    // ✅ ADICIONADO: user_id no metadata para o trigger usar (se assigned_to for NULL)
    import_user_id: assignedTo
  };

  // Valores SQL
  const v_whatsappId = literal(whatsappId);
  const v_instanceId = instanceId ? literal(instanceId) : 'NULL';
  const v_companyId = literal(companyId);
  const v_assignedTo = literal(assignedTo); // ✅ DINÂMICO: vem do webhook
  const v_contactName = literal(contactName);
  const v_contactPhone = literal(contactPhone);
  const v_lastMessage = literal(lastMessage);
  const v_lastMessageAt = tsSql(lastMessageAt);
  const v_metadata = jsonSql(finalMetadata);

  // ✅ CORRIGIDO: Removido company_id do INSERT
  // company_id é FK para mod_comercial_crm_companies.id (não deve ser preenchido na importação)
  // hub_company_id é FK para core_hub_companies.id (correto)
  const sql = `
INSERT INTO mod_comercial_atendimento_chat_conversations (
  whatsapp_id,
  instance_id,
  hub_company_id, -- ✅ FK para core_hub_companies.id
  -- company_id, -- ❌ REMOVIDO: FK para mod_comercial_crm_companies.id (não deve ser preenchido na importação)
  assigned_to, -- ✅ Passamos o dono vindo do webhook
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
  ${v_assignedTo}, -- Valor dinâmico ou NULL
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
  -- Só atualiza o dono se a conversa ainda não tiver um (e tivermos um novo válido)
  assigned_to     = COALESCE(mod_comercial_atendimento_chat_conversations.assigned_to, EXCLUDED.assigned_to),
  metadata        = COALESCE(mod_comercial_atendimento_chat_conversations.metadata, '{}'::jsonb) || EXCLUDED.metadata,
  updated_at      = NOW();
`.trim();

  out.push({
    json: {
      ...m,
      sql_conversation: sql,
      _whatsapp_id: whatsappId,
      _assigned_to_used: assignedTo, // Debug
      _hub_company_id_used: companyId // Debug
    }
  });
}

return out;

