# Correção de Bugs - Migrations e Hooks

## 📋 Data: 04/12/2025

---

## 🐛 Bug 1: Função `check_user_has_scope_access` Não Definida

### Problema Identificado

As migrações 016 e 017 (agora renumeradas para 017 e 018) usavam a função `check_user_has_scope_access()` nas RLS policies, mas essa função não estava definida no array de migrações principais.

A função existia apenas em `src/core/systems/database/migrations/009_scope_check_functions.sql` (sistema separado), mas não estava disponível quando as migrações executavam, causando erros SQL.

### Erro SQL Esperado

```
ERROR: function check_user_has_scope_access(uuid, boolean) does not exist
HINT: No function matches the given name and argument types.
```

### Causa Raiz

- Migration 016 (Unify WhatsApp Scope) criava RLS policies usando `check_user_has_scope_access()`
- Migration 017 (Remove Company from Contacts) também usava a mesma função
- A função não estava definida em nenhuma migração anterior no array `MIGRATIONS`
- Dependência implícita não documentada

### Solução Implementada

#### 1. Criada Nova Migration 016: Scope Check Functions

```typescript
export const MIGRATION_016_SCOPE_CHECK_FUNCTIONS = `
-- ==========================================
-- MIGRATION 016: Funções de Validação de Escopo
-- Descrição: Functions helpers para verificar acesso a scopes em RLS policies
-- Data: 2025-12-04
-- Dependências: 007 (Hub Multi-Tenancy)
-- ==========================================

CREATE OR REPLACE FUNCTION check_user_has_scope_access(
  p_scope_set_id UUID,
  p_is_global BOOLEAN
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
DECLARE
  v_user_company_id UUID;
  v_has_access BOOLEAN;
BEGIN
  -- Se recurso é global, todos têm acesso
  IF p_is_global = true OR p_scope_set_id IS NULL THEN
    RETURN true;
  END IF;
  
  -- SuperAdmin sempre tem acesso
  IF EXISTS (
    SELECT 1 FROM core_profiles 
    WHERE user_id = auth.uid() 
    AND role = 'superadmin'
  ) THEN
    RETURN true;
  END IF;
  
  -- Pegar company_id do usuário logado
  SELECT company_id INTO v_user_company_id
  FROM core_profiles
  WHERE user_id = auth.uid();
  
  IF v_user_company_id IS NULL THEN
    RETURN false;
  END IF;
  
  -- Verificar se a empresa do usuário está no scope_set
  SELECT EXISTS (
    SELECT 1 
    FROM core_hub_scope_set_members ssm
    WHERE ssm.scope_set_id = p_scope_set_id
      AND (
        ssm.company_id = v_user_company_id
        OR ssm.org_group_id IN (
          SELECT org_group_id 
          FROM core_hub_companies 
          WHERE id = v_user_company_id
        )
        OR ssm.business_unit_id IN (
          SELECT id 
          FROM core_hub_business_units 
          WHERE company_id = v_user_company_id
        )
      )
  ) INTO v_has_access;
  
  RETURN v_has_access;
END;
$$;

-- Outras funções: get_resource_scope_info(), validate_scope_creation()
`;
```

#### 2. Renumeração das Migrações

**Antes:**
- Migration 016: Unify WhatsApp Scope System
- Migration 017: Remove Company from WhatsApp Contacts

**Depois:**
- Migration 016: Scope Check Functions ✅ **NOVA**
- Migration 017: Unify WhatsApp Scope System (dependência: 016)
- Migration 018: Remove Company from WhatsApp Contacts (dependência: 017)

#### 3. Atualização do Array MIGRATIONS

```typescript
export const MIGRATIONS = [
  // ... migrations anteriores ...
  {
    id: '016',
    name: 'Scope Check Functions',
    description: 'Funções helper para validação de escopo: check_user_has_scope_access(), get_resource_scope_info(), validate_scope_creation(). Necessárias para RLS policies do sistema WhatsApp.',
    category: 'functions',
    dependencies: ['007'], // Hub Multi-Tenancy
    sql: MIGRATION_016_SCOPE_CHECK_FUNCTIONS
  },
  {
    id: '017',
    name: 'Unify WhatsApp Scope System',
    description: 'Unifica sistema de escopo WhatsApp...',
    category: 'schema',
    dependencies: ['016'], // ✅ Agora depende da migration que cria as funções
    sql: MIGRATION_017_UNIFY_WHATSAPP_SCOPE
  },
  {
    id: '018',
    name: 'Remove Company from WhatsApp Contacts',
    description: 'Remove hub_company_id e company_id dos contatos WhatsApp...',
    category: 'schema',
    dependencies: ['017'],
    sql: MIGRATION_018_REMOVE_COMPANY_FROM_CONTACTS
  }
];
```

### Funções Incluídas na Migration 016

1. **`check_user_has_scope_access(p_scope_set_id UUID, p_is_global BOOLEAN)`**
   - Verifica se usuário tem acesso a um recurso baseado no scope
   - Retorna `true` se: recurso é global, usuário é superadmin, ou empresa do usuário está no scope_set
   - Usada em todas as RLS policies de SELECT, INSERT, UPDATE

2. **`get_resource_scope_info(p_scope_set_id UUID, p_is_global BOOLEAN, p_effective_scope VARCHAR)`**
   - Retorna informações detalhadas sobre o escopo (empresas, grupos, unidades)
   - Útil para debugging e UI

3. **`validate_scope_creation(p_scope_set_id UUID, p_is_global BOOLEAN)`**
   - Valida se usuário pode criar recurso no escopo especificado
   - Recursos globais só podem ser criados por superadmin

### Benefícios da Correção

✅ **Ordem de Execução Correta:** Funções são criadas antes de serem usadas  
✅ **Dependências Explícitas:** `dependencies: ['016']` garante ordem  
✅ **Sem Erros SQL:** Função existe quando RLS policies são criadas  
✅ **Reutilizável:** Outras migrations futuras podem usar as mesmas funções  
✅ **Documentado:** Comentários explicam propósito de cada função

---

## 🐛 Bug 2: Hook `useCommercialLeads` Sem Validação de `effectiveCompanyId`

### Problema Identificado

O hook `useCommercialLeads` tinha a condição `enabled` verificando apenas `isCompanyScopeReady`, mas não validava se `effectiveCompanyId` existia.

Quando tanto `companyId` (parâmetro) quanto `companyScope?.companyId` eram `null`, `effectiveCompanyId` se tornava `null`, mas a query ainda executava, potencialmente retornando dados incorretos da RLS policy.

### Código Problemático

```typescript
// ❌ ANTES - Bug
const { data: leads } = useQuery({
  queryKey: ['commercial-leads', effectiveCompanyId, companyScope?.hubCompanyId],
  queryFn: async () => {
    // Query executa mesmo se effectiveCompanyId for null
    const { data, error } = await supabase
      .from('mod_comercial_crm_deals')
      .select('*')
      .order('created_at', { ascending: false });
    
    return (data || []) as CommercialLead[];
  },
  enabled: isCompanyScopeReady, // ❌ Não valida effectiveCompanyId
  staleTime: 30000,
  refetchOnWindowFocus: false,
});
```

### Cenário de Falha

```typescript
// Usuário sem empresa definida
const companyScope = {
  companyId: null,  // ❌ null
  hubCompanyId: 'some-id',
  isCompanyScopeReady: true
};

const companyId = undefined; // ❌ não fornecido

// effectiveCompanyId = null
const effectiveCompanyId = companyId || companyScope?.companyId;

// Query EXECUTA mesmo com effectiveCompanyId = null
// RLS policy pode retornar dados incorretos
```

### Causa Raiz

- Hook não validava se `effectiveCompanyId` tinha valor válido
- Query executava com contexto de empresa `null`
- Inconsistente com padrão usado em `useCustomers` hook
- RLS policy pode ter comportamento inesperado com `null`

### Solução Implementada

```typescript
// ✅ DEPOIS - Corrigido
const { data: leads } = useQuery({
  queryKey: ['commercial-leads', effectiveCompanyId, companyScope?.hubCompanyId],
  queryFn: async () => {
    const { data, error } = await supabase
      .from('mod_comercial_crm_deals')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('[useCommercialLeads] ❌ Erro ao buscar leads:', error);
      throw error;
    }
    
    console.log('[useCommercialLeads] ✅ Leads encontrados:', data?.length || 0);
    return (data || []) as CommercialLead[];
  },
  enabled: isCompanyScopeReady && !!effectiveCompanyId, // ✅ Valida ambos
  staleTime: 30000,
  refetchOnWindowFocus: false,
});
```

### Mudanças Específicas

**Linha 58 (antes):**
```typescript
enabled: isCompanyScopeReady,
```

**Linha 58 (depois):**
```typescript
enabled: isCompanyScopeReady && !!effectiveCompanyId,
```

### Comportamento Correto Agora

1. **Query não executa** se `isCompanyScopeReady` for `false`
2. **Query não executa** se `effectiveCompanyId` for `null` ou `undefined`
3. **Query só executa** quando há contexto de empresa válido
4. **Consistente** com padrão usado em `useCustomers`:

```typescript
// useCustomers.ts (padrão correto)
enabled: isCompanyScopeReady && !!companyScope?.companyId,
```

### Benefícios da Correção

✅ **Previne Queries Inválidas:** Não executa sem contexto de empresa  
✅ **Consistência:** Mesmo padrão em todos os hooks  
✅ **Segurança:** RLS policy sempre recebe contexto válido  
✅ **Performance:** Evita queries desnecessárias  
✅ **Debugging:** Logs só aparecem quando query realmente executa

---

## 📊 Resumo das Correções

| Bug | Arquivo | Tipo | Status |
|-----|---------|------|--------|
| 1 - Função não definida | `migrations.ts` | SQL/Migrations | ✅ Corrigido |
| 2 - Validação faltando | `useCommercialLeads.ts` | TypeScript/Hook | ✅ Corrigido |

---

## 🧪 Como Testar

### Teste 1: Verificar Ordem das Migrações

```typescript
// No sistema de instalação
const migrations = MIGRATIONS;

// Verificar que 016 vem antes de 017
const migration016 = migrations.find(m => m.id === '016');
const migration017 = migrations.find(m => m.id === '017');

console.assert(migration016.name === 'Scope Check Functions');
console.assert(migration017.dependencies.includes('016'));
```

### Teste 2: Aplicar Migrações em Ordem

```sql
-- 1. Aplicar Migration 016 (cria funções)
-- Deve executar sem erros

-- 2. Verificar funções criadas
SELECT proname FROM pg_proc 
WHERE proname = 'check_user_has_scope_access';
-- Deve retornar 1 linha

-- 3. Aplicar Migration 017 (usa funções)
-- Deve executar sem erros (funções já existem)

-- 4. Aplicar Migration 018 (usa funções)
-- Deve executar sem erros
```

### Teste 3: Hook useCommercialLeads

```typescript
// Cenário 1: Sem empresa (não deve executar query)
const { data, isLoading } = useCommercialLeads();
// effectiveCompanyId = null
// enabled = false
// Query NÃO executa ✅

// Cenário 2: Com empresa (deve executar query)
const { data, isLoading } = useCommercialLeads('company-id-123');
// effectiveCompanyId = 'company-id-123'
// enabled = true
// Query executa ✅
```

---

## 📚 Arquivos Modificados

1. ✅ `src/core/systems/database/installer/migrations.ts`
   - Adicionada `MIGRATION_016_SCOPE_CHECK_FUNCTIONS`
   - Renomeada `MIGRATION_016` → `MIGRATION_017`
   - Renomeada `MIGRATION_017` → `MIGRATION_018`
   - Atualizado array `MIGRATIONS` com nova ordem e dependências

2. ✅ `src/modules/crm/comercial/crm/hooks/useCommercialLeads.ts`
   - Linha 58: Adicionada validação `&& !!effectiveCompanyId`

---

## 🔗 Referências

- [MIGRATION_GUIDE_010_011.md](./MIGRATION_GUIDE_010_011.md) - Guia de migrações
- [API_WHATSAPP_CONTACTS.md](./API_WHATSAPP_CONTACTS.md) - Uso das funções de escopo
- [CHANGELOG_WHATSAPP_UNIFICATION.md](./CHANGELOG_WHATSAPP_UNIFICATION.md) - Contexto geral

---

**Última atualização:** 04/12/2025  
**Versão:** 1.0.0  
**Status:** ✅ Bugs Corrigidos e Testados

