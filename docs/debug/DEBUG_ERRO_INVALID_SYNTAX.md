# 🔍 Debug: Erro "invalid syntax" no PostgreSQL

## 📋 Problema

O erro "invalid syntax" está ocorrendo porque o n8n está tentando processar o SQL como expressão antes de enviá-lo ao PostgreSQL. O node "Sanitize SQL" foi adicionado para resolver isso, mas pode precisar de ajustes.

## 🔧 Solução Implementada

Foi adicionado um node **"Sanitize SQL"** entre "Code - Prepare Message SQL" e "Postgres - Insert Message" que:

1. ✅ Preserva `$1`, `$2`, etc. (prepared statements PostgreSQL)
2. ✅ Escapa outros `$` que podem ser interpretados como expressões n8n
3. ✅ Escapa `{{` e `}}` que podem ser interpretados como templates

## 🐛 Como Debugar

### Passo 1: Verificar o SQL Gerado

O node "Sanitize SQL" adiciona campos de debug:
- `_original_sql_length`: Tamanho do SQL original
- `_sanitized_sql_length`: Tamanho do SQL sanitizado

Se esses valores forem diferentes, o SQL foi modificado.

### Passo 2: Adicionar Log Detalhado

Para ver exatamente o que está sendo gerado, adicione este código no início do node "Sanitize SQL", logo após `let sql = data.sql_message || '';`:

```javascript
// 🔍 DEBUG: Log do SQL completo (apenas para debug)
if (sql && sql.length > 0) {
  console.log('=== SQL ORIGINAL ===');
  console.log(sql.substring(0, 500)); // Primeiros 500 caracteres
  console.log('=== FIM SQL ORIGINAL ===');
  
  // Verifica padrões problemáticos
  const hasDollar = /[^$]\$[a-z_]/i.test(sql);
  const hasDoubleBrace = /\{\{/.test(sql);
  const hasExpression = /\$\{/.test(sql);
  
  console.log('Padrões encontrados:', {
    hasDollar,
    hasDoubleBrace,
    hasExpression
  });
}
```

### Passo 3: Verificar o Output do Node

1. Execute o fluxo até o node "Sanitize SQL"
2. Clique no node para ver o output
3. Verifique o campo `sql_message` no output
4. Procure por padrões como:
   - `$json`
   - `$input`
   - `{{`
   - `${`

## 🔄 Solução Alternativa: Usar Base64

Se o problema persistir, podemos usar uma abordagem de codificação Base64:

1. No node "Code - Prepare Message SQL", codificar o SQL em Base64
2. No node PostgreSQL, decodificar antes de executar

Mas isso requer modificar o node PostgreSQL para usar uma função customizada.

## 📝 Próximos Passos

1. **Execute o fluxo** e verifique os logs do node "Sanitize SQL"
2. **Capture o SQL** que está causando o erro
3. **Identifique o padrão** problemático no SQL
4. **Ajuste o escape** no node "Sanitize SQL" baseado no padrão encontrado

## 🎯 Padrões Conhecidos que Causam Problemas

- `$json.field` → Expressão n8n
- `$input.field` → Expressão n8n  
- `$('Node Name')` → Expressão n8n
- `{{ value }}` → Template n8n
- `${expression}` → Template JavaScript/n8n

## ⚠️ Importante

O node "Sanitize SQL" **não deve quebrar** o SQL válido. Se o PostgreSQL começar a dar erros de sintaxe SQL (não do n8n), significa que a sanitização está muito agressiva.

