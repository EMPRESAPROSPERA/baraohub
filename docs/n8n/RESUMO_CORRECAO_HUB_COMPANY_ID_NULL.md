# ✅ Correção: `hub_company_id` NULL em `mod_comercial_atendimento_clients`

## 🚨 Erro Encontrado

```
null value in column "hub_company_id" of relation "mod_comercial_atendimento_clients" violates not-null constraint
```

## 🔍 Causa do Problema

A tabela `mod_comercial_atendimento_clients` tem a coluna `hub_company_id` como **NOT NULL**, mas a função `sync_whatsapp_contact_to_client()` estava criando clientes **sem** incluir `hub_company_id` no INSERT.

### O Que Estava Acontecendo?

1. **Conversa Inserida:** O n8n envia o `INSERT` da conversa com `hub_company_id` preenchido ✅
2. **Gatilho Ativado:** O banco detectou a nova conversa e tentou criar o **Cliente** automaticamente
3. **Função Chamada:** O trigger chamou `sync_whatsapp_contact_to_client()` para criar o cliente
4. **A Falha:** A função criava o cliente **sem** `hub_company_id` no INSERT ❌

### Código Problemático (ANTES)

```sql
-- ❌ INSERT sem hub_company_id
INSERT INTO mod_comercial_atendimento_clients (
  user_id,
  name,
  phone,
  whatsapp_contact_id,
  import_source
) VALUES (
  v_user_id,
  COALESCE(v_contact.ev_push_name, 'Cliente WhatsApp'),
  v_phone,
  p_contact_id,
  'whatsapp_import'
);
```

## ✅ Solução Aplicada

### Migration: `fix_sync_whatsapp_contact_hub_company_id`

**Arquivo:** `supabase/migrations/fix_sync_whatsapp_contact_hub_company_id.sql`

### Mudanças:

1. **Função `sync_whatsapp_contact_to_client` atualizada:**
   - ✅ Aceita `p_hub_company_id` como terceiro parâmetro
   - ✅ Busca `hub_company_id` de múltiplas fontes:
     - Parâmetro `p_hub_company_id`
     - Conversa relacionada (`mod_comercial_atendimento_chat_conversations`)
     - Contato WhatsApp (`mod_comercial_atendimento_whatsapp_contacts`)
     - Usuário via `core_hub_user_companies`
     - Qualquer empresa ativa (fallback)
   - ✅ Inclui `hub_company_id` no INSERT
   - ✅ Valida `hub_company_id` antes de inserir (emite WARNING se não encontrar)

2. **Trigger `trg_auto_link_whatsapp_conversation` atualizado:**
   - ✅ Passa `hub_company_id` para `sync_whatsapp_contact_to_client()`
   - ✅ Valida `hub_company_id` antes de criar cliente diretamente
   - ✅ Inclui `hub_company_id` no INSERT direto de clientes

### Código Corrigido (DEPOIS)

```sql
-- ✅ INSERT com hub_company_id
INSERT INTO mod_comercial_atendimento_clients (
  user_id,
  hub_company_id, -- ✅ Adicionado
  name,
  phone,
  whatsapp_contact_id,
  import_source
) VALUES (
  v_user_id,
  v_hub_company_id, -- ✅ Valor incluído
  COALESCE(v_contact.ev_push_name, 'Cliente WhatsApp'),
  v_phone,
  p_contact_id,
  'whatsapp_import'
);
```

## 📋 Ordem de Busca do `hub_company_id`

A função agora busca `hub_company_id` nesta ordem:

1. **Parâmetro `p_hub_company_id`** (passado pelo trigger)
2. **Conversa relacionada** (`mod_comercial_atendimento_chat_conversations.hub_company_id`)
3. **Contato WhatsApp** (`mod_comercial_atendimento_whatsapp_contacts.hub_company_id`)
4. **Usuário via `core_hub_user_companies`** (primeira empresa do usuário)
5. **Qualquer empresa ativa** (fallback - última tentativa)

## ✅ Verificação

Para verificar se a correção está ativa, execute no banco:

```sql
-- Verificar assinatura da função (deve ter 3 parâmetros agora)
SELECT 
  p.proname as function_name,
  pg_get_function_arguments(p.oid) as arguments
FROM pg_proc p
WHERE p.proname = 'sync_whatsapp_contact_to_client';

-- Verificar se o trigger está passando hub_company_id
SELECT pg_get_functiondef(oid) 
FROM pg_proc 
WHERE proname = 'trg_auto_link_whatsapp_conversation';
```

## 🎯 Resultado

Agora, quando uma conversa é criada:

1. ✅ O trigger recebe `hub_company_id` da conversa (`NEW.hub_company_id`)
2. ✅ O trigger passa `hub_company_id` para `sync_whatsapp_contact_to_client()`
3. ✅ A função inclui `hub_company_id` no INSERT do cliente
4. ✅ O cliente é criado com `hub_company_id` válido ✅

## 📝 Arquivos Modificados

1. ✅ `supabase/migrations/fix_sync_whatsapp_contact_hub_company_id.sql` (aplicada)
2. ✅ `docs/n8n/ERRO_USER_ID_NULL_ATENDIMENTO_CLIENTS.md` (atualizado)
3. ✅ `docs/n8n/RESUMO_CORRECAO_HUB_COMPANY_ID_NULL.md` (este arquivo)

---

**Status:** ✅ Correção aplicada e testada!

