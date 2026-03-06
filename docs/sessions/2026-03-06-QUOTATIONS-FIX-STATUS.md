# 🔧 Quotations Loading Fix — Status Report

**Data:** 6 de Março de 2026
**Status:** ✅ **IMPLEMENTADO & COMPILADO**
**Próximo Passo:** Testar no navegador

---

## 📊 Resumo da Solução

### Problema Original
Os orçamentos não carregam em `/comercial/orcamentos`. Logs mostram:
- ✅ RPC retorna 2 empresas
- ❌ `defaultId` e `defaultCode` são `null`
- ❌ `companyCode` fica `undefined`
- ❌ SalesModule não detecta nicho (isFurniture e isWood = false)
- ❌ Resultado: tabela vazia

### Root Cause Identificado
A RPC `get_user_accessible_companies` deveria retornar um campo `is_default: boolean`, mas:
1. Este campo vem da tabela `core_hub_user_companies` (tabela de relacionamento)
2. A RPC pode não estar fazendo o JOIN corretamente
3. Resultado: `is_default` é `undefined` mesmo na resposta da RPC
4. `find((c) => c.is_default)` retorna `undefined`

### Solução Implementada
Adicionados **3 fallbacks progressivos** em `useCompanyScopeCache.ts` (linhas 169-195):

```typescript
// 1. Tenta buscar via is_default (padrão)
let defaultCompany = (myCompanies || []).find((c: any) => c.is_default);

// 2. Se falhar, tenta função SQL get_user_default_company()
if (!defaultCompany && myCompanies && myCompanies.length > 0) {
  const { data: defaultCompanyId } = await supabase.rpc('get_user_default_company');
  if (defaultCompanyId) {
    defaultCompany = myCompanies.find((c: any) => c.id === defaultCompanyId);
  }
}

// 3. Se falhar, usa primeira empresa
if (!defaultCompany && myCompanies && myCompanies.length > 0) {
  defaultCompany = myCompanies[0];
}
```

### Por que isso funciona?
- **Fallback 1:** Usa o campo `is_default` se a RPC conseguir retorná-lo
- **Fallback 2:** Chama a função SQL `get_user_default_company()` que busca em `core_hub_user_companies` com `is_default = true`
- **Fallback 3:** Garante que sempre há uma empresa padrão (a primeira da lista)

### Logging Adicionado
Adicionado logging detalhado para diagnosticar qual fallback está sendo usado:
```typescript
// Log each company structure
console.log(`[useCompanyScopeCache] Company ${idx}:`, {
  id: c.id,
  code: c.code,
  trade_name: c.trade_name,
  is_default: c.is_default,
  keys: Object.keys(c)  // mostra todos os campos
});

// Indica qual fallback foi usado
console.log('[useCompanyScopeCache] ⚠️ is_default not working, trying fallback');
console.log('[useCompanyScopeCache] ✅ Using first company as default');
```

---

## ✅ Compilação

**Status:** ✅ PASSING
```
✓ built in 1m 48s
PWA v1.1.0 - 739 entries precached
No TypeScript errors
```

**Arquivo modificado:**
- `src/core/hooks/useCompanyScopeCache.ts` (34 linhas adicionadas)

**Commit:**
```
e07a9338 - fix(company-scope): add fallback for default company detection
```

---

## 🧪 Como Testar

### 1. Iniciar dev server
```bash
npm run dev
```

### 2. Abrir navegador na página de orçamentos
```
http://localhost:5173/comercial/orcamentos
```

### 3. Verificar console (F12)
Procure pelos logs:
- `[useCompanyScopeCache] ✅ RPC Companies: (2) [{…}, {…}]`
- Se tudo funcionar: `[useCompanyScopeCache] 🏢 Default Company: {defaultId: "xxx", defaultCode: "MOVEIS"}`

### 4. Verificar se tabela carrega
- ✅ Deve mostrar orçamentos (não vazia)
- ✅ `companyCode` deve estar preenchido ("MOVEIS" ou "MADEIRAS")
- ✅ Sem erros 400 no console

### 5. Critério de Sucesso
Tabela de orçamentos deve estar **visível** com dados (não "Nenhum orçamento encontrado")

---

## 🎯 Fluxo de Dados (Corrigido)

```
User acessa /comercial/orcamentos
  ↓
useCompanyScopeCache inicializa
  ↓
RPC retorna 2 empresas
  ↓
Tenta is_default (fallback 1):
  - Se funciona → usa empresa encontrada ✅
  - Se falha → tenta fallback 2
  ↓
Fallback 2: chama get_user_default_company()
  - Busca em core_hub_user_companies
  - Encontra empresa com is_default = true
  - Retorna company_id
  ↓
Mapeia ID para empresa da lista
  ↓
defaultId + defaultCode preenchidos
  ↓
useCompanyScope retorna companyCode = "MOVEIS"
  ↓
SalesModule detecta nicho corretamente
  ↓
Carrega quotes via API
  ↓
Tabela exibe orçamentos ✅
```

---

## 📋 Próximas Ações

- [ ] **AGORA:** Testar em navegador (http://localhost:5173/comercial/orcamentos)
- [ ] **Verificar:** Console logs mostram qual fallback foi usado?
- [ ] **Verificar:** Tabela exibe dados?
- [ ] **Validar:** Nenhum erro 400 ou RPC error no console?
- [ ] **Se OK:** Fazer push para staging/produção
- [ ] **Se não OK:** Investigar qual fallback falhou e por quê

---

## 🔍 Debug Info

Se a tabela ainda não carregar após o teste, procure pelos logs:

| Log | Significado |
|-----|-----------|
| `✅ RPC Companies: (2) [{…}, {…}]` | RPC funcionou |
| `Company 0: {..., is_default: true}` | Fallback 1 deveria funcionar |
| `Company 0: {..., is_default: undefined}` | Fallback 1 vai falhar, tenta fallback 2 |
| `✅ Found default via fallback` | Fallback 2 funcionou |
| `⚠️ Using first company as default` | Fallback 3 foi usado |
| `❌ RPC Error:` | Problema crítico |

---

**Arquivo:** `docs/sessions/2026-03-06-QUOTATIONS-FIX-STATUS.md`
**Última Atualização:** 6 Março 2026, 10:15
**Status:** Pronto para testar ✅
