# ✅ Seleção de Empresa para Instâncias WhatsApp

**Data:** 2025-12-21  
**Funcionalidade:** Seleção direta de empresa para instâncias WhatsApp

---

## 🎯 O QUE FOI IMPLEMENTADO?

Adicionada a opção de selecionar **empresa diretamente** para instâncias WhatsApp, além do sistema de Scope Sets existente.

### **Antes:**
- Apenas seleção via **Scope Set** (grupos de empresas)
- Não havia opção de selecionar empresa individual

### **Agora:**
- ✅ Seleção direta de **empresa** (`hub_company_id`)
- ✅ Seleção via **Scope Set** (mantido)
- ✅ Instância **Global** (todas as empresas)
- ✅ **Superadmin** vê e pode mexer em tudo

---

## 🔧 COMO FUNCIONA?

### **1. Seleção de Empresa Direta**

Quando o usuário seleciona uma empresa específica:
- `hub_company_id` = ID da empresa selecionada
- `is_global` = `false`
- `effective_scope` = `'per_company'`
- `scope_set_id` = `null` (limpo automaticamente)

**Comportamento:**
- ✅ Apenas usuários da empresa selecionada podem ver/usar a instância
- ✅ Superadmin vê todas as instâncias (independente da empresa)

### **2. Seleção via Scope Set**

Quando o usuário seleciona um Scope Set:
- `scope_set_id` = ID do scope set
- `hub_company_id` = `null` (limpo automaticamente)
- `is_global` = `false`
- `effective_scope` = `'hybrid'`

**Comportamento:**
- ✅ Apenas usuários das empresas/unidades do Scope Set podem ver/usar
- ✅ Superadmin vê todas as instâncias

### **3. Instância Global**

Quando `is_global = true`:
- `hub_company_id` = `null`
- `scope_set_id` = `null`
- `effective_scope` = `'global'`

**Comportamento:**
- ✅ Todos os usuários de todas as empresas podem ver/usar
- ✅ Superadmin também vê todas

---

## 🔐 PERMISSÕES E ACESSO

### **Superadmin:**
- ✅ **Vê TODAS as instâncias** (independente de empresa/scope)
- ✅ **Pode criar/editar/deletar** qualquer instância
- ✅ **Sem restrições** de acesso

### **Admin:**
- ✅ Pode criar/editar instâncias
- ⚠️ Só vê instâncias da sua empresa ou scope sets que tem acesso
- ❌ Não pode deletar instâncias

### **Usuário Normal:**
- ⚠️ Só vê instâncias da sua empresa ou scope sets que tem acesso
- ❌ Não pode criar/editar/deletar instâncias

---

## 📋 INTERFACE

### **Seção: Escopo de Acesso (Multi-Tenancy)**

1. **Toggle "Instância Global"**
   - Quando ativado: instância disponível para todas as empresas
   - Quando desativado: permite selecionar empresa ou scope set

2. **Seletor de Empresa** (quando não é global)
   - Dropdown com todas as empresas disponíveis
   - Mostra nome e código da empresa
   - Ao selecionar: limpa scope_set_id e configura como `per_company`

3. **Seletor de Scope Set** (quando não é global e não tem empresa)
   - Dropdown com scope sets disponíveis
   - Mostra nome e código do scope set
   - Ao selecionar: limpa hub_company_id e configura como `hybrid`

---

## 🗄️ BANCO DE DADOS

### **Tabela: `mod_comercial_atendimento_whatsapp_instances`**

**Campos relevantes:**
- `hub_company_id` UUID → `core_hub_companies(id)` (pode ser NULL)
- `scope_set_id` UUID → `core_hub_scope_sets(id)` (pode ser NULL)
- `is_global` BOOLEAN DEFAULT true
- `effective_scope` VARCHAR(50) DEFAULT 'global'

**Regras:**
- Se `is_global = true`: `hub_company_id` e `scope_set_id` devem ser NULL
- Se `effective_scope = 'per_company'`: `hub_company_id` deve estar preenchido
- Se `effective_scope = 'hybrid'`: `scope_set_id` deve estar preenchido

---

## 🔒 RLS POLICIES

### **Policy: `whatsapp_instances_select_policy`**

Permite acesso se:
1. ✅ Instância é global (`is_global = true`)
2. ✅ Usuário é superadmin
3. ✅ `hub_company_id` corresponde à empresa do usuário
4. ✅ Usuário tem acesso via `scope_set_id`

**Função atualizada:**
```sql
check_user_has_scope_access(
  p_scope_set_id UUID,
  p_is_global BOOLEAN,
  p_hub_company_id UUID DEFAULT NULL
)
```

A função agora também verifica `hub_company_id` diretamente.

---

## 📝 MIGRATION

**Arquivo:** `supabase/migrations/20251221000002_update_whatsapp_instances_rls_hub_company_id.sql`

**O que faz:**
1. ✅ Atualiza função `check_user_has_scope_access()` para aceitar `hub_company_id`
2. ✅ Atualiza RLS policy para verificar `hub_company_id` diretamente
3. ✅ Garante que superadmin sempre tem acesso

---

## 🎨 CÓDIGO

### **Componente: `WhatsAppIntegrationConfig.tsx`**

**Alterações:**
1. ✅ Adicionado campo `hub_company_id` no estado `config`
2. ✅ Carregamento de empresas via `useCompanyScope()`
3. ✅ Seletor de empresa na interface
4. ✅ Lógica para limpar campos mutuamente exclusivos
5. ✅ Salvamento de `hub_company_id` no banco

**Exemplo de uso:**
```typescript
// Selecionar empresa
updateConfig('hub_company_id', companyId);
updateConfig('scope_set_id', null); // Limpar scope_set
updateConfig('effective_scope', 'per_company');
updateConfig('is_global', false);
```

---

## ✅ TESTES

### **Como Superadmin:**
1. ✅ Deve ver TODAS as instâncias (independente de empresa)
2. ✅ Deve poder criar instância para qualquer empresa
3. ✅ Deve poder editar qualquer instância
4. ✅ Deve poder deletar qualquer instância

### **Como Admin/Usuário:**
1. ✅ Deve ver apenas instâncias da sua empresa ou scope sets que tem acesso
2. ✅ Deve poder criar instância para sua empresa
3. ✅ Deve poder editar instâncias da sua empresa
4. ❌ Não deve ver instâncias de outras empresas (exceto globais)

---

## 📚 REFERÊNCIAS

- **Documentação Scope System:** `docs/whatsapp/WHATSAPP_SCOPE_UNIFIED.md`
- **Migration Original:** `src/core/systems/database/migrations/010_unify_whatsapp_scope_system.sql`
- **Migration RLS Update:** `supabase/migrations/20251221000002_update_whatsapp_instances_rls_hub_company_id.sql`
- **Componente:** `src/modules/plataforma/integracoes/nicho/madereira/components/whatsapp/WhatsAppIntegrationConfig.tsx`











