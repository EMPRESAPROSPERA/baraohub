# Refatoração do Workflow n8n - Solução Robusta

## Problema Identificado

O n8n está tendo dificuldades para processar JSON no template string do SQL, causando erros de sintaxe persistentes. A solução anterior usava um CTE (WITH) com UPSERT da conversa e INSERT da mensagem em uma única query, o que é complexo e causa problemas com o n8n.

## Solução Proposta

Dividir em **dois nodes SQL separados**, conectados sequencialmente:

### Vantagens
1. **Mais simples**: Cada node faz apenas uma operação
2. **Mais confiável**: Evita problemas com JSON em template strings complexos
3. **Mais fácil de debugar**: Pode ver o resultado de cada passo
4. **Mais manutenível**: Código mais limpo e organizado

## Como Implementar

### Passo 1: Substituir o Node "Code9"

**Substitua** o node "Code9" por **TRÊS nodes**:

#### 1. Node: "Code - Prepare Conversation SQL" (Code)
- **Tipo**: Code
- **Código**: Copie o conteúdo de `n8n_code9_refactored_step1.js`
- **O que faz**: Gera SQL para UPSERT da conversa e retorna `conversation_id`

#### 2. Node: "Postgres - Upsert Conversation" (Postgres)
- **Tipo**: Postgres
- **Operation**: Execute Query
- **Query**: `{{ $json.sql_conversation }}`
- **O que faz**: Executa o UPSERT e retorna o `id` da conversa

#### 3. Node: "Code - Prepare Message SQL" (Code)
- **Tipo**: Code
- **Código**: Copie o conteúdo de `n8n_code9_refactored_step2.js`
- **O que faz**: Gera SQL para INSERT da mensagem usando o `conversation_id` do passo anterior

### Passo 2: Atualizar o Node "Execute a SQL query"

**Renomeie** para "Postgres - Insert Message" e ajuste:
- **Query**: `{{ $json.sql_message }}`
- **O que faz**: Insere a mensagem na tabela

### Fluxo Final

```
Code4 (normaliza mensagens)
  ↓
Code - Prepare Conversation SQL
  ↓
Postgres - Upsert Conversation
  ↓
Code - Prepare Message SQL
  ↓
Postgres - Insert Message
```

## Por que Esta Solução É Melhor?

### 1. JSON Como String Literal Simples
Em vez de:
```javascript
${sqlJson(conversationMetadata)}  // Problemático no n8n
```

Agora:
```javascript
${literal(metadataJson)}::jsonb  // String simples + cast
```

### 2. Separa Responsabilidades
- **Node 1**: Prepara dados da conversa
- **Node 2**: Salva conversa, retorna ID
- **Node 3**: Prepara dados da mensagem com o ID
- **Node 4**: Salva mensagem

### 3. Reutiliza o `conversation_id`
O segundo SQL recebe o `id` retornado pelo primeiro UPSERT, garantindo que a mensagem seja vinculada à conversa correta.

### 4. Evita CTEs Complexos
CTEs (WITH) são poderosos, mas adicionam complexidade. Dois INSERTs sequenciais são mais simples e igualmente eficientes.

## Migrando do Código Antigo

Se você já tem o workflow rodando:

1. **Pare o workflow**
2. **Adicione os 3 novos nodes** (Code1, Postgres1, Code2)
3. **Conecte**: Code4 → Code1 → Postgres1 → Code2 → Postgres2
4. **Remova o node "Code9" antigo**
5. **Teste com uma página pequena** primeiro

## Testando

1. Execute o workflow com `page: 1` apenas
2. Verifique se as conversas foram criadas: 
   ```sql
   SELECT * FROM mod_comercial_atendimento_chat_conversations ORDER BY created_at DESC LIMIT 10;
   ```
3. Verifique se as mensagens foram inseridas:
   ```sql
   SELECT * FROM mod_comercial_atendimento_chat_conversations_messages ORDER BY created_at DESC LIMIT 10;
   ```

## Troubleshooting

### Se ainda houver erro de sintaxe:
- Verifique se está usando `{{ $json.sql_conversation }}` no primeiro Postgres
- Verifique se está usando `{{ $json.sql_message }}` no segundo Postgres

### Se conversation_id não for encontrado:
- Verifique se o primeiro node Postgres está retornando `RETURNING id, whatsapp_id`
- Verifique se o Code2 está recebendo o resultado do Postgres1

### Se mensagens não estiverem vinculadas:
- Verifique se `conversation_id` está sendo passado corretamente do Postgres1 para o Code2

## Arquivos Criados

1. `n8n_code9_refactored_step1.js` - Code node para preparar SQL da conversa
2. `n8n_code9_refactored_step2.js` - Code node para preparar SQL da mensagem
3. `n8n_refatoracao_instrucoes.md` - Este arquivo (instruções completas)

