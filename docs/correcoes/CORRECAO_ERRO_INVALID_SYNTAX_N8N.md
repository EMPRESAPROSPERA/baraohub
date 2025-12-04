# 🔧 Correção: Erro "invalid syntax" no Node PostgreSQL

## 📋 Problema

O node PostgreSQL estava gerando erro **"invalid syntax"** ao tentar executar queries SQL geradas dinamicamente. O erro ocorria no parser de expressões do n8n, não no PostgreSQL em si.

### Stack Trace do Erro

```
Error: invalid syntax
    at Expression.renderExpression
    at Expression.resolveSimpleParameterValue
    at ExecuteContext.evaluateExpression
    at executeQuery.operation.ts:68:43
```

## 🔍 Causa Raiz

O n8n possui um **parser de expressões** que processa strings antes de enviá-las aos nodes. Quando o SQL gerado contém padrões que o n8n interpreta como expressões (como `$json`, `$input`, `{{`, `}}`), o parser tenta processá-los e falha com "invalid syntax".

### Padrões Problemáticos

1. **`$json.field`** - Expressão n8n para acessar dados JSON
2. **`$input.field`** - Expressão n8n para acessar input
3. **`$('Node Name')`** - Expressão n8n para acessar outros nodes
4. **`{{ expression }}`** - Template n8n
5. **`${expression}`** - Template JavaScript que pode ser confundido

### Por Que Era Intermitente?

O erro só ocorria quando o JSON gerado continha esses padrões específicos. Por exemplo:
- Se `msg_attachments` contivesse um campo com valor `"$json"` ou `"{{"`, o erro ocorria
- Se o JSON não contivesse esses padrões, o SQL funcionava normalmente

## ✅ Solução Implementada

### 1. Escape de Caracteres Especiais na Função `sqlJson`

Modificamos a função `sqlJson` em ambos os nodes:
- **"Code - Prepare Conversation SQL"**
- **"Code - Prepare Message SQL"**

### 2. Escape Específico para Padrões n8n

A nova implementação escapa **apenas padrões específicos** que o n8n pode interpretar como expressões:

```javascript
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

// Escapa {{ e }} que podem ser interpretados como templates n8n
escaped = escaped.replace(/\{\{/g, '\\{\\{').replace(/\}\}/g, '\\}\\}');
```

### 3. Ordem de Escape (Crítica!)

A ordem do escape é **crítica**:

1. **Primeiro**: Backslashes (`\\` → `\\\\`)
2. **Segundo**: Aspas simples (`'` → `''`)
3. **Terceiro**: Padrões n8n (`$json` → `\$json`)
4. **Quarto**: Templates (`{{` → `\{\{`)

## 🎯 Benefícios da Solução

1. **Precisão**: Escapa apenas padrões problemáticos, preservando JSON válido
2. **Segurança**: Não quebra JSONs que contêm `$1`, `$2`, etc. (prepared statements)
3. **Robustez**: Funciona mesmo quando o JSON contém caracteres especiais
4. **Compatibilidade**: Mantém compatibilidade com PostgreSQL e n8n

## 📝 Arquivos Modificados

- `FLUXO_N8N_CORRIGIDO.json`
  - Node: `Code - Prepare Conversation SQL` (ID: `ee87ffe2-be0d-4f3d-ad78-16c6c8ed5343`)
  - Node: `Code - Prepare Message SQL` (ID: `c89a8912-f34b-404c-851b-0c6b0da5c6b3`)

## ✅ Teste da Correção

Para testar se a correção funciona:

1. Execute o fluxo n8n com dados que contenham padrões problemáticos
2. Verifique se o SQL é gerado corretamente
3. Confirme que o node PostgreSQL executa sem erros

### Exemplo de Teste

Se o JSON contiver:
```json
{
  "field": "$json.test",
  "template": "{{ value }}"
}
```

O SQL gerado deve ter esses valores escapados corretamente:
```sql
'{"field":"\\$json.test","template":"\\{\\{ value \\}\\}"}'::jsonb
```

## 🔒 Segurança

A correção **não altera** a segurança do SQL:
- ✅ Continua usando escape de aspas simples (prevenção de SQL injection)
- ✅ Continua validando JSON antes de inserir
- ✅ Não expõe dados sensíveis
- ✅ Mantém a integridade dos dados

## 📚 Referências

- [n8n Expression Documentation](https://docs.n8n.io/code/expressions/)
- [PostgreSQL JSON Functions](https://www.postgresql.org/docs/current/functions-json.html)
- [SQL Injection Prevention](https://owasp.org/www-community/attacks/SQL_Injection)

