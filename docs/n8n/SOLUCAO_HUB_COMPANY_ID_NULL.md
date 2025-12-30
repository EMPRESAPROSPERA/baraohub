# Solução para Erro: `hub_company_id` NULL

## Problema

O erro `null value in column "hub_company_id" of relation "mod_comercial_atendimento_chat_conversations" violates not-null constraint` ocorre porque:

1. O lookup SQL usando `instanceIdentifier` está retornando `NULL` porque o `instanceIdentifier` do `crypto_metadata` não corresponde a nenhum campo na tabela `mod_comercial_atendimento_whatsapp_instances`
2. O `instanceIdentifier` é um ID da Evolution API, não do nosso banco de dados
3. O campo `hub_company_id` é NOT NULL na tabela, então o INSERT falha quando o lookup retorna NULL

## Solução

**Adicionar os campos `instance_id` e `company_id` no node "Edit Fields" ANTES do node "Code - Prepare Conversation SQL".**

### Passos:

1. **Localize o node "Edit Fields"** no workflow n8n (deve estar antes do "Code - Prepare Conversation SQL")

2. **Adicione os seguintes campos:**

   **Campo 1: `instance_id`**
   - **Name**: `instance_id`
   - **Value**: `={{ $json.body.instance_id }}`
   - **Type**: `string`

   **Campo 2: `company_id`**
   - **Name**: `company_id`
   - **Value**: `={{ $json.body.data.company_id }}`
   - **Type**: `string`

3. **Verifique o caminho dos dados:**
   - Se o payload do webhook tiver uma estrutura diferente, ajuste os caminhos:
     - `instance_id` pode estar em `$json.body.instance_id` ou `$json.body.data.instance_id`
     - `company_id` pode estar em `$json.body.data.company_id` ou `$json.body.company_id`

4. **Teste o workflow:**
   - Execute o workflow e verifique se os campos estão sendo passados corretamente
   - O node "Code - Prepare Conversation SQL" deve encontrar esses campos e usá-los diretamente, sem depender do lookup

## Por que isso resolve?

- O código do "Code - Prepare Conversation SQL" busca primeiro os campos `instance_id` e `company_id` do node "Edit Fields"
- Se esses campos estiverem disponíveis, eles são usados diretamente no SQL, sem depender do lookup
- Isso garante que o `hub_company_id` sempre tenha um valor válido, evitando o erro de constraint

## Fallback Automático

Se os campos não forem encontrados no "Edit Fields", o código tentará:
1. Buscar do `$input.first()` (payload original)
2. Buscar do primeiro item do array
3. Fazer lookup usando o `instanceIdentifier` do `crypto_metadata`

Mas como o `instanceIdentifier` não corresponde a nenhum campo na tabela, o lookup falha. Por isso, é **essencial** adicionar os campos no "Edit Fields".

## Verificação

Após adicionar os campos, verifique:
1. O output do node "Edit Fields" deve conter `instance_id` e `company_id`
2. O output do node "Code - Prepare Conversation SQL" deve mostrar `_instance_id` e não deve ter `_error`
3. O SQL gerado deve usar valores literais para `instance_id` e `hub_company_id`, não subqueries



























