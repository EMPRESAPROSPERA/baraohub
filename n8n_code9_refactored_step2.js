/**
 * SOLUÇÃO REFATORADA - PASSO 2: INSERT DA MENSAGEM
 * 
 * CORREÇÃO IMPORTANTE:
 * - Busca o conversation_id do node ANTERIOR (Postgres)
 * - Busca os dados da mensagem do node "Code4" (dados originais preservados)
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

function literal(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return sqlBool(value);
  if (typeof value === 'number') return sqlNum(value);
  if (typeof value === 'string') return sqlStr(value);
  return sqlStr(JSON.stringify(value));
}

const out = [];

// IMPORTANTE: Pega dados de 2 nodes diferentes
// - conversation_id do Postgres (item atual)
// - Dados da mensagem do Code4 (usando $node)
const conversationResults = items; // Resultado do Postgres com {id, whatsapp_id}
const originalMessages = $node["Code4"].json; // Dados originais do Code4

// Verifica se temos a mesma quantidade de itens
if (!originalMessages || conversationResults.length !== originalMessages.length) {
  throw new Error(`Mismatch: ${conversationResults.length} conversas vs ${originalMessages?.length || 0} mensagens originais`);
}

for (let i = 0; i < conversationResults.length; i++) {
  const convResult = conversationResults[i].json ?? {};
  const originalData = originalMessages[i] ?? {};
  
  // Pega o conversation_id do resultado do Postgres
  const conversationId = convResult.id ?? null;
  
  if (!conversationId) {
    console.error('conversation_id não encontrado no índice', i, ':', convResult);
    continue;
  }
  
  // Valida se temos o wa_message_id nos dados originais
  if (!originalData.wa_message_id) {
    console.error('wa_message_id não encontrado no índice', i, ':', originalData);
    continue;
  }

  const waTimestamp = Number.isFinite(Number(originalData.wa_timestamp))
    ? Number(originalData.wa_timestamp)
    : null;

  const messageType = originalData.msg_type ?? originalData.message_type ?? 'text';
  const messageContent = originalData.msg_content ?? originalData.message_text ?? null;

  const sourceDeliveryStatus = originalData.delivery_status ?? null;
  const allowedStatuses = ['sent', 'delivered', 'read', 'failed'];

  const deliveryStatus = (sourceDeliveryStatus && allowedStatuses.includes(String(sourceDeliveryStatus)))
    ? sourceDeliveryStatus
    : null;

  const sourceStatus = originalData.status ?? deliveryStatus ?? null;
  let status = null;
  if (sourceStatus && allowedStatuses.includes(String(sourceStatus))) {
    status = sourceStatus;
  } else {
    status = originalData.sender_is_agent ? 'sent' : 'delivered';
  }

  const isFromMe = !!originalData.sender_is_agent;
  const deliveryChannel = originalData.delivery_channel ?? 'whatsapp';

  const cryptoMetadata = originalData.crypto_metadata ?? null;
  const replyContext = originalData.interaction_reply_context ?? null;
  const reactions = originalData.interaction_reactions ?? [];
  const mentions = originalData.interaction_mentions ?? [];
  const locationJSON = originalData.interaction_location ?? null;
  const contactInfoJSON = originalData.interaction_contact_info ?? null;
  const messageMetadata = originalData.metadata ?? cryptoMetadata ?? null;
  
  const tsMessageIso = originalData.wa_timestamp ?? originalData.ts_message ?? null;
  const tsReadIso = originalData.ts_read ?? null;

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
VALUES (
  ${literal(conversationId)},
  ${literal(originalData.wa_message_id)},
  ${sqlNum(waTimestamp)},
  ${sqlTimestampValue(tsMessageIso)},
  ${sqlTimestampValue(tsReadIso)},
  ${literal(originalData.sender_type)},
  ${literal(originalData.sender_name)},
  ${sqlBool(isFromMe)},
  ${literal(messageType)},
  ${literal(messageContent)},
  ${literal(originalData.media_url)},
  ${literal(originalData.media_type)},
  ${sqlNum(originalData.media_size)},
  ${literal(originalData.media_filename)},
  ${literal(originalData.media_key)},
  ${literal(originalData.media_thumbnail)},
  ${literal(originalData.media_mimetype)},
  ${sqlNum(originalData.media_width)},
  ${sqlNum(originalData.media_height)},
  ${sqlNum(originalData.media_duration)},
  ${sqlBool(!!originalData.media_has)},
  ${literal(originalData.media_decrypted_url)},
  ${sqlBool(!!originalData.media_is_decrypted)},
  ${literal(JSON.stringify(cryptoMetadata))}::jsonb,
  ${literal(deliveryChannel)},
  ${literal(deliveryStatus)},
  ${sqlBool(!!originalData.delivery_is_read)},
  ${sqlBool(!!originalData.delivery_is_delivered)},
  ${literal(originalData.interaction_reply_to)},
  ${literal(JSON.stringify(replyContext))}::jsonb,
  ${sqlBool(!!originalData.interaction_is_forwarded)},
  ${sqlNum(originalData.interaction_forward_count)},
  ${literal(JSON.stringify(reactions))}::jsonb,
  ${literal(JSON.stringify(mentions))}::jsonb,
  ${literal(JSON.stringify(locationJSON))}::jsonb,
  ${literal(JSON.stringify(contactInfoJSON))}::jsonb,
  ${sqlNum(originalData._page_current)},
  ${sqlNum(originalData._page_total)},
  'n8n_batch',
  ${literal(status)},
  ${sqlBool(isFromMe)},
  ${literal(JSON.stringify(messageMetadata))}::jsonb
)
ON CONFLICT (whatsapp_message_id) DO NOTHING;
  `.trim();

  out.push({ 
    json: { 
      conversation_id: conversationId,
      wa_message_id: originalData.wa_message_id,
      sql_message: sql 
    } 
  });
}

return out;
