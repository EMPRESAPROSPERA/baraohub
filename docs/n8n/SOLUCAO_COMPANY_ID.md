# Solução para company_id não encontrado

## Problema
O `company_id` não estava sendo encontrado porque não estava sendo passado através dos nodes intermediários do workflow n8n.

## Solução Implementada

O código agora tenta buscar `instance_id` e `company_id` de múltiplas fontes:

1. **$input.first()** - Dados originais do webhook
2. **Node "Edit Fields"** - Dados extraídos do payload
3. **Node "Code"** - Dados preservados durante o processamento
4. **Items de entrada** - Dados que podem ter sido preservados

### Fallback Inteligente

Se `company_id` não for encontrado diretamente, o código faz **lookup automático** na tabela de instâncias:

```sql
SELECT hub_company_id 
FROM mod_comercial_atendimento_whatsapp_instances 
WHERE instance_key = '...' OR instance_name = '...' 
LIMIT 1
```

Isso usa o `instanceIdentifier` que está disponível no `crypto_metadata` de cada mensagem.

## Como Funciona

1. Tenta buscar `company_id` do node "Edit Fields" ou outras fontes
2. Se não encontrar, usa o `instanceIdentifier` do `crypto_metadata`
3. Faz lookup na tabela `mod_comercial_atendimento_whatsapp_instances`
4. Obtém o `hub_company_id` da instância correspondente
5. Usa esse valor no INSERT SQL

## Verificação

Para garantir que funcione, verifique:

1. ✅ A tabela `mod_comercial_atendimento_whatsapp_instances` tem o campo `hub_company_id`
2. ✅ As instâncias têm `hub_company_id` preenchido
3. ✅ O `instanceIdentifier` no `crypto_metadata` corresponde ao `instance_key` ou `instance_name` na tabela

## Logs de Debug

O código agora inclui logs detalhados:
- `🔍` - Mostra onde está tentando buscar os valores
- `📊 RESULTADO FINAL` - Mostra o que foi encontrado
- `❌` - Mostra erros quando não encontra

Verifique os logs do console no n8n para ver o que está acontecendo.



























