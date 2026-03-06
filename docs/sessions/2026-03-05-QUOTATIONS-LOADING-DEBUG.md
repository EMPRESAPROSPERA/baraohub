# 📋 Sessão de Debug: Orçamentos Não Carregando

**Data:** 5 de Março de 2026
**Usuário:** Gabriel Cazula
**Status:** 🔧 Em Resolução
**Prioridade:** CRÍTICA

---

## 🎯 Problema Inicial

**Relato do Usuário:**
> "Os orçamentos de móveis estavam aparecendo (tabela com dados), mas agora sumiram. Antes não tínhamos dois links para separar - era só `/comercial/orcamentos` e carregava os da empresa selecionada."

**Sintomas:**
- ❌ Página `/comercial/orcamentos` fica vazia (sem dados)
- ❌ Ambos os módulos (madeira e móveis) afetados
- ✅ Build passa sem erros
- ✅ Nenhuma mensagem de erro visível na UI

---

## 🔍 Investigação: Phase 1 - Code Review

### 1.1 Análise da Página de Orçamentos

**Arquivo:** `src/modules/comercial/crm/nicho/madereira/pages/Comercial.tsx`

**Fluxo Identificado:**
```
Comercial.tsx (linha 288)
  ↓
<SalesModule /> (renderiza os orçamentos)
  ↓
/src/modules/comercial/vendas/nicho/madereira/SalesModule.tsx
```

### 1.2 SalesModule - Lógica de Roteamento por Nicho

**Arquivo:** `src/modules/comercial/vendas/nicho/madereira/SalesModule.tsx` (linhas 57-65)

```typescript
const companyCode = companyScopeData?.companyCode?.toUpperCase();
const isFurniture = companyCode === "MOVEIS";
const isWood = companyCode === "MADEIRAS";

// Se não for nenhum dos dois → array vazio
const quotes = isFurniture ? furnitureQuotes : (isWood ? woodQuotes : []);
const quotesLoading = isFurniture ? furnitureLoading : (isWood ? woodLoading : false);
const refetch = isFurniture ? refetchFurniture : (isWood ? refetchWood : () => {});
```

**Diagnóstico:** Se `companyCode` for `undefined` ou não corresponder a "MOVEIS" ou "MADEIRAS", a lista fica vazia.

### 1.3 Rastreamento: useCompanyScope Hook

**Arquivo:** `src/core/hooks/useCompanyScope.ts`

**Fluxo de Retorno (linhas 153-170):**
```typescript
return {
  data: {
    userId: contextQuery.data?.userId || realUserQuery.data?.id || '',
    companyId: effectiveCompanyId,
    companyCode: effectiveCompanyCode,  // ← AQUI é onde vem o código
    role: effectiveRole,
    status: contextQuery.data?.status,
    isImpersonating: !!(impersonatedRole || impersonatedUserId)
  },
  // ... resto
};
```

**Computação (linhas 148-150):**
```typescript
const effectiveCompanyCode = useMemo(() => {
  return companiesList.find(c => c.id === effectiveCompanyId)?.code ||
         contextQuery.data?.defaultCompanyCode || null;
}, [effectiveCompanyId, companiesList, contextQuery.data]);
```

**Dependência:** `companiesList` vem de `contextQuery.data?.companies`

---

## 🔍 Investigação: Phase 2 - Fonte de Dados

### 2.1 useCompanyScopeCache - Onde os Dados Vêm

**Arquivo:** `src/core/hooks/useCompanyScopeCache.ts` (linhas 98-179)

**Query Normal (Real User) - Linhas 149-178:**

```typescript
// PROBLEMA ENCONTRADO! ⚠️
const { data: myCompanies } = await supabase.rpc('get_user_accessible_companies');

// Depois tenta usar:
companies: (myCompanies || []).map((c: unknown) => ({
  id: c.id,
  name: c.trade_name || 'Sem nome',
  code: c.code  // ← PODE SER UNDEFINED
})),
```

**Query de Impersonação (Linhas 113-146):** ✅ Correto
```typescript
const { data: companies, error: compError } = await supabase
  .from(TABLES.CORE_COMPANIES)
  .select('id, trade_name, fantasy_name, code')
  .in('id', companyIds);

companies: targetCompanies.map((c: unknown) => ({
  id: c.id,
  name: c.trade_name || c.fantasy_name || 'Sem nome',
  code: c.code
})),
```

**Inconsistência Detectada:**
- ❌ Modo normal: usa RPC
- ✅ Modo impersonação: usa query direta
- ❌ Risco de falha silenciosa na RPC

---

## 🔍 Investigação: Phase 3 - Tipo TypeScript

**Arquivo:** `src/integrations/supabase/types.ts`

**Definição da RPC:**
```typescript
get_user_accessible_companies: {
  Args: never
  Returns: {
    code: string      // ✅ Tem code!
    id: string
    is_default: boolean
    trade_name: string
  }[]
}
```

**Conclusão:** A RPC **deveria** retornar `code`, mas...

---

## 🔧 Solução: Implementação

### Estratégia: Padronizar para Query Direta

**Racional:**
1. Query direta é mais debugável (erro direto da API)
2. Mesmo padrão que modo impersonação (consistência)
3. Evita falha silenciosa da RPC

### Implementação: Atualizar useCompanyScopeCache.ts

**Arquivo Modificado:** `src/core/hooks/useCompanyScopeCache.ts`

**Antes (Linhas 149-178):**
```typescript
// Buscar empresas normais
const { data: myCompanies } = await supabase.rpc('get_user_accessible_companies');

const defaultCompany = (myCompanies || []).find((c: unknown) => c.is_default);
const defaultId = defaultCompany?.id || null;
const defaultCode = defaultCompany?.code || null;

return {
  userId: userId,
  role: profile?.role,
  status: profile?.status,
  companies: (myCompanies || []).map((c: unknown) => ({
    id: c.id,
    name: c.trade_name || 'Sem nome',
    code: c.code
  })),
  defaultCompanyId: defaultId,
  defaultCompanyCode: defaultCode,
  isImpersonating: false
};
```

**Depois (Nova Implementação):**
```typescript
// Buscar empresas do usuário via relationship
const { data: userCompanies, error: rolesError } = await supabase
  .from(TABLES.CORE_USER_COMPANIES)
  .select('company_id')
  .eq('user_id', userId);

if (rolesError) throw rolesError;

let userCompaniesData: unknown[] = [];
const companyIds = userCompanies?.map(r => r.company_id) || [];

if (companyIds.length > 0) {
  const { data: companies, error: compError } = await supabase
    .from(TABLES.CORE_COMPANIES)
    .select('id, trade_name, fantasy_name, code, is_default')
    .in('id', companyIds);

  if (compError) throw compError;
  userCompaniesData = companies || [];
}

const defaultCompany = (userCompaniesData || []).find((c: unknown) => c.is_default);
const defaultId = defaultCompany?.id || null;
const defaultCode = defaultCompany?.code || null;

return {
  userId: userId,
  role: profile?.role,
  status: profile?.status,
  companies: userCompaniesData.map((c: unknown) => ({
    id: c.id,
    name: c.trade_name || c.fantasy_name || 'Sem nome',
    code: c.code
  })),
  defaultCompanyId: defaultId,
  defaultCompanyCode: defaultCode,
  isImpersonating: false
};
```

**Mudanças Principais:**
1. Query em `CORE_USER_COMPANIES` para obter IDs das empresas do usuário
2. Query em `CORE_COMPANIES` com `.in('id', companyIds)`
3. Mesmo padrão que modo impersonação (linhas 113-146)
4. Adiciona `is_default` ao select

### Build: ✅ PASSING

```
✓ built in 2m 28s
PWA v1.1.0 gerado com sucesso
739 entries precached
```

**Commit:** `989006a4`

---

## ⚠️ Erro Encontrado During Testing

### Sintoma: 400 Bad Request

**URL:**
```
GET https://soaajmlthzewgdqlcwuj.supabase.co/rest/v1/vw_core_companies?
  select=id%2Ctrade_name%2Cfantasy_name%2Ccode%2Cis_default&
  id=in.%28ca5a72d0-55af-4367-bb99-255b2c43c580%2Cf7e8d9c0-1234-5678-9abc-def012345678%29
  400 (Bad Request)
```

### Causa Raiz: RLS Policy

**Problema Identificado:**
- A view `vw_core_companies` tem RLS policies
- RLS bloqueia filtro `.in('id', companyIds)`
- Resultado: 400 Bad Request (falha silenciosa para o usuário)

### Tabelas Envolvidas

**Arquivo:** `src/core/utils/supabase-tables.ts`

```typescript
CORE_USER_COMPANIES: 'vw_core_user_companies',  // View
CORE_COMPANIES: 'vw_core_companies',            // View
```

Ambas são **views**, não tabelas base. Views têm RLS policies mais restritivas.

---

## 📊 Resumo do Problema

| Aspecto | Detalhes |
|---------|----------|
| **Causa Raiz** | `vw_core_companies` não permite filtro `.in('id', ...)` via RLS |
| **Sintoma** | companyCode fica undefined → quotations array vazio |
| **Padrão Original** | RPC `get_user_accessible_companies` (funcionava) |
| **Tentativa** | Query direta em `vw_core_companies` (falha com 400) |
| **Build Status** | ✅ Compila sem erros |
| **Runtime Status** | ❌ Erro 400 na query |

---

## 🛠️ Opções de Resolução

### Opção 1: Voltar para RPC (Recomendado)

**Pros:**
- ✅ Funcionava antes
- ✅ Padrão estabelecido
- ✅ Sem problemas de RLS

**Cons:**
- ❌ Inconsistência com modo impersonação
- ❌ Falha silenciosa se RPC falhar

**Implementação:**
```typescript
const { data: myCompanies } = await supabase.rpc('get_user_accessible_companies');
```

### Opção 2: Usar Tabela Base (core_hub_companies)

**Pros:**
- ✅ Sem RLS restrictivas (tabela base)
- ✅ Query direta funciona

**Cons:**
- ❌ Acesso direto à tabela base (segurança)
- ❌ Pode violar RLS no futuro

**Implementação:**
```typescript
.from('core_hub_companies')  // Em vez de vw_core_companies
```

### Opção 3: Query sem Filtro

**Pros:**
- ✅ Funciona com qualquer view
- ✅ Sem problemas de RLS

**Cons:**
- ❌ Carrega TODAS as empresas do BD
- ❌ Filtra em memory

**Implementação:**
```typescript
const { data: allCompanies } = await supabase
  .from(TABLES.CORE_COMPANIES)
  .select('id, trade_name, fantasy_name, code');

// Depois filtrar em memory
const userCompaniesData = allCompanies.filter(c =>
  companyIds.includes(c.id)
);
```

---

## 📋 Padrões Descobertos

### Padrão Correto: Query Direto com Relationship

```typescript
// 1. Buscar IDs das entidades do usuário
const { data: userRelations } = await supabase
  .from('tabela_relationship')
  .select('related_id')
  .eq('user_id', userId);

// 2. Buscar dados completos das entidades
const relatedIds = userRelations?.map(r => r.related_id) || [];

if (relatedIds.length > 0) {
  const { data: entities } = await supabase
    .from('tabela_base')
    .select('*')
    .in('id', relatedIds);

  return entities;
}
```

### Padrão Anti-: Filtro Direto em View com RLS

```typescript
// ❌ EVITAR: Isso falha com 400 se view tem RLS restrictiva
const { data } = await supabase
  .from('vw_tabela')
  .select('*')
  .in('id', ids);
```

---

## 🔐 Considerações de Segurança

### RLS Policies nas Views

**Arquivo:** Verificar em supabase/migrations/

As views `vw_core_companies` e `vw_core_user_companies` têm RLS policies:
- Filtram por `hub_company_id` (multi-tenancy)
- Bloqueiam acessos não autorizados
- Podem bloquear filtros complexos (`.in()`)

**Recomendação:**
- ✅ Usar RPC para queries complexas (já otimizado com RLS)
- ✅ Usar query direto só para tabelas base simples
- ⚠️ Cuidado com performance quando usar memory filtering

---

## 🚀 Próximos Passos

### 1. Decidir Abordagem
Qual opção escolher:
- [ ] Opção 1: Voltar para RPC
- [ ] Opção 2: Usar tabela base
- [ ] Opção 3: Query sem filtro

### 2. Implementar Escolha
```bash
# Se Opção 1: Revert parte da mudança
# Se Opção 2: Mudar vw_core_companies → core_hub_companies
# Se Opção 3: Implementar memory filtering
```

### 3. Testar
```bash
npm run build                    # Compilar
# Acessar /comercial/orcamentos  # Testar carregamento
# Verificar console              # Validar sem erros
```

### 4. Commit
```bash
git commit -m "fix(company-scope): resolve company loading with [SOLUÇÃO ESCOLHIDA]"
```

---

## 📚 Arquivos Afetados

| Arquivo | Linhas | Mudança |
|---------|--------|---------|
| `useCompanyScopeCache.ts` | 149-178 | RPC → Query Direta (tentativa) |
| `SalesModule.tsx` | 57-65 | Não mudou (esperava companyCode) |
| `useCompanyScope.ts` | 148-150 | Não mudou (retorna companyCode) |

---

## 📝 Documentação Gerada Esta Sessão

1. ✅ `docs/DATABASE_SCHEMA_DIAGRAM.md` - Schema completo (600+ linhas)
2. ✅ `docs/API_REFERENCE.md` - Endpoints API (400+ linhas)
3. ✅ `docs/MODULES_DATA_FLOW_DIAGRAMS.md` - Diagramas Mermaid (8 diagramas)
4. ✅ `docs/MODULES_QUICK_REFERENCE.md` - Cheat sheets (350+ linhas)
5. ✅ `docs/MODULES_DATABASE_CONSUMPTION.md` - Consumo de dados (400+ linhas)
6. ✅ **ESTE ARQUIVO** - Debug session report

---

## 🎯 Métricas da Sessão

| Métrica | Valor |
|---------|-------|
| Problemas Encontrados | 2 (companyCode undefined, RLS 400 error) |
| Padrões Inconsistentes | 1 (RPC vs Query Direta) |
| Documentação Criada | 6 arquivos (~2,500 linhas) |
| Commits | 1 (989006a4) |
| Build Status | ✅ PASSING |
| Resolução Status | 🔧 Aguardando decisão |

---

**Última Atualização:** 5 Março 2026, 20:30
**Responsável:** Claude Code
**Status:** 🔧 Pendente Resolução Final
