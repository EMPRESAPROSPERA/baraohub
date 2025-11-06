# ✅ CORREÇÕES - React Hooks Error & SQL Errors

**Data**: 26/10/2025  
**Status**: ✅ **CORRIGIDO**

---

## 🐛 ERROS IDENTIFICADOS

### 1. React Hooks Order Violation
```
Error: Rendered more hooks than during the previous render.
Previous render: useEffect (linha 10)
Next render: useMemo (linha 11)
```

**Causa**: `useMemo` foi adicionado DEPOIS de `useEffect` em `PermissionGuard.tsx`, violando a regra de ordem consistente dos hooks.

**Arquivo**: `src/core/permissions/components/PermissionGuard.tsx`

---

### 2. SQL Error - Column Not Found
```
Error: column core_access_levels.is_active does not exist
```

**Causa**: `AccessLevelService` estava filtrando por `is_active`, mas essa coluna não existe em `core_access_levels`.

**Arquivo**: `src/core/users/services/accessLevelService.ts`

---

### 3. SQL Error - Bad Request (400)
```
Error: GET core_profiles?select=company_id,role,status,companies(code) 400
```

**Causa**: `useCompanyScope` tentava fazer join com tabela `companies`, mas `core_profiles` não tem FK para ela (foi substituída por `core_hub_companies`).

**Arquivo**: `src/hooks/useCompanyScope.ts`

---

## ✅ CORREÇÕES APLICADAS

### 1. PermissionGuard.tsx

**Antes:**
```typescript
const { data: permissions } = useUserPermissions();

useEffect(() => { ... });  // Hook #1

// ... early returns

const hasAccess = useMemo(() => { ... });  // Hook #2 - ERRADO!
```

**Depois:**
```typescript
const { data: permissions } = useUserPermissions();

// useMemo ANTES de useEffect
const hasAccess = useMemo(() => {
  if (!permissions) return false;
  // ... lógica de verificação
}, [permissions, requiredLevel, requiredRole, requiredPermission]);

// useEffect DEPOIS
useEffect(() => {
  if (permissions) {
    console.log('...', hasAccess);  // pode usar hasAccess agora
  }
}, [permissions, ..., hasAccess]);
```

**Mudanças:**
✅ Movido `useMemo` para ANTES de `useEffect`  
✅ Adicionado verificação `if (!permissions) return false` no início do `useMemo`  
✅ Removido `console.log` solto que estava fora do fluxo  
✅ Adicionado `hasAccess` nas dependências do `useEffect`

---

### 2. accessLevelService.ts

**Antes:**
```typescript
const { data, error } = await supabase
  .from('core_access_levels')
  .select('*')
  .eq('is_active', true)  // ❌ Coluna não existe
  .order('id', { ascending: true });
```

**Depois:**
```typescript
const { data, error } = await supabase
  .from('core_access_levels')
  .select('*')
  // Removido .eq('is_active', true)
  .order('id', { ascending: true });
```

**Mudanças:**
✅ Removido filtro `.eq('is_active', true)`  
✅ Query simplificada, sem colunas inexistentes

---

### 3. useCompanyScope.ts

**Antes:**
```typescript
const { data: profile, error } = await supabase
  .from("core_profiles")
  .select("company_id, role, status, companies(code)")  // ❌ Join inexistente
  .eq("user_id", user.user.id)
  .single();
```

**Depois:**
```typescript
const { data: profile, error } = await supabase
  .from("core_profiles")
  .select("company_id, role, status")  // ✅ Sem join
  .eq("user_id", user.user.id)
  .single();
```

**Mudanças:**
✅ Removido join `companies(code)`  
✅ Query funciona apenas com campos de `core_profiles`

---

## 🧪 VALIDAÇÃO

### Teste 1: React Hooks
```bash
# Recarregar página
# Verificar console - NÃO deve ter erro de hooks
```

**Resultado Esperado**: ✅ Sem erros de ordem de hooks

### Teste 2: AccessLevelService
```javascript
// Console do browser
const service = await import('/src/core/users/services/accessLevelService.ts');
const levels = await service.AccessLevelService.getLevelsFromDB();
console.log(levels);
```

**Resultado Esperado**: ✅ Array de access levels sem erro

### Teste 3: CompanyScope
```javascript
// Página deve carregar sem erro 400
// Verificar network tab
```

**Resultado Esperado**: ✅ Sem erro 400 no core_profiles

---

## 📊 IMPACTO

| Erro | Severidade | Status | Impacto |
|------|------------|--------|---------|
| Hooks Order | 🔴 Crítico | ✅ Corrigido | Bloqueava renderização |
| is_active | 🟡 Médio | ✅ Corrigido | Falhava ao carregar níveis |
| companies join | 🟡 Médio | ✅ Corrigido | Erro 400 em company scope |

---

## ✅ TESTES APÓS CORREÇÃO

Execute no console:
```javascript
localStorage.clear();
location.href = '/auth';
```

Faça login e acesse:
```
/configuracoes/usuarios
```

**Checklist:**
- [ ] Página carrega sem erro de hooks
- [ ] Console NÃO mostra "column is_active does not exist"
- [ ] Console NÃO mostra "400 Bad Request" em companies
- [ ] Aba "Gestão de Roles" visível e clicável
- [ ] Roles listados corretamente

---

## 📁 ARQUIVOS CORRIGIDOS

1. ✅ `src/core/permissions/components/PermissionGuard.tsx`
2. ✅ `src/core/users/services/accessLevelService.ts`
3. ✅ `src/hooks/useCompanyScope.ts`

---

## 🎯 PRÓXIMO PASSO

Recarregue a página e acesse `/configuracoes/usuarios` → aba "Gestão de Roles"

Deve funcionar agora! ✨


















