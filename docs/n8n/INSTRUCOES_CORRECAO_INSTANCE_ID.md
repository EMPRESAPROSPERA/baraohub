# Instruções para Corrigir o Salvamento de instance_id no Workflow n8n

## Problema
O workflow n8n está salvando `instance_id = NULL` nas conversas ao importar mensagens, mesmo quando o `instance_id` está disponível no payload.

## Solução

### 1. Adicionar campos `instance_id` e `company_id` no node "Edit Fields"

No node **"Edit Fields"**, adicione dois novos campos:

**Campo 1:**
- **Name**: `instance_id`
- **Value**: `={{ $json.body.instance_id }}`
- **Type**: `string`

**Campo 2:**
- **Name**: `company_id`
- **Value**: `={{ $json.body.data.company_id }}`
- **Type**: `string`

Isso garante que o `instance_id` e `company_id` estejam disponíveis para os nodes subsequentes.

### 2. Atualizar código do node "Code - Prepare Conversation SQL"

Substitua o código JavaScript do node **"Code - Prepare Conversation SQL"** pelo código que está em:
- `docs/n8n/codigo_corrigido_code_prepare_conversation_sql.js`

**Principais mudanças:**
- ✅ Busca `instance_id` do node "Edit Fields" usando `$('Edit Fields').item.json.instance_id`
- ✅ Busca `company_id` do node "Edit Fields" usando `$('Edit Fields').item.json.company_id`
- ✅ Se não encontrar, tenta buscar dos dados do item atual
- ✅ Se ainda não encontrar `instance_id`, faz lookup usando `instanceIdentifier` via subquery SQL
- ✅ Valida que `company_id` está presente (obrigatório para `hub_company_id`)
- ✅ Usa o `instance_id` e `hub_company_id` encontrados no INSERT
- ✅ Atualiza `instance_id` e `hub_company_id` no `ON CONFLICT` se estiverem NULL na conversa existente

### 3. Verificar o fluxo

Após as alterações, o workflow deve:
1. Receber `instance_id` no payload do webhook
2. Passar `instance_id` através do node "Edit Fields"
3. Usar `instance_id` no SQL de inserção/atualização das conversas

## Arquivos de Referência

- Código corrigido: `docs/n8n/codigo_corrigido_code_prepare_conversation_sql.js`
- Migração SQL para atualizar conversas existentes: `supabase/migrations/20251210110929_update_conversations_instance_id_from_metadata.sql`

