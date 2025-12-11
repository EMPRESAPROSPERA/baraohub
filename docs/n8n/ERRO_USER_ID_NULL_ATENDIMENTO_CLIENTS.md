# 🚨 Erro: `user_id` NULL em `mod_comercial_atendimento_clients`

## ❌ Erro Encontrado

```text
null value in column "user_id" of relation "mod_comercial_atendimento_clients" violates not-null constraint
```

**Failing row contains:**

- `id`: `746ae397-9a6f-4ad0-8f27-65b76ed3c84a`
- `user_id`: `null` ❌ (OBRIGATÓRIO)
- `name`: `Sabrina - Usilins Usinagem e Ferramentaria`
- `phone`: `551533163770`
- `hub_company_id`: `null` (pode ser outro problema)
- `import_source`: `whatsapp_import`

---

## 🔍 Causa do Problema

A tabela `mod_comercial_atendimento_clients` tem a coluna `user_id` como **NOT NULL**, mas algum código (trigger, função ou código n8n) está tentando inserir um cliente sem fornecer o `user_id`.

**✅ PROBLEMA IDENTIFICADO E CORRIGIDO:**

Há um **TRIGGER no banco de dados** chamado `trg_auto_link_whatsapp_on_conversation_insert` que executa a função `trg_auto_link_whatsapp_conversation()` **automaticamente quando uma conversa é criada**.

Esta função tenta criar clientes automaticamente, mas estava usando:

```sql
v_user_id := COALESCE(NEW.assigned_to, auth.uid());
```

O problema é que:

1. `NEW.assigned_to` é NULL (não atribuímos ninguém na importação)
2. `auth.uid()` retorna NULL quando executado via n8n (sem contexto de autenticação)

Então `v_user_id` ficava NULL e o INSERT falhava.

**✅ SOLUÇÃO APLICADA:**

Foi criada uma migration (`20251210000000_fix_trigger_user_id_null_clients.sql`) que:

1. Cria uma função auxiliar `get_user_id_for_client_creation()` que busca `user_id` de múltiplas fontes:
   - `assigned_to` da conversa
   - `metadata` da conversa (campos: `user_id`, `created_by`, `import_user_id`)
   - `auth.uid()` (contexto de autenticação)
   - Primeiro usuário ativo da empresa (`hub_company_id`)
   - Qualquer usuário ativo do sistema (fallback)
2. Corrige a função do trigger para usar essa nova função auxiliar
3. Adiciona `hub_company_id` no INSERT de clientes (estava faltando)
4. Se não encontrar `user_id`, emite um WARNING mas não quebra o fluxo

**A migration já foi aplicada no banco!** ✅

**Colunas Obrigatórias na Tabela:**

- ✅ `user_id` (UUID, NOT NULL) - **OBRIGATÓRIO**
- ✅ `hub_company_id` (UUID, NOT NULL) - **OBRIGATÓRIO**
- ✅ `name` (TEXT, NOT NULL) - **OBRIGATÓRIO**
- ✅ `phone` (TEXT, NOT NULL) - **OBRIGATÓRIO**

---

## ✅ Solução

**✅ CORREÇÃO JÁ APLICADA NO BANCO!**

A migration foi aplicada e o trigger agora busca `user_id` corretamente. No entanto, para garantir que funcione perfeitamente, você pode:

### Opção 1: Adicionar `user_id` no Metadata da Conversa (Opcional, mas Recomendado)

Para garantir que o trigger encontre o `user_id` corretamente, você pode adicionar `user_id` no **metadata** da conversa. Modifique o node **"prepare_conversation SQL"** para incluir `user_id` no metadata:

```javascript
// No node "prepare_conversation SQL", modifique a parte do metadata:
const finalMetadata = {
  ...(m.metadata || {}),
  crypto_metadata: m.crypto_metadata || {},
  import_source: 'n8n_batch',
  conversation_source: 'whatsapp',
  wa_remote_jid: remoteJid,
  wa_instance_id: instanceId,
  // ✅ ADICIONE ESTA LINHA:
  import_user_id: editFields.user_id || null  // Se tiver user_id no Edit Fields
};
```

**Alternativa:** Se você tiver `user_id` no webhook, adicione no node **"Edit Fields"**:

- **Name:** `user_id`
- **Value:** `={{ $json.body.data.user_id }}`
- **Type:** `string`

E depois use no metadata conforme mostrado acima.

### Opção 2: Buscar `user_id` do Webhook ou Contexto

Se o `user_id` não estiver disponível no webhook, você pode:

1. **Buscar do contexto da requisição** (se disponível)
2. **Usar um `user_id` padrão** para importações automáticas (não recomendado para produção)
3. **Criar uma função no banco** que busca o `user_id` baseado em `hub_company_id` ou outro critério

### Opção 3: Corrigir Código n8n que Cria Clientes

Se você tem um node **"Code - Prepare Client SQL"** ou similar, certifique-se de que ele inclui `user_id`:

```javascript
// ✅ CORREÇÃO: Buscar user_id de múltiplas fontes
let userId = null;

// Tentativa 1: Buscar do node "Edit Fields"
try {
  const editFieldsNode = $('Edit Fields');
  if (editFieldsNode) {
    const editFieldsData = editFieldsNode.item?.json 
      || editFieldsNode.items?.[0]?.json 
      || editFieldsNode.json 
      || null;
    
    if (editFieldsData) {
      userId = userId || editFieldsData.user_id || null;
    }
  }
} catch (e) {
  // Silencioso
}

// Tentativa 2: Buscar do $input (dados originais do webhook)
if (!userId) {
  try {
    const inputFirst = $input.first();
    if (inputFirst?.json) {
      userId = userId || inputFirst.json.user_id 
        || inputFirst.json.body?.user_id 
        || inputFirst.json.body?.data?.user_id 
        || null;
    }
  } catch (e) {
    // Silencioso
  }
}

// Tentativa 3: Buscar dos items atuais
if (!userId && items && items.length > 0) {
  const firstItem = items[0]?.json;
  if (firstItem) {
    userId = userId || firstItem.user_id || null;
  }
}

// ⚠️ VALIDAÇÃO: Se não encontrou user_id, retornar erro
if (!userId) {
  return [{
    json: {
      _error: 'user_id é obrigatório mas não foi encontrado. Adicione o campo "user_id" no node "Edit Fields" com valor ={{ $json.body.data.user_id }}',
      _debug: {
        userId: 'não encontrado',
        message: 'O campo user_id deve ser adicionado no node "Edit Fields" para que os clientes sejam criados corretamente'
      }
    }
  }];
}

// ✅ Usar userId no SQL
const sql = `
INSERT INTO mod_comercial_atendimento_clients (
  user_id,           -- ✅ OBRIGATÓRIO
  hub_company_id,    -- ✅ OBRIGATÓRIO
  name,
  phone,
  import_source,
  is_global,
  effective_scope,
  created_at,
  updated_at
)
VALUES (
  ${literal(userId)},        -- ✅ user_id obrigatório
  ${literal(companyId)},     -- ✅ hub_company_id obrigatório
  ${literal(contactName)},
  ${literal(contactPhone)},
  'whatsapp_import',
  true,
  'global',
  NOW(),
  NOW()
)
ON CONFLICT (phone, hub_company_id)  -- Ajuste conforme sua constraint única
DO UPDATE SET
  name = EXCLUDED.name,
  updated_at = NOW()
RETURNING id, user_id, name, phone;
`.trim();
```

---

## 📋 Checklist de Verificação

Antes de executar o workflow, verifique:

- [ ] ✅ O campo `user_id` está no node **"Edit Fields"**?
- [ ] ✅ O campo `company_id` (ou `hub_company_id`) está no node **"Edit Fields"**?
- [ ] ✅ O webhook está enviando `user_id` no payload?
- [ ] ✅ O código que gera SQL para `mod_comercial_atendimento_clients` inclui `user_id`?

---

## 🔍 Como Verificar se Funcionou

1. Execute o workflow
2. Verifique os logs do node que cria clientes
3. Se aparecer `_error: null` → ✅ Funcionou!
4. Se aparecer `_error: 'user_id é obrigatório...'` → ❌ Verifique se o campo está no "Edit Fields"

---

## 📝 Estrutura da Tabela `mod_comercial_atendimento_clients`

| Coluna | Tipo | Nullable | Descrição |
|--------|------|----------|-----------|
| `id` | `uuid` | NO | ID único |
| `user_id` | `uuid` | **NO** | **OBRIGATÓRIO** - FK para `auth.users.id` |
| `hub_company_id` | `uuid` | **NO** | **OBRIGATÓRIO** - FK para `core_hub_companies.id` |
| `name` | `text` | **NO** | **OBRIGATÓRIO** - Nome do cliente |
| `phone` | `text` | **NO** | **OBRIGATÓRIO** - Telefone do cliente |
| `email` | `text` | YES | Email |
| `document` | `text` | YES | Documento (CPF/CNPJ) |
| `address` | `text` | YES | Endereço |
| `whatsapp_contact_id` | `uuid` | YES | FK para contato WhatsApp |
| `import_source` | `text` | YES | Fonte da importação |
| `is_global` | `boolean` | YES | Se é global |
| `effective_scope` | `hub_tenant_scope` | YES | Escopo efetivo |
| `scope_set_id` | `uuid` | YES | FK para scope set |
| `metadata` | `jsonb` | YES | Metadados |
| `created_at` | `timestamptz` | YES | Data de criação |
| `updated_at` | `timestamptz` | YES | Data de atualização |

---

## ⚠️ Notas Importantes

1. **`user_id` é obrigatório** - Não pode ser NULL
2. **`hub_company_id` é obrigatório** - Não pode ser NULL
3. **Para importações automáticas**, você pode usar um `user_id` de sistema ou buscar do contexto da requisição
4. **Se não tiver `user_id` disponível**, considere criar uma função no banco que busca automaticamente baseado em outros critérios
5. **O erro pode vir de um TRIGGER no banco** - Mesmo que seu workflow não crie clientes, um trigger pode estar criando automaticamente quando você cria conversas

## ✅ Status da Correção

**✅ TRIGGERS E FUNÇÕES CORRIGIDOS!**

### Correção 1: `user_id` NULL ✅

O trigger `trg_auto_link_whatsapp_on_conversation_insert` foi corrigido e agora:

1. ✅ Busca `user_id` de múltiplas fontes automaticamente
2. ✅ Não quebra o fluxo se não encontrar `user_id` (emite WARNING)

**Migration aplicada:** `20251210000000_fix_trigger_user_id_null_clients.sql`

### Correção 2: `hub_company_id` NULL ✅

A função `sync_whatsapp_contact_to_client` e o trigger foram corrigidos e agora:

1. ✅ Função `sync_whatsapp_contact_to_client` aceita `hub_company_id` como parâmetro
2. ✅ Busca `hub_company_id` de múltiplas fontes (conversa, contato, usuário)
3. ✅ Inclui `hub_company_id` no INSERT de clientes
4. ✅ Trigger passa `hub_company_id` para a função `sync_whatsapp_contact_to_client`
5. ✅ Valida `hub_company_id` antes de inserir (emite WARNING se não encontrar)

**Migration aplicada:** `fix_sync_whatsapp_contact_hub_company_id`

Para verificar se a correção está ativa, execute no banco:

```sql
-- Verificar se a função auxiliar existe
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_name = 'get_user_id_for_client_creation';

-- Verificar a versão atualizada do trigger
SELECT pg_get_functiondef(oid) 
FROM pg_proc 
WHERE proname = 'trg_auto_link_whatsapp_conversation';
```

---

## 🚨 Erro Adicional 1: `column p.hub_company_id does not exist`

### ❌ Erro Encontrado (Adicional)

```text
relation "core_hub_user_companies" does not exist
```

ou

```text
column p.hub_company_id does not exist
```

### 🔍 Causa Raiz do Erro Adicional

A função `get_user_id_for_client_creation()` estava tentando buscar usuários da empresa usando:

```sql
-- ❌ ERRADO: core_profiles não tem hub_company_id
WHERE p.hub_company_id = p_hub_company_id
```

ou

```sql
-- ❌ ERRADO: core_hub_user_companies usa company_id, não hub_company_id
WHERE huc.hub_company_id = p_hub_company_id
```

**Problema:** A tabela `core_profiles` **não possui** a coluna `hub_company_id`. A associação entre usuários e empresas é feita através da tabela `core_hub_user_companies`, que usa `company_id` (não `hub_company_id`).

### ✅ Solução Aplicada

Foi criada uma migration (`20251210130000_fix_core_hub_user_companies_column_reference.sql`) que corrige a função para usar a tabela correta:

```sql
-- ✅ CORRETO: Usar core_hub_user_companies com company_id
SELECT u.id INTO v_user_id
FROM auth.users u
INNER JOIN core_profiles p ON p.user_id = u.id
INNER JOIN core_hub_user_companies huc ON huc.user_id = u.id
WHERE huc.company_id = p_hub_company_id  -- ✅ CORRIGIDO
  AND p.is_active = TRUE
  AND u.email_confirmed_at IS NOT NULL
  AND u.deleted_at IS NULL
ORDER BY u.created_at ASC
LIMIT 1;
```

**Status:** ✅ Migration aplicada com sucesso no banco de dados.

---

## 🚨 Erro Adicional 2: `column "hub_company_id" does not exist` em `sync_whatsapp_contact_to_client`

### ❌ Erro Encontrado

```text
column "hub_company_id" does not exist
CONTEXT: PL/pgSQL function sync_whatsapp_contact_to_client(uuid,uuid,uuid) line 31 at assignment
```

### 🔍 Causa Raiz

A função `sync_whatsapp_contact_to_client()` estava tentando buscar `hub_company_id` de `core_hub_user_companies`:

```sql
-- ❌ ERRADO: core_hub_user_companies não tem hub_company_id
(SELECT hub_company_id 
 FROM core_hub_user_companies 
 WHERE user_id = v_user_id)
```

Mas a tabela `core_hub_user_companies` usa `company_id` (não `hub_company_id`).

### ✅ Solução Aplicada

**Migration:** `fix_sync_whatsapp_contact_hub_company_id_column`

A função foi corrigida para usar `company_id`:

```sql
-- ✅ CORRIGIDO: Usar company_id
(SELECT company_id 
 FROM core_hub_user_companies 
 WHERE user_id = v_user_id)
```

**Status:** ✅ **CORRIGIDO** - Migration aplicada

---

## 🔗 Referências

- Documentação de colunas: `docs/n8n/COLUNAS_TABELA_CONVERSATIONS.md`
- Erro similar (`assigned_to`): `docs/n8n/ERRO_ASSIGNED_TO_FKEY.md`
- Correção de `hub_company_id`: `docs/n8n/SOLUCAO_HUB_COMPANY_ID_NULL.md`
