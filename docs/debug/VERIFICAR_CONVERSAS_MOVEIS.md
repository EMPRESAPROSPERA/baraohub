# 🔍 Verificação: Conversas Barão dos Móveis

**Data:** 2025-12-21  
**Problema:** Ao selecionar "Barão dos Móveis", não aparecem conversas no atendimento.

## 📋 Queries SQL para Verificação

### 1. Verificar ID da empresa "Barão dos Móveis"

```sql
SELECT 
  id,
  code,
  trade_name,
  legal_name
FROM core_hub_companies
WHERE code = 'MOVEIS' OR trade_name ILIKE '%móveis%';
```

### 2. Verificar conversas e seus hub_company_id

```sql
SELECT 
  COUNT(*) as total_conversas,
  hub_company_id,
  COUNT(*) FILTER (WHERE hub_company_id IS NULL) as sem_empresa
FROM mod_comercial_atendimento_chat_conversations
GROUP BY hub_company_id
ORDER BY total_conversas DESC;
```

### 3. Verificar conversas da empresa "Barão dos Móveis"

```sql
-- Substituir {COMPANY_ID} pelo ID encontrado na query 1
SELECT 
  id,
  contact_name,
  contact_phone,
  status,
  hub_company_id,
  created_at,
  last_message_at
FROM mod_comercial_atendimento_chat_conversations
WHERE hub_company_id = (
  SELECT id FROM core_hub_companies WHERE code = 'MOVEIS'
)
ORDER BY last_message_at DESC
LIMIT 10;
```

### 4. Verificar se há conversas sem hub_company_id

```sql
SELECT 
  COUNT(*) as total_sem_empresa,
  COUNT(DISTINCT contact_phone) as contatos_unicos
FROM mod_comercial_atendimento_chat_conversations
WHERE hub_company_id IS NULL;
```

### 5. Verificar distribuição de conversas por empresa

```sql
SELECT 
  c.code,
  c.trade_name,
  COUNT(conv.id) as total_conversas
FROM core_hub_companies c
LEFT JOIN mod_comercial_atendimento_chat_conversations conv 
  ON conv.hub_company_id = c.id
GROUP BY c.id, c.code, c.trade_name
ORDER BY total_conversas DESC;
```

## 🔧 Possíveis Problemas

1. **Conversas sem hub_company_id**: Se houver conversas com `hub_company_id = NULL`, elas não aparecerão para nenhuma empresa.

2. **ID incorreto**: O ID usado no código pode não corresponder ao ID real da empresa no banco.

3. **Migração incompleta**: As conversas podem ter sido criadas antes da migração para `hub_company_id` e não foram atualizadas.

## ✅ Solução

Se encontrar conversas sem `hub_company_id` ou com ID incorreto, executar:

```sql
-- Atualizar conversas sem empresa (CUIDADO: verificar antes de executar!)
UPDATE mod_comercial_atendimento_chat_conversations
SET hub_company_id = (
  SELECT id FROM core_hub_companies WHERE code = 'MOVEIS'
)
WHERE hub_company_id IS NULL
  AND EXISTS (
    -- Adicionar condições para identificar conversas da empresa correta
    -- Exemplo: verificar por instance_id ou outros campos
    SELECT 1 FROM mod_comercial_atendimento_whatsapp_instances
    WHERE hub_company_id = (SELECT id FROM core_hub_companies WHERE code = 'MOVEIS')
  );
```











