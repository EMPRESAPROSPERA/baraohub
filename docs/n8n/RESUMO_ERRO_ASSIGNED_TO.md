# 🔴 RESUMO: Erro `assigned_to_fkey`

## ❌ Erro

```
insert or update on table "mod_comercial_atendimento_chat_conversations" 
violates foreign key constraint "mod_comercial_atendimento_chat_conversations_assigned_to_fkey"
Key (assigned_to)=(ca5a72d0-55af-4367-bb99-255b2c43c580) is not present in table "core_profiles"
```

## ✅ Solução Rápida

O código do node **"Code - Prepare Conversation SQL"** **JÁ ESTÁ CORRETO** e **NÃO** inclui `assigned_to`.

**O problema está em outro lugar do workflow!**

### 🔍 Como Encontrar o Problema

1. **Verifique o output do node "Code - Prepare Conversation SQL"**
   - Abra o node no n8n
   - Execute o workflow
   - Veja o output do node
   - Procure por `assigned_to` no SQL gerado
   - Se encontrar `assigned_to`, o problema está neste node

2. **Verifique outros nodes que modificam o SQL**
   - Procure por nodes entre "Code - Prepare Conversation SQL" e "Postgres - Upsert Conversation"
   - Verifique se há algum node "Set", "Code" ou "Edit Fields" que adicione `assigned_to`
   - Verifique se há algum node que modifique o campo `sql_conversation`

3. **Verifique o node "Edit Fields"**
   - Abra o node "Edit Fields"
   - Veja se há um campo `assigned_to`
   - Se houver, **REMOVA** ou defina como `NULL`

4. **Verifique o webhook payload**
   - Veja se o webhook está enviando `assigned_to`
   - Se sim, ignore esse campo no código

### ✅ Código Correto (Já está assim)

O código do node **"Code - Prepare Conversation SQL"** **NÃO** deve incluir `assigned_to`:

```sql
INSERT INTO mod_comercial_atendimento_chat_conversations (
  whatsapp_id,
  instance_id,
  hub_company_id,
  contact_name,
  contact_phone,
  status,
  last_message,
  last_message_at,
  unread_count,
  metadata,
  created_at,
  updated_at
)
VALUES (...)
```

**⚠️ NÃO inclua `assigned_to` no INSERT!**

### 🎯 Ação Imediata

1. ✅ **Verifique o output do node "Code - Prepare Conversation SQL"**
2. ✅ **Procure por `assigned_to` no SQL gerado**
3. ✅ **Se encontrar, verifique qual node está adicionando**
4. ✅ **Remova `assigned_to` do SQL ou defina como `NULL`**

### 📋 Documentação Completa

- 📄 **Erro detalhado:** `docs/n8n/ERRO_ASSIGNED_TO_FKEY.md`
- 📄 **Colunas da tabela:** `docs/n8n/COLUNAS_TABELA_CONVERSATIONS.md`
- 📄 **Passo a passo:** `docs/n8n/PASSO_A_PASSO_COPIAR_COLAR.md`



























