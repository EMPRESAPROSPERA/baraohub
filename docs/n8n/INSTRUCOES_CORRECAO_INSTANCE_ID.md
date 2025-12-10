# Instruções para Corrigir o Salvamento de instance_id no Workflow n8n

## Problema

O workflow n8n está salvando `instance_id = NULL` nas conversas ao importar mensagens, mesmo quando o `instance_id` está disponível no payload.

## Solução

### 1. Adicionar campos `instance_id` e `company_id` no node "Edit Fields"

**IMPORTANTE**: Estes campos são OBRIGATÓRIOS para que as conversas sejam salvas corretamente.

No node **"Edit Fields"**, adicione dois novos campos:

**Campo 1:**

- **Name**: `instance_id`
- **Value**: `={{ $json.body.instance_id }}`
- **Type**: `string`

**Campo 2:**

- **Name**: `company_id`
- **Value**: `={{ $json.body.data.company_id }}`
- **Type**: `string`

**Por que são obrigatórios?**

- `instance_id`: ID da instância no nosso banco de dados (corresponde ao `id` da tabela `mod_comercial_atendimento_whatsapp_instances`)
- `company_id`: ID da empresa (corresponde ao `hub_company_id` que é NOT NULL na tabela de conversas)

**Fallback automático:**
Se estes campos não forem encontrados, o código tentará fazer lookup automático usando o `instanceIdentifier` do `crypto_metadata`, mas isso pode falhar se a instância não existir na tabela. Por isso, é **altamente recomendado** adicionar estes campos no "Edit Fields".

**⚠️ Erro comum: `hub_company_id` NULL**
Se você receber o erro `null value in column "hub_company_id"`, significa que:

1. O campo `company_id` não foi adicionado no "Edit Fields", OU
2. O lookup automático falhou porque o `instanceIdentifier` não corresponde a nenhum campo na tabela, OU
3. Os campos não estão sendo preservados através dos nodes intermediários

**Solução:**

1. **Primeiro:** Adicione o campo `company_id` no "Edit Fields" com valor `={{ $json.body.data.company_id }}` (ou ajuste o caminho conforme a estrutura do seu payload).
2. **Se ainda não funcionar:** Os campos podem não estar sendo preservados através dos nodes intermediários. Consulte `docs/n8n/PRESERVAR_INSTANCE_ID_COMPANY_ID.md` para instruções sobre como preservar esses campos.

**Nota:** O código do "Code - Prepare Conversation SQL" já tenta buscar automaticamente de múltiplas fontes, mas se houver muitos nodes intermediários, pode ser necessário preservar explicitamente nos nodes "Code" e "Code4".

Consulte também `docs/n8n/SOLUCAO_HUB_COMPANY_ID_NULL.md` para mais detalhes sobre o erro.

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
