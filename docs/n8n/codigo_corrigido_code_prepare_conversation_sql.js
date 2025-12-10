// ===== BLINDAGEM DE ERROS COMPLETA =====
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

