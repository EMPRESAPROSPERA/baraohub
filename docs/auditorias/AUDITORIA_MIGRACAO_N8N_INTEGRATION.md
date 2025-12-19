# 🔍 Auditoria - Migração N8N Integration

**Data:** 18/12/2025  
**Objetivo:** Verificar se a migração da tabela `mod_comercial_atendimento_integracao_configs` para `company_n8n_integrations` foi concluída com sucesso.

---

## ✅ Status Geral: **CONCLUÍDA**

---

## 📊 Estrutura da Nova Tabela

**Tabela:** `company_n8n_integrations`

**Colunas:**

- `id` (UUID, PK)
- `created_at` (TIMESTAMPTZ)
- `updated_at` (TIMESTAMPTZ)
- `n8n_url` (TEXT)
- `n8n_api_key` (TEXT)
- `workflow_id` (TEXT, nullable)
- `webhook_url` (TEXT)
- `is_active` (BOOLEAN)

**Observação:** A tabela não possui `company_id` porque as configurações N8N são globais (aplicadas a todas as empresas). Se no futuro for necessário suportar configurações por empresa, será necessário adicionar essa coluna.

---

## 🔒 Segurança (RLS)

✅ **RLS habilitado** na tabela `company_n8n_integrations`  
✅ **Políticas criadas** para SELECT, INSERT, UPDATE, DELETE

---

## 📁 Arquivos Atualizados

### ✅ Componentes React

1. **`src/modules/plataforma/configuracoes/_base/components/N8nIntegration.tsx`**
   - ✅ Atualizado para usar `company_n8n_integrations`
   - ✅ Campos diretos (`n8n_url`, `n8n_api_key`, `webhook_url`) ao invés de `config_data` JSONB

2. **`src/modules/plataforma/atendimento/_base/components/layout/AtendimentoLiveSidebar/components/InstanceSettingsDialog.tsx`**
   - ✅ Atualizado para usar `company_n8n_integrations`

### ✅ Serviços

3. **`src/modules/plataforma/atendimento/_base/services/n8nSetupService.ts`**
   - ✅ Atualizado para buscar de `company_n8n_integrations`
   - ✅ Usa campos diretos (`webhook_url`, `n8n_api_key`)

### ✅ Componentes Evolution Setup

4. **`src/modules/plataforma/atendimento/_base/components/evolution-setup/StepCreateInstance.tsx`**
   - ✅ Atualizado para usar `company_n8n_integrations`

5. **`src/modules/plataforma/atendimento/_base/components/evolution-setup/StepConnectInstance.tsx`**
   - ✅ Atualizado para usar `company_n8n_integrations`

6. **`src/modules/plataforma/atendimento/_base/components/evolution-setup/StepConfigureSettings.tsx`**
   - ✅ Atualizado para usar `company_n8n_integrations`

7. **`src/modules/plataforma/atendimento/_base/components/evolution-setup/StepConfigureWebhooks.tsx`**
   - ✅ Atualizado para usar `company_n8n_integrations`

8. **`src/modules/plataforma/atendimento/_base/components/evolution-setup/StepImportContacts.tsx`**
   - ✅ Atualizado para usar `company_n8n_integrations`

9. **`src/modules/plataforma/atendimento/_base/components/evolution-setup/StepImportMessages.tsx`**
   - ✅ Atualizado para usar `company_n8n_integrations`

10. **`src/modules/plataforma/atendimento/_base/components/evolution-setup/EvolutionN8nSetup.tsx`**
    - ✅ Atualizado para usar `company_n8n_integrations`

### ✅ Helpers

11. **`src/core/helpers/getCompanyN8nIntegration.ts`**
    - ✅ Novo helper criado para buscar configurações N8N

### ✅ Configurações

12. **`src/modules/plataforma/integracoes/nicho/madereira/config/settings.config.tsx`**
    - ✅ Atualizado para usar `company_n8n_integrations`

---

## 🔍 Verificações Realizadas

### ✅ Referências ao N8N

- ✅ Nenhuma referência encontrada a `mod_comercial_atendimento_integracao_configs` com `integration_type = 'n8n'` no código fonte
- ✅ Todas as referências N8N agora apontam para `company_n8n_integrations`
- ✅ Nenhuma referência encontrada a `config_data.webhookUrl` ou `config_data.apiKey` relacionada ao N8N

### ⚠️ Referências a `config_data` (NÃO relacionadas ao N8N)

As seguintes referências a `config_data` foram encontradas, mas **não são relacionadas ao N8N**:

1. **`src/modules/plataforma/atendimento/_base/services/n8nSetupService.ts` (linhas 573-581)**
   - Usa `evolutionConfig.config_data` para Evolution API (não N8N)
   - ✅ **Não requer alteração**

2. **`src/modules/plataforma/configuracoes/_base/components/EvolutionApiIntegration.tsx` (linhas 24-26)**
   - Usa `config.config_data` para Evolution API (não N8N)
   - ✅ **Não requer alteração**

### 📊 Estado da Tabela Antiga

A tabela `mod_comercial_atendimento_integracao_configs` ainda existe e contém:

- `integration_type = 'n8n'`: 1 registro
- `integration_type = 'n8n_webhook'`: 1 registro  
- `integration_type = 'evolution_api'`: 2 registros

**Recomendação:** Os registros antigos de N8N podem ser migrados ou removidos manualmente se não forem mais necessários. Os registros de `evolution_api` devem ser mantidos.

---

## ✅ Conclusão

A migração da configuração N8N de `mod_comercial_atendimento_integracao_configs` para `company_n8n_integrations` foi **concluída com sucesso**.

Todos os arquivos relevantes foram atualizados para usar a nova tabela com campos diretos ao invés de JSONB. A tabela possui RLS habilitado e políticas de segurança apropriadas.

---

## 📝 Notas

- A tabela `company_n8n_integrations` não possui `company_id` porque as configurações são globais
- A tabela antiga `mod_comercial_atendimento_integracao_configs` ainda pode conter registros legados que podem ser limpos manualmente se necessário
- As referências a `config_data` encontradas no código são todas relacionadas a Evolution API, não N8N
