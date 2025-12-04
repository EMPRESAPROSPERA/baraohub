# Correção: Erro "invalid input syntax for type json" - Token "\" is invalid

## Problema

O erro `"invalid input syntax for type json"` com `"Token \"\\\" is invalid"` ocorre porque a função `sqlJson` está escapando backslashes (`\`) de forma incorreta, gerando JSON inválido para o PostgreSQL.

## Causa Raiz

A função `sqlJson` nos nodes "Code - Prepare Message SQL" e "Code - Prepare Conversation SQL" está fazendo:

```javascript
.replace(/\\\\/g, '\\\\\\\\')  // Escapa backslashes primeiro
```

Isso está duplicando backslashes dentro do JSON, o que pode gerar sequências inválidas como `\\` soltas que o PostgreSQL não consegue interpretar corretamente.

## Solução

**NÃO devemos escapar backslashes dentro de JSON válido**. O PostgreSQL aceita backslashes normalmente dentro de strings JSON válidas. O único escape necessário é para aspas simples (`'` → `''`) para que funcionem dentro de uma string SQL.

### Correção na função `sqlJson`:

**ANTES (incorreto):**
```javascript
let escaped = jsonStr
  .replace(/\\\\/g, '\\\\\\\\')  // ❌ Escapa backslashes (causa problema)
  .replace(/'/g, "''");        // Escapa aspas simples
```

**DEPOIS (correto):**
```javascript
let escaped = jsonStr
  .replace(/'/g, "''");  // ✅ Escapa apenas aspas simples (backslashes são válidos no JSON)
```

## Aplicação

Esta correção deve ser aplicada em **dois lugares**:
1. Node "Code - Prepare Message SQL" (linha ~260 no jsCode)
2. Node "Code - Prepare Conversation SQL" (linha ~260 no jsCode)

Ambos têm a mesma função `sqlJson` que precisa ser corrigida.

## Nota Importante

O node "Sanitize SQL" já está escapando `$` e `{{` corretamente, então não precisamos fazer isso na função `sqlJson`. A função `sqlJson` deve apenas:
1. Validar que o valor é JSON válido
2. Escapar aspas simples para SQL string literal
3. Retornar o JSON pronto para ser usado no SQL

