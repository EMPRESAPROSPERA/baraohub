# 📥 Como Importar o Workflow Completo no n8n

## Passo 1: Copiar o JSON do Workflow

1. Abra o arquivo `n8n_workflow_completo.json`
2. Selecione TODO o conteúdo (Ctrl+A)
3. Copie (Ctrl+C)

## Passo 2: Importar no n8n

### Opção A: Criar Novo Workflow (Recomendado)

1. No n8n, clique em **"+ New workflow"**
2. No canto superior direito, clique nos **3 pontinhos** (⋮)
3. Selecione **"Import from JSON"**
4. Cole o JSON copiado
5. Clique em **"Import"**

### Opção B: Substituir Workflow Existente

1. Abra seu workflow atual
2. Clique nos **3 pontinhos** (⋮) no canto superior direito
3. Selecione **"Import from JSON"**
4. **⚠️ IMPORTANTE**: Marque a opção **"Replace current workflow"**
5. Cole o JSON copiado
6. Clique em **"Import"**

## Passo 3: Configurar Credenciais

O workflow usa credenciais PostgreSQL que precisam ser configuradas:

1. Clique no node **"Postgres - Upsert Conversation"**
2. Na seção **"Credentials"**, clique em **"Select Credential"**
3. Escolha suas credenciais do PostgreSQL ou crie novas:
   - **Host**: Seu servidor PostgreSQL
   - **Database**: Nome do banco
   - **User**: Usuário do banco
   - **Password**: Senha do banco
   - **Port**: 5432 (padrão)

4. Repita o mesmo para o node **"Postgres - Insert Message"**
   - Selecione a mesma credencial usada no passo anterior

## Passo 4: Configurar o Node Inicial

No primeiro node **"Find Messages"**, você precisa configurar:

1. Clique no node **"Find Messages"**
2. Configure os parâmetros:
   ```
   server_url: URL do seu servidor Evolution API
   instance: Nome da instância WhatsApp
   api_key_global: Sua chave de API
   ```

## Passo 5: Testar o Workflow

1. **Salve o workflow** (Ctrl+S ou botão "Save")
2. **Execute manualmente** clicando em "Execute Workflow"
3. Verifique os logs de cada node para garantir que está funcionando

## Estrutura do Workflow Importado

```
Find Messages (HTTP Request)
  ↓
Code (Gera lista de páginas)
  ↓
Loop Over Items (Split in Batches)
  ↓
HTTP - Fetch All Pages (HTTP Request por página)
  ↓
Wait 300ms (Evita rate limit)
  ↓
Code4 (Normaliza mensagens)
  ↓
Code - Prepare Conversation SQL (Gera SQL da conversa)
  ↓
Postgres - Upsert Conversation (Insere/atualiza conversa)
  ↓
Code - Prepare Message SQL (Gera SQL da mensagem)
  ↓
Postgres - Insert Message (Insere mensagem)
```

## Verificando se Funcionou

Execute estas queries no PostgreSQL para verificar:

```sql
-- Verificar conversas importadas
SELECT 
  whatsapp_id,
  contact_name,
  contact_phone,
  last_message,
  created_at
FROM mod_comercial_atendimento_chat_conversations
ORDER BY created_at DESC
LIMIT 10;

-- Verificar mensagens importadas
SELECT 
  m.whatsapp_message_id,
  m.content,
  m.sender_type,
  m.created_at,
  c.contact_name
FROM mod_comercial_atendimento_chat_conversations_messages m
JOIN mod_comercial_atendimento_chat_conversations c ON c.id = m.conversation_id
ORDER BY m.created_at DESC
LIMIT 10;

-- Contar registros
SELECT 
  (SELECT COUNT(*) FROM mod_comercial_atendimento_chat_conversations) AS conversas,
  (SELECT COUNT(*) FROM mod_comercial_atendimento_chat_conversations_messages) AS mensagens;
```

## Troubleshooting

### ❌ "Credential not found"
**Solução**: Configure as credenciais PostgreSQL nos nodes "Postgres - Upsert Conversation" e "Postgres - Insert Message"

### ❌ "Error executing query"
**Solução**: Verifique se as tabelas existem no banco de dados. Execute as migrations em `src/modules/crm/comercial/atendimento/database/migrations/`

### ❌ "conversation_id not found"
**Solução**: Verifique se o node "Postgres - Upsert Conversation" está retornando o `id`. Deve ter `RETURNING id, whatsapp_id` no final do SQL.

### ❌ Workflow muito lento
**Solução**: Ajuste o `batchSize` no node "Loop Over Items". Valores menores (1-3) são mais lentos mas mais seguros. Valores maiores (5-10) são mais rápidos mas podem sobrecarregar a API.

## Dicas

1. **Teste com poucas páginas primeiro**: Modifique o node "Code" para gerar apenas 1-2 páginas inicialmente
2. **Monitore os logs**: Acompanhe a execução em tempo real para identificar problemas
3. **Backup do banco**: Faça backup antes de rodar em produção
4. **Rate limiting**: O wait de 1.5s entre requisições ajuda a evitar bloqueios da API

## Próximos Passos

Após importar e testar:
1. Configure um schedule para executar periodicamente (opcional)
2. Adicione notificações em caso de erro (opcional)
3. Implemente retry logic para falhas (opcional)

