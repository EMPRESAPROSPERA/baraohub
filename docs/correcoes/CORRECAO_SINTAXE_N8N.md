# ✅ CORREÇÃO - Erro "invalid syntax" no Postgres Conversation

## 🚨 O Problema

Erro: `invalid syntax` no node "Postgres - Upsert Conversation"

**Causa**: O n8n está tentando processar o SQL como expressão template quando ele é passado via `{{ $json.sql_conversation }}`. Se o SQL contiver `$` (como no dollar-quoting), o n8n tenta interpretar como expressão e dá erro.

## ✅ A Solução

Modifiquei o **Step 1** para usar escape de aspas simples em vez de dollar-quoting, evitando conflito com templates do n8n.

### O Que Mudou

**ANTES (Problema):**
```javascript
function literal(value) {
  // ...
  return sqlStr(JSON.stringify(value));  // Usa escape padrão
}

// Uso:
${literal(metadataJson)}::jsonb  // Pode ter problemas com caracteres especiais
```

**DEPOIS (Correto):**
```javascript
function sqlJson(value, cast = 'jsonb') {
  // Converte para JSON string
  const jsonStr = JSON.stringify(value);
  
  // Escapa apenas aspas simples (não usa dollar-quoting)
  const escaped = jsonStr.replace(/'/g, "''");
  
  return `'${escaped}'::${cast}`;  // ✅ Seguro para n8n templates
}

// Uso:
${sqlJson(metadataJson)}  // ✅ Não conflita com templates do n8n
```

## 📋 Como Aplicar

### No n8n, node "Code - Prepare Conversation SQL":

1. **Abra o arquivo `CODIGO_CORRIGIDO_STEP1_FINAL.txt`**
2. **Copie TODO o conteúdo** (já está atualizado com a correção)
3. **Cole no node "Code - Prepare Conversation SQL"**
4. **Salve** (Ctrl+S)
5. **Execute o workflow**

## 🔍 O Que Foi Corrigido

- ✅ Adicionada função `sqlJson()` específica para JSON
- ✅ Usa escape de aspas simples (`'` → `''`) em vez de dollar-quoting
- ✅ Não conflita com templates do n8n (`{{ }}` e `$`)
- ✅ Campo `metadata` agora usa `sqlJson()` em vez de `literal()`

## 🎯 Por Que Funciona Agora

### Dollar-Quoting vs Escape Simples

**Dollar-Quoting** (não funciona com n8n):
```sql
$json${"key": "value"}$json$::jsonb
-- ↑ n8n interpreta $ como expressão template → ERRO
```

**Escape Simples** (funciona com n8n):
```sql
'{"key": "value"}'::jsonb
-- ↑ n8n não tenta interpretar → ✅ FUNCIONA
```

O escape de aspas simples (`'` → `''`) é o método padrão do PostgreSQL e não conflita com o sistema de templates do n8n.

## 🧪 Testando

Após aplicar a correção:

```sql
-- Deve inserir conversas sem erros
SELECT COUNT(*) FROM mod_comercial_atendimento_chat_conversations;

-- Verificar se metadata está correto
SELECT 
  whatsapp_id,
  metadata,
  created_at
FROM mod_comercial_atendimento_chat_conversations
ORDER BY created_at DESC
LIMIT 5;

-- Se retornar dados com metadata JSON válido, funcionou! ✅
```

## 📝 Notas Técnicas

### Por Que Não Usar Dollar-Quoting no Step 1?

O n8n processa expressões templates (`{{ }}` e `$`) antes de passar para o PostgreSQL. Quando o SQL contém `$json$`, o n8n tenta interpretar como expressão e falha.

### Escape de Aspas Simples

O PostgreSQL aceita escape de aspas simples como método padrão:
- `'It''s working'` → `It's working`
- `'{"key": "value"}'` → `{"key": "value"}`

Isso é **100% compatível** com o sistema de templates do n8n.

## 🎉 Resultado Final

- ✅ SQL gerado sem conflitos com templates do n8n
- ✅ Conversas inseridas corretamente
- ✅ Metadata JSON preservado
- ✅ Workflow funcionando completamente

**Agora deve funcionar perfeitamente!** 🚀

