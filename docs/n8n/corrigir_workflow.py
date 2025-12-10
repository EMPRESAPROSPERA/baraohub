#!/usr/bin/env python3
"""
Script para corrigir o workflow n8n adicionando instance_id no Edit Fields
e atualizando o código do node "Code - Prepare Conversation SQL"
"""

import json
import sys

# Código JavaScript corrigido
CODIGO_CORRIGIDO = """// ===== BLINDAGEM DE ERROS COMPLETA =====
try {
  // ===== Helpers com validação =====
  function sqlStr(value) {
    try {
      if (value === null || value === undefined) return 'NULL';
      const str = String(value);
      const escaped = str
        .replace(/\\\\/g, '\\\\\\\\')
        .replace(/'/g, "''")
        .replace(/\\r\\n/g, ' ')
        .replace(/\\n/g, ' ')
        .replace(/\\r/g, ' ');
      return `'${escaped}'`;
    } catch (e) {
      console.error('Erro em sqlStr:', e);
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
        if (/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}/.test(value)) {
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
      console.error('Erro em ensureIsoTimestamp:', e);
      return null;
    }
  }

  function sqlTimestampValue(value) {
    try {
      if (typeof value === 'number' || (typeof value === 'string' && /^\\d+$/.test(value))) {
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
      console.error('Erro em sqlTimestampValue:', e);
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
        /\\$json\\./g,      // $json.field
        /\\$input\\./g,     // $input.field
        /\\$node\\./g,      // $node.field
        /\\$\\('([^']+)'\\)/g,  // $('Node Name')
        /\\$\\{/g,          // ${expression}
      ];
      
      // Escapa cada padrão encontrado
      n8nExpressionPatterns.forEach(pattern => {
        escaped = escaped.replace(pattern, (match) => {
          // Escapa o $ duplicando-o para que o n8n não o interprete
          return match.replace(/\\$/g, '\\\\\\\\$');
        });
      });
      
      // ✅ CORREÇÃO: NÃO escapa {{ e }} - eles estão dentro de uma string SQL ('...'::jsonb)
      // e não precisam ser escapados. O node Sanitize SQL também não escapa mais esses padrões.
      
      return `'${escaped}'::${cast}`;
    } catch (e) {
      console.error('Erro em sqlJson:', e);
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
      console.error('Erro em literal:', e);
      return 'NULL';
    }
  }

  // ===== Validação de entrada =====
  if (!items || items.length === 0) {
    console.warn('Code - Prepare Conversation SQL: Nenhum item recebido');
    return [];
  }

  // ✅ CORREÇÃO: Buscar instance_id do node "Edit Fields"
  let instanceId = null;
  try {
    const editFieldsNode = $('Edit Fields');
    if (editFieldsNode && editFieldsNode.item && editFieldsNode.item.json) {
      instanceId = editFieldsNode.item.json.instance_id || null;
      console.log('✅ instance_id encontrado no Edit Fields:', instanceId);
    }
  } catch (e) {
    console.warn('⚠️ Não foi possível acessar node Edit Fields:', e.message);
  }

  // Se não encontrou no Edit Fields, tenta buscar dos dados do item atual
  if (!instanceId && items.length > 0) {
    try {
      instanceId = items[0].json?.instance_id || null;
      if (instanceId) {
        console.log('✅ instance_id encontrado no item atual:', instanceId);
      }
    } catch (e) {
      console.warn('⚠️ Não foi possível buscar instance_id do item atual:', e.message);
    }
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
        console.warn('Code - Prepare Conversation SQL: instanceId ou remoteJid faltando, pulando item');
        errorCount++;
        continue;
      }

      const whatsappId = (instanceIdentifier && remoteJid)
        ? `${instanceIdentifier}|${remoteJid}`
        : remoteJid ?? m?.wa_message_id;

      // Validação: whatsappId é obrigatório
      if (!whatsappId) {
        console.warn('Code - Prepare Conversation SQL: whatsappId não pode ser vazio, pulando item');
        errorCount++;
        continue;
      }

      const rawPhone = remoteJid ? remoteJid.replace(/\\D+/g, '') : null;
      const contactPhone =
        rawPhone && rawPhone.length > 0
          ? rawPhone
          : (remoteJid || whatsappId || 'unknown');

      // Validação: contact_phone é NOT NULL
      if (!contactPhone || contactPhone === 'unknown') {
        console.warn('Code - Prepare Conversation SQL: contactPhone inválido, usando fallback');
        // Não pula, mas usa um valor seguro
      }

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
        console.error('Erro ao serializar metadata:', e);
        metadataJson = '{}';
      }

      // ✅ CORREÇÃO: Determinar instance_id para usar no SQL
      // Prioridade: 1) instanceId do Edit Fields, 2) lookup via instanceIdentifier
      let instanceIdSql = 'NULL';
      if (instanceId) {
        instanceIdSql = literal(instanceId);
      } else if (instanceIdentifier) {
        // Fallback: fazer lookup usando instanceIdentifier (instance_key ou instance_name)
        instanceIdSql = `(SELECT id FROM mod_comercial_atendimento_whatsapp_instances WHERE instance_key = ${literal(instanceIdentifier)} OR instance_name = ${literal(instanceIdentifier)} LIMIT 1)`;
      }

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
  ${instanceIdSql},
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
  instance_id     = COALESCE(EXCLUDED.instance_id, mod_comercial_atendimento_chat_conversations.instance_id),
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
      console.error('Code - Prepare Conversation SQL: Erro ao processar item:', itemError);
      out.push({
        json: {
          ...(item.json || {}),
          sql_conversation: null,
          _error: itemError.message,
          _error_stack: itemError.stack
        }
      });
    }
  }

  console.log(`Code - Prepare Conversation SQL: ${out.length} itens processados, ${errorCount} erros`);
  return out;

} catch (globalError) {
  console.error('Code - Prepare Conversation SQL: Erro global:', globalError);
  return items.map(item => ({
    json: {
      ...(item.json || {}),
      sql_conversation: null,
      _error: globalError.message,
      _error_stack: globalError.stack
    }
  }));
}"""


def corrigir_workflow(input_file, output_file):
    """Corrige o workflow n8n adicionando instance_id e atualizando código"""
    
    with open(input_file, 'r', encoding='utf-8') as f:
        workflow = json.load(f)
    
    # 1. Adicionar instance_id no node "Edit Fields"
    for node in workflow.get('nodes', []):
        if node.get('name') == 'Edit Fields':
            assignments = node.get('parameters', {}).get('assignments', {}).get('assignments', [])
            
            # Verificar se já existe instance_id
            instance_id_exists = any(
                assignment.get('name') == 'instance_id' 
                for assignment in assignments
            )
            
            if not instance_id_exists:
                # Adicionar instance_id
                new_assignment = {
                    "id": "instance_id_field",
                    "name": "instance_id",
                    "value": "={{ $json.body.instance_id }}",
                    "type": "string"
                }
                assignments.append(new_assignment)
                print("✅ Campo instance_id adicionado no node 'Edit Fields'")
            else:
                print("ℹ️ Campo instance_id já existe no node 'Edit Fields'")
            break
    
    # 2. Atualizar código do node "Code - Prepare Conversation SQL"
    for node in workflow.get('nodes', []):
        if node.get('name') == 'Code - Prepare Conversation SQL':
            node['parameters']['jsCode'] = CODIGO_CORRIGIDO
            print("✅ Código do node 'Code - Prepare Conversation SQL' atualizado")
            break
    
    # Salvar workflow corrigido
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(workflow, f, indent=2, ensure_ascii=False)
    
    print(f"\n✅ Workflow corrigido salvo em: {output_file}")


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print("Uso: python corrigir_workflow.py <arquivo_workflow.json> [arquivo_saida.json]")
        sys.exit(1)
    
    input_file = sys.argv[1]
    output_file = sys.argv[2] if len(sys.argv) > 2 else input_file.replace('.json', '_corrigido.json')
    
    try:
        corrigir_workflow(input_file, output_file)
    except Exception as e:
        print(f"❌ Erro ao corrigir workflow: {e}")
        sys.exit(1)

