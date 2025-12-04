/**
 * SOLUÇÃO REFATORADA - PASSO 1: UPSERT DA CONVERSA
 * 
 * Este código apenas faz o UPSERT da conversa e retorna o conversation_id.
 * É mais simples e evita problemas com JSON no template string do n8n.
 */

function sqlStr(value) {
  if (value === null || value === undefined) return 'NULL';
  const str = String(value);
  const escaped = str
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "''")
    .replace(/\r\n/g, ' ')
    .replace(/\n/g, ' ')
    .replace(/\r/g, ' ');
  return `'${escaped}'`;
}

function sqlBool(value) {
  if (value === null || value === undefined) return 'NULL';
  return value ? 'TRUE' : 'FALSE';
}

function sqlNum(value) {
  if (value === null || value === undefined) return 'NULL';
  const num = Number(value);
  if (!Number.isFinite(num)) return 'NULL';
  return String(num);
}

function ensureIsoTimestamp(value) {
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
}

function sqlTimestampValue(value) {
  // Usa timestamp Unix se disponível (mais confiável)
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
}

function sqlJson(value, cast = 'jsonb') {
  if (value === null || value === undefined) return 'NULL';
  
  try {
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
    
    // Escapa apenas aspas simples (não usa dollar-quoting para evitar conflito com n8n templates)
    // Substitui ' por '' (escape SQL padrão)
    const escaped = jsonStr.replace(/'/g, "''");
    
    return `'${escaped}'::${cast}`;
  } catch (e) {
    return 'NULL';
  }
}

function literal(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return sqlBool(value);
  if (typeof value === 'number') return sqlNum(value);
  if (typeof value === 'string') return sqlStr(value);
  // Para objetos, usa sqlJson
  return sqlJson(value);
}

const out = [];

for (const item of items) {
  const m = item.json ?? {};

  const instanceIdentifier = m?.crypto_metadata?.instanceId ?? null;
  const remoteJid = m?.crypto_metadata?.remoteJid ?? null;
  const whatsappId = (instanceIdentifier && remoteJid)
    ? `${instanceIdentifier}|${remoteJid}`
    : remoteJid ?? m?.wa_message_id;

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

  // Constrói metadata como string JSON
  const metadataObj = {
    wa_remote_jid: remoteJid,
    wa_instance_identifier: instanceIdentifier,
    last_import_source: 'n8n_batch',
  };
  const metadataJson = JSON.stringify(metadataObj);

  const sql = `
INSERT INTO mod_comercial_atendimento_chat_conversations (
  whatsapp_id,
  instance_id,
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
  NULL,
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
      _whatsapp_id: whatsappId  // Para debug
    } 
  });
}

return out;

