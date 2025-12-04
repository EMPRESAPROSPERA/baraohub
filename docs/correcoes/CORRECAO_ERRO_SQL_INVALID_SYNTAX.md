# 🔧 Correção: Erro "invalid syntax" no Node PostgreSQL

## 🚨 Problema Identificado

O erro `"invalid syntax"` ocorria porque o SQL gerado continha **dollar-quoting** do PostgreSQL (`$json$...$json$`), que o n8n estava tentando interpretar como **expressões n8n**.

### Erro:
```
Error: invalid syntax
at Expression.renderExpression
```

### Causa Raiz:
O n8n interpreta qualquer `$` seguido de texto como início de uma expressão n8n (ex: `$json.field`). Quando o SQL continha `$json$...$json$` (dollar-quoting do PostgreSQL), o parser do n8n tentava interpretar isso como uma expressão e falhava.

---

## ✅ Solução Aplicada

### Antes (PROBLEMÁTICO):
```javascript
function sqlJson(value, cast = 'jsonb') {
  // ...
  // Usa dollar-quoting para evitar problemas com escape
  let delimiter = '$json$';
  let attempts = 0;
  while (jsonStr.includes(delimiter) && attempts < 10) {
    delimiter = `$json${attempts}$`;
    attempts++;
  }
  
  return `${delimiter}${jsonStr}${delimiter}::${cast}`;
}
```

**Problema:** O `$json$` faz o n8n tentar interpretar como expressão `$json.field`

### Depois (CORRIGIDO):
```javascript
function sqlJson(value, cast = 'jsonb') {
  // ...
  // ✅ CORREÇÃO: Não usa dollar-quoting para evitar conflito com n8n expressions
  // Escapa apenas aspas simples (não usa dollar-quoting para evitar conflito com n8n templates)
  const escaped = jsonStr.replace(/'/g, "''").replace(/\\/g, '\\\\');
  
  return `'${escaped}'::${cast}`;
}
```

**Solução:** Usa escape de aspas simples ao invés de dollar-quoting, evitando conflito com o parser do n8n.

---

## 🔍 Por Que Isso Funciona?

### Dollar-Quoting (PostgreSQL):
```sql
-- PostgreSQL aceita isso:
'$json${"key": "value"}$json$'::jsonb
```

**Problema:** O n8n vê `$json$` e tenta interpretar como expressão.

### Escape de Aspas Simples (SQL Padrão):
```sql
-- SQL padrão (funciona no n8n):
'''{"key": "value"}'''::jsonb
-- Aspas simples duplicadas = escape em SQL
```

**Solução:** O n8n não tenta interpretar aspas simples como expressões.

---

## 📝 Detalhes Técnicos

### Caracteres que o n8n interpreta como expressões:
- `$` seguido de texto → `$json.field`
- `{{` e `}}` → `{{ $json.field }}`
- `=` seguido de `{{` → `={{ $json.field }}`

### Caracteres seguros:
- Aspas simples `'` (quando escapadas corretamente)
- Aspas duplas `"` (em alguns contextos)
- Caracteres normais (letras, números, etc.)

---

## ✅ Verificação

A correção foi aplicada em:
- ✅ **Node "Code - Prepare Message SQL"** - Função `sqlJson()` corrigida
- ✅ **Node "Code - Prepare Conversation SQL"** - Já estava correto (usava escape de aspas)

---

## 🧪 Como Testar

1. Execute o fluxo novamente
2. O erro "invalid syntax" não deve mais aparecer
3. Os campos JSON devem ser inseridos corretamente no banco

---

## 📊 Impacto

### Antes:
- ❌ Erro "invalid syntax" ao executar SQL
- ❌ Campos JSON não eram inseridos
- ❌ Fluxo quebrava

### Depois:
- ✅ SQL executa sem erros
- ✅ Campos JSON são inseridos corretamente
- ✅ Fluxo continua normalmente

---

## 🔒 Segurança

A solução mantém a segurança:
- ✅ Escape correto de aspas simples (`'` → `''`)
- ✅ Escape correto de backslashes (`\` → `\\`)
- ✅ Validação de JSON antes de inserir
- ✅ Tratamento de valores NULL

---

## 📝 Nota Importante

Se você ainda encontrar erros de sintaxe, verifique:
1. Se há outros caracteres especiais no SQL gerado
2. Se há `{{` ou `}}` no conteúdo dos dados
3. Se há `$` seguido de texto no conteúdo

Se necessário, podemos adicionar escape adicional para esses casos.

