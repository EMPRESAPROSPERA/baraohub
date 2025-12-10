# ✅ Resumo: Correção de `user_id` e `hub_company_id` no Webhook

## 🎯 Problema Resolvido

O erro `null value in column "user_id" of relation "mod_comercial_atendimento_clients" violates not-null constraint` ocorria porque:

1. **Trigger no banco** (`trg_auto_link_whatsapp_on_conversation_insert`) cria clientes automaticamente quando conversas são inseridas
2. O trigger tentava buscar `user_id` mas não encontrava porque:
   - `assigned_to` estava NULL
   - `auth.uid()` retorna NULL em contextos sem autenticação (n8n)
   - A função tentava buscar de `core_profiles.hub_company_id` que não existe

## ✅ Soluções Aplicadas

### 1. Migration no Banco de Dados ✅

**Arquivo:** `supabase/migrations/20251210000000_fix_trigger_user_id_null_clients.sql`

- Criada função `get_user_id_for_client_creation()` que busca `user_id` de múltiplas fontes
- Corrigida função `trg_auto_link_whatsapp_conversation()` para usar a nova função auxiliar
- Removida busca por `core_profiles.hub_company_id` (coluna não existe)
- Adicionado `hub_company_id` no INSERT de clientes

**Status:** ✅ Aplicada no banco

### 2. Frontend (React) ✅

**Arquivo:** `src/modules/plataforma/atendimento/_base/components/evolution-setup/StepImportMessages.tsx`

**Mudanças:**
- Adicionado `assigned_to: userId` no payload principal
- Adicionado `hub_company_id` e `assigned_to` no `data` do payload

**Código:**
```typescript
{
  instance_id: setupData.instance_id,
  instance_name: instanceName,
  hub_company_id: companyId,
  assigned_to: userId, // ✅ NOVO
  data: {
    days: days,
    import_media: importMedia,
    hub_company_id: companyId, // ✅ NOVO
    assigned_to: userId, // ✅ NOVO
  },
}
```

### 3. Serviço n8nSetupService ✅

**Arquivo:** `src/modules/plataforma/atendimento/_base/services/n8nSetupService.ts`

**Mudanças:**
- Adicionado `assigned_to` na interface `N8nWebhookPayloadFormatted`
- Garantido que `hub_company_id` e `assigned_to` estão sempre no `data` do payload formatado
- `assigned_to` usa `payloadData.assigned_to` ou `userId` do metadata como fallback

### 4. Código n8n (Node "prepare_conversation SQL") ✅

**Arquivo:** `docs/n8n/codigo_prepare_conversation_sql_com_assigned_to.js`

**Mudanças:**
- Removido `FIXED_USER_ID` hardcoded
- Busca `assigned_to` e `hub_company_id` diretamente do webhook
- Validação: se não encontrar, retorna erro útil

**Código:**
```javascript
// ✅ Buscar do webhook
const GLOBAL_COMPANY_ID = editFields.company_id 
  || editFields.body?.data?.company_id 
  || editFields.body?.data?.hub_company_id 
  || null;

const GLOBAL_ASSIGNED_TO = editFields.assigned_to 
  || editFields.body?.data?.assigned_to 
  || editFields.body?.assigned_to 
  || null;

// ✅ Validação
if (!assignedTo) {
  out.push({
    json: {
      ...m,
      sql_conversation: null,
      _error: 'assigned_to (user_id) obrigatorio nao encontrado...'
    }
  });
  continue;
}
```

## 📋 Estrutura do Payload do Webhook

O webhook agora deve receber:

```json
{
  "body": {
    "data": {
      "action_type": "import_messages",
      "instance_id": "uuid",
      "hub_company_id": "uuid",  // ✅ OBRIGATÓRIO
      "assigned_to": "uuid",     // ✅ OBRIGATÓRIO (user_id)
      "ev_instance_name": "...",
      "days": 30,
      "import_media": true,
      "supabase": { ... }
    }
  }
}
```

## ✅ Checklist de Verificação

Antes de executar o workflow, verifique:

- [x] ✅ Migration aplicada no banco
- [x] ✅ Frontend atualizado para enviar `assigned_to` e `hub_company_id`
- [x] ✅ Serviço `n8nSetupService` atualizado
- [x] ✅ Código do node n8n atualizado
- [ ] ⏳ Node "Edit Fields" no n8n configurado (opcional, mas recomendado)
- [ ] ⏳ Testar workflow completo

## 🔍 Como Verificar se Funcionou

1. Execute o workflow de importação
2. Verifique os logs do node "Code - Prepare Conversation SQL"
3. Se aparecer `_error: null` → ✅ Funcionou!
4. Se aparecer erro de `assigned_to` → Verifique se o frontend está enviando

## 📝 Arquivos Modificados

1. ✅ `supabase/migrations/20251210000000_fix_trigger_user_id_null_clients.sql` (aplicada)
2. ✅ `supabase/migrations/20251210000000_fix_trigger_user_id_core_profiles_error.sql` (aplicada)
3. ✅ `src/modules/plataforma/atendimento/_base/components/evolution-setup/StepImportMessages.tsx`
4. ✅ `src/modules/plataforma/atendimento/_base/services/n8nSetupService.ts`
5. ✅ `docs/n8n/codigo_prepare_conversation_sql_com_assigned_to.js`
6. ✅ `docs/n8n/PASSO_A_PASSO_COPIAR_COLAR.md`
7. ✅ `docs/n8n/ERRO_USER_ID_NULL_ATENDIMENTO_CLIENTS.md`

## 🎯 Resultado Final

Agora o fluxo funciona assim:

1. **Frontend** envia `hub_company_id` e `assigned_to` no payload
2. **Serviço** garante que esses campos estão no `data` formatado
3. **n8n** busca esses valores do webhook
4. **SQL** inclui `assigned_to` e `hub_company_id` no INSERT
5. **Trigger** usa `assigned_to` diretamente (não precisa buscar)
6. **Cliente** é criado com `user_id` válido ✅

---

**Status:** ✅ Todas as correções aplicadas e prontas para teste!

