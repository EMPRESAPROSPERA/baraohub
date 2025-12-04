/**
 * SOLUÇÃO DEFINITIVA - PASSO 2: INSERT DA MENSAGEM
 * 
 * Não precisa buscar dados de outro node!
 * O SQL faz um SELECT para pegar o conversation_id baseado no whatsapp_id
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
    
    // Usa dollar-quoting para evitar problemas com escape
    // Escolhe um delimitador único que não está no JSON
    let delimiter = '$json$';
    let attempts = 0;
    while (jsonStr.includes(delimiter) && attempts < 10) {
      delimiter = `$json${attempts}$`;
      attempts++;
    }
    
    return `${delimiter}${jsonStr}${delimiter}::${cast}`;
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

// Agora processamos diretamente os items que vêm do "Code - Prepare Conversation SQL"
// Esses items TÊM os dados originais da mensagem!
for (const item of items) {
  const m = item.json ?? {};
  
  // Valida se temos o wa_message_id
  if (!m.wa_message_id) {
    console.error('wa_message_id não encontrado no item:', m);
    continue;
  }

  // Monta o whatsapp_id da mesma forma que o Step 1
  const instanceIdentifier = m?.crypto_metadata?.instanceId ?? null;
  const remoteJid = m?.crypto_metadata?.remoteJid ?? null;
  const whatsappId = (instanceIdentifier && remoteJid)
    ? `${instanceIdentifier}|${remoteJid}`
    : remoteJid ?? m?.wa_message_id;

  const waTimestamp = Number.isFinite(Number(m.wa_timestamp))
    ? Number(m.wa_timestamp)
    : null;

  const messageType = m.msg_type ?? m.message_type ?? 'text';
  const messageContent = m.msg_content ?? m.message_text ?? null;

  const sourceDeliveryStatus = m.delivery_status ?? null;
  const allowedStatuses = ['sent', 'delivered', 'read', 'failed'];

  const deliveryStatus = (sourceDeliveryStatus && allowedStatuses.includes(String(sourceDeliveryStatus)))
    ? sourceDeliveryStatus
    : null;

  const sourceStatus = m.status ?? deliveryStatus ?? null;
  let status = null;
  if (sourceStatus && allowedStatuses.includes(String(sourceStatus))) {
    status = sourceStatus;
  } else {
    status = m.sender_is_agent ? 'sent' : 'delivered';
  }

  const isFromMe = !!m.sender_is_agent;
  const deliveryChannel = m.delivery_channel ?? 'whatsapp';

  const cryptoMetadata = m.crypto_metadata ?? null;
  const replyContext = m.interaction_reply_context ?? null;
  const reactions = m.interaction_reactions ?? [];
  const mentions = m.interaction_mentions ?? [];
  const locationJSON = m.interaction_location ?? null;
  const contactInfoJSON = m.interaction_contact_info ?? null;
  const messageMetadata = m.metadata ?? cryptoMetadata ?? null;
  
  const tsMessageIso = m.wa_timestamp ?? m.ts_message ?? null;
  const tsReadIso = m.ts_read ?? null;

  // SQL que busca o conversation_id automaticamente!
  const sql = `
INSERT INTO mod_comercial_atendimento_chat_conversations_messages (
  conversation_id,
  whatsapp_message_id,
  wa_timestamp,
  ts_message,
  ts_read,
  sender_type,
  sender_name,
  sender_is_agent,
  message_type,
  content,
  media_url,
  media_type,
  media_size,
  media_filename,
  media_key,
  media_thumbnail,
  media_mimetype,
  media_width,
  media_height,
  media_duration,
  media_has,
  media_decrypted_url,
  media_is_decrypted,
  crypto_metadata,
  delivery_channel,
  delivery_status,
  delivery_is_read,
  delivery_is_delivered,
  interaction_reply_to,
  interaction_reply_context,
  interaction_is_forwarded,
  interaction_forward_count,
  interaction_reactions,
  interaction_mentions,
  interaction_location,
  interaction_contact_info,
  import_page_number,
  import_page_total,
  import_source,
  status,
  is_from_me,
  metadata
)
SELECT
  c.id,
  ${literal(m.wa_message_id)},
  ${sqlNum(waTimestamp)},
  ${sqlTimestampValue(tsMessageIso)},
  ${sqlTimestampValue(tsReadIso)},
  ${literal(m.sender_type)},
  ${literal(m.sender_name)},
  ${sqlBool(isFromMe)},
  ${literal(messageType)},
  ${literal(messageContent)},
  ${literal(m.media_url)},
  ${literal(m.media_type)},
  ${sqlNum(m.media_size)},
  ${literal(m.media_filename)},
  ${literal(m.media_key)},
  ${literal(m.media_thumbnail)},
  ${literal(m.media_mimetype)},
  ${sqlNum(m.media_width)},
  ${sqlNum(m.media_height)},
  ${sqlNum(m.media_duration)},
  ${sqlBool(!!m.media_has)},
  ${literal(m.media_decrypted_url)},
  ${sqlBool(!!m.media_is_decrypted)},
  ${sqlJson(cryptoMetadata)},
  ${literal(deliveryChannel)},
  ${literal(deliveryStatus)},
  ${sqlBool(!!m.delivery_is_read)},
  ${sqlBool(!!m.delivery_is_delivered)},
  ${literal(m.interaction_reply_to)},
  ${sqlJson(replyContext)},
  ${sqlBool(!!m.interaction_is_forwarded)},
  ${sqlNum(m.interaction_forward_count)},
  ${sqlJson(reactions)},
  ${sqlJson(mentions)},
  ${sqlJson(locationJSON)},
  ${sqlJson(contactInfoJSON)},
  ${sqlNum(m._page_current)},
  ${sqlNum(m._page_total)},
  'n8n_batch',
  ${literal(status)},
  ${sqlBool(isFromMe)},
  ${sqlJson(messageMetadata)}
FROM mod_comercial_atendimento_chat_conversations c
WHERE c.whatsapp_id = ${literal(whatsappId)}
ON CONFLICT (whatsapp_message_id) DO NOTHING;
  `.trim();

  out.push({ 
    json: { 
      wa_message_id: m.wa_message_id,
      whatsapp_id: whatsappId,
      sql_message: sql 
    } 
  });
}

return out;
