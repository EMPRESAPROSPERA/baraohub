# ✅ CORREÇÕES APLICADAS NOS INSTALADORES - BARON-UNI-NEXUS

**Data:** 2025-01-XX  
**Projeto:** baron-uni-nexus  
**Status:** ✅ Correções aplicadas

---

## 📋 RESUMO DAS CORREÇÕES APLICADAS

Este documento lista todas as correções aplicadas nas migrations dos módulos comerciais deste projeto, seguindo o padrão documentado em `src/core/docs/guides/CORRECOES_INSTALADORES.md`.

---

## 1️⃣ CORREÇÃO: UUID INVÁLIDO EM SEEDS

### ✅ **Arquivo Corrigido:** `src/modules/comercial/crm/database/migrations/004_crm_seeds.sql`

**Problema Original:**
```sql
COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::UUID)
```

**Correção Aplicada:**
```sql
DO $$
DECLARE
  current_user_id UUID := auth.uid();
BEGIN
  -- Se não houver usuário autenticado, buscar primeiro admin
  IF current_user_id IS NULL THEN
    SELECT id INTO current_user_id
    FROM core_profiles
    WHERE role IN ('admin', 'superadmin')
    ORDER BY created_at
    LIMIT 1;
    
    IF current_user_id IS NULL THEN
      RAISE EXCEPTION 'Nenhum usuário admin encontrado. Crie um admin primeiro ou execute esta migration com um usuário logado.';
    END IF;
  END IF;
  
  -- Inserir funil padrão usando current_user_id válido
  INSERT INTO mod_comercial_crm_funnels (...)
  VALUES (..., current_user_id, ...);
END $$;
```

**Status:** ✅ Corrigido

---

## 2️⃣ CORREÇÃO: SEARCH_PATH MUTABLE EM FUNÇÕES

### ✅ **Arquivos Corrigidos:**

#### **CRM - `src/modules/comercial/crm/database/migrations/002_crm_triggers.sql`**

**Funções Corrigidas:**
1. ✅ `update_updated_at_column()` - Adicionado `SET search_path = "$user", public`
2. ✅ `log_mod_comercial_crm_negocio_stage_change()` - Adicionado `SET search_path = "$user", public`
3. ✅ `validate_mod_comercial_crm_stage_in_funnel()` - Adicionado `SET search_path = "$user", public`
4. ✅ `auto_assign_mod_comercial_crm_first_stage()` - Adicionado `SET search_path = "$user", public`
5. ✅ `update_mod_comercial_crm_funnel_on_stage_change()` - Adicionado `SET search_path = "$user", public`

**Formato Aplicado:**
```sql
CREATE OR REPLACE FUNCTION nome_da_funcao()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  -- código
END;
$$;
```

#### **Atendimento - `src/modules/comercial/atendimento/database/migrations/005_n8n_setup_tracking.sql`**

**Funções Corrigidas:**
1. ✅ `update_n8n_setup_updated_at()` - Adicionado `SET search_path = "$user", public`

#### **Atendimento - `src/modules/comercial/atendimento/database/migrations/012_whatsapp_contacts.sql`**

**Funções Corrigidas:**
1. ✅ `trigger_update_whatsapp_contacts_updated_at()` - Adicionado `SET search_path = "$user", public`
2. ✅ `trigger_log_whatsapp_contact_changes()` - Adicionado `SET search_path = "$user", public`

**Status:** ✅ Todas as funções corrigidas

---

## 3️⃣ VERIFICAÇÃO: REFERÊNCIAS A TABELAS

### ✅ **Arquivo Verificado:** `src/modules/comercial/atendimento/database/migrations/013_whatsapp_contacts_rls.sql`

**Resultado:** ✅ Já está usando `core_user_companies` corretamente (não há referências a `core_hub_user_companies`)

**Status:** ✅ Sem correção necessária

---

## 4️⃣ VERIFICAÇÃO: ORDEM DE CRIAÇÃO DE TABELAS

### ✅ **Arquivo Verificado:** `src/modules/comercial/atendimento/database/migrations/001_atendimento_schema.sql`

**Resultado:** ✅ Ordem correta:
1. `mod_comercial_atendimento_whatsapp_instances` criada primeiro (linha 69)
2. `mod_comercial_atendimento_chat_conversations` criada depois, referenciando `instances` (linha 12)

**Status:** ✅ Sem correção necessária

---

## 5️⃣ VERIFICAÇÃO: ÍNDICES EM FOREIGN KEYS

### ✅ **Arquivos Verificados:**

#### **CRM - `src/modules/comercial/crm/database/migrations/001_crm_schema.sql`**

**Índices Encontrados:**
- ✅ `idx_mod_comercial_crm_funnels_user_id` (linha 25)
- ✅ `idx_mod_comercial_crm_companies_user_id` (linha 78)
- ✅ `idx_mod_comercial_crm_negocios_company_id` (linha 163)
- ✅ `idx_mod_comercial_crm_negocios_created_by` (linha 162)
- ✅ `idx_mod_comercial_crm_negocios_assigned_to` (linha 161)
- ✅ `idx_mod_comercial_crm_deals_company_id` (linha 210)
- ✅ `idx_mod_comercial_crm_deals_created_by` (linha 209)
- ✅ `idx_mod_comercial_crm_deals_assigned_to` (linha 208)

#### **Atendimento - `src/modules/comercial/atendimento/database/migrations/001_atendimento_schema.sql`**

**Índices Encontrados:**
- ✅ `idx_mod_comercial_atendimento_chat_conversations_instance_id` (linha 32)
- ✅ `idx_mod_comercial_atendimento_chat_conversations_assigned_to` (linha 34)
- ✅ `idx_mod_comercial_atendimento_chat_messages_conversation_id` (linha 58)
- ✅ `idx_mod_comercial_atendimento_seller_assignments_instance_id` (linha 103)
- ✅ `idx_mod_comercial_atendimento_seller_assignments_seller_id` (linha 104)
- ✅ `idx_mod_comercial_atendimento_conversation_logs_conversation_id` (linha 123)

**Status:** ✅ Índices já existem para todas as Foreign Keys principais

---

## 6️⃣ VERIFICAÇÃO: RLS (Row Level Security)

### ✅ **Arquivo Verificado:** `src/modules/comercial/atendimento/database/migrations/009_n8n_setup_rls.sql`

**Resultado:** ✅ RLS já está configurado para:
- `mod_comercial_atendimento_whatsapp_n8n_setup`
- `mod_comercial_atendimento_whatsapp_n8n_logs`

**Status:** ✅ Sem correção necessária

---

## 📊 RESUMO FINAL

### ✅ **Correções Aplicadas:**
- ✅ 1 arquivo de seeds corrigido (UUID inválido)
- ✅ 8 funções corrigidas (search_path adicionado)
- ✅ 0 referências incorretas encontradas
- ✅ 0 problemas de ordem de criação encontrados
- ✅ Índices já existem para todas as FKs principais
- ✅ RLS já está configurado corretamente

### 📝 **Arquivos Modificados:**
1. `src/modules/comercial/crm/database/migrations/004_crm_seeds.sql`
2. `src/modules/comercial/crm/database/migrations/002_crm_triggers.sql`
3. `src/modules/comercial/atendimento/database/migrations/005_n8n_setup_tracking.sql`
4. `src/modules/comercial/atendimento/database/migrations/012_whatsapp_contacts.sql`

### ✅ **Arquivos Verificados (sem correção necessária):**
1. `src/modules/comercial/atendimento/database/migrations/013_whatsapp_contacts_rls.sql`
2. `src/modules/comercial/atendimento/database/migrations/001_atendimento_schema.sql`
3. `src/modules/comercial/crm/database/migrations/001_crm_schema.sql`
4. `src/modules/comercial/atendimento/database/migrations/009_n8n_setup_rls.sql`

---

## 🎯 PRÓXIMOS PASSOS

Para aplicar estas correções em outros projetos:

1. ✅ Executar query de auditoria (seção 7 de `CORRECOES_INSTALADORES.md`) ANTES de instalar módulos
2. ✅ Aplicar correções preventivas nas migrations
3. ✅ Executar query de auditoria DEPOIS de instalar módulos
4. ✅ Corrigir problemas encontrados
5. ✅ Re-executar auditoria até não haver mais problemas

---

**Fim do Documento**





