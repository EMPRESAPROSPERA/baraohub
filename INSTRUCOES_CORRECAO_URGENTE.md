# 🚨 CORREÇÃO URGENTE - whatsapp_message_id NULL

## O Problema

O erro ocorreu porque o node PostgreSQL retorna **apenas** `{id, whatsapp_id}` do `RETURNING`, descartando todos os dados originais da mensagem (incluindo `wa_message_id`).

Quando o próximo node tenta criar o SQL da mensagem, ele não encontra mais o `wa_message_id`, resultando em NULL.

## A Solução

Modificamos os códigos para **preservar os dados originais** antes de passar pelo PostgreSQL:

1. **Code - Prepare Conversation SQL**: Adiciona `_original_message_data` com backup completo
2. **Code - Prepare Message SQL**: Recupera `_original_message_data` e usa esses dados

## Como Aplicar a Correção (2 minutos)

### Passo 1: Atualizar Node "Code - Prepare Conversation SQL"

1. Abra seu workflow no n8n
2. Clique no node **"Code - Prepare Conversation SQL"**
3. **APAGUE** todo o código atual
4. Abra o arquivo **`CODIGO_CORRIGIDO_STEP1.txt`**
5. **COPIE** todo o conteúdo
6. **COLE** no node
7. Clique em **"Save"**

### Passo 2: Atualizar Node "Code - Prepare Message SQL"

1. Clique no node **"Code - Prepare Message SQL"**
2. **APAGUE** todo o código atual
3. Abra o arquivo **`CODIGO_CORRIGIDO_STEP2.txt`**
4. **COPIE** todo o conteúdo
5. **COLE** no node
6. Clique em **"Save"**

### Passo 3: Salvar e Testar

1. Salve o workflow (**Ctrl+S**)
2. Execute o workflow
3. Verifique se não há mais o erro de `whatsapp_message_id null`

## O Que Mudou

### No Code Step 1 (Prepare Conversation SQL)

**ANTES:**
```javascript
out.push({ 
  json: { 
    ...m, 
    sql_conversation: sql
  } 
});
```

**DEPOIS:**
```javascript
out.push({ 
  json: { 
    ...m,  // Dados originais
    sql_conversation: sql,
    _original_message_data: m  // ✅ BACKUP dos dados originais
  } 
});
```

### No Code Step 2 (Prepare Message SQL)

**ANTES:**
```javascript
const m = item.json ?? {};
const conversationId = m.id ?? null;
// Usa m.wa_message_id (que é NULL após o Postgres)
```

**DEPOIS:**
```javascript
const m = item.json ?? {};
const conversationId = m.id ?? null;

// ✅ RECUPERA os dados originais
const originalData = m._original_message_data ?? m;

// ✅ VALIDA se tem wa_message_id
if (!originalData.wa_message_id) {
  console.error('wa_message_id não encontrado');
  continue;
}

// Usa originalData.wa_message_id (que está preservado)
```

## Por Que Isso Aconteceu?

O PostgreSQL node executa o SQL e retorna **APENAS** as colunas especificadas no `RETURNING`:

```sql
RETURNING id, whatsapp_id;  -- Retorna APENAS estes 2 campos
```

Resultado do Postgres:
```json
{
  "id": "uuid-da-conversa",
  "whatsapp_id": "instance|remote"
}
```

Todos os outros campos (`wa_message_id`, `msg_content`, etc.) são **perdidos**.

## Verificando se Funcionou

Após aplicar a correção, execute estas queries:

```sql
-- Deve retornar registros (não vazio)
SELECT COUNT(*) FROM mod_comercial_atendimento_chat_conversations_messages;

-- Deve mostrar mensagens com todos os campos preenchidos
SELECT 
  whatsapp_message_id,
  content,
  sender_type,
  created_at
FROM mod_comercial_atendimento_chat_conversations_messages
ORDER BY created_at DESC
LIMIT 5;
```

## Troubleshooting

### Ainda está dando erro de `wa_message_id null`?

**Causa**: Você pode não ter copiado o código completo ou colou no node errado.

**Solução**: 
1. Verifique se você atualizou **AMBOS** os nodes (Step1 E Step2)
2. Verifique se o código copiado está **completo** (deve ter ~180 linhas cada)
3. Salve o workflow e tente novamente

### Erro `_original_message_data is undefined`?

**Causa**: O primeiro node não foi atualizado.

**Solução**: Atualize o node "Code - Prepare Conversation SQL" com o código de `CODIGO_CORRIGIDO_STEP1.txt`

### Mensagens duplicadas?

**Causa**: Normal se executar múltiplas vezes.

**Solução**: O `ON CONFLICT DO NOTHING` previne duplicatas futuras. Para limpar duplicatas existentes:

```sql
-- Veja se há duplicatas
SELECT whatsapp_message_id, COUNT(*)
FROM mod_comercial_atendimento_chat_conversations_messages
GROUP BY whatsapp_message_id
HAVING COUNT(*) > 1;

-- Limpar duplicatas (mantém o mais recente)
DELETE FROM mod_comercial_atendimento_chat_conversations_messages a
USING mod_comercial_atendimento_chat_conversations_messages b
WHERE a.id < b.id 
  AND a.whatsapp_message_id = b.whatsapp_message_id;
```

## Próximos Passos

Após confirmar que funciona:
1. Execute com múltiplas páginas
2. Verifique a integridade dos dados no banco
3. Teste o Live Chat para ver se as mensagens aparecem corretamente

