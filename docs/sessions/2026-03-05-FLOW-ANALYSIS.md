# 🔄 Análise de Fluxo: Por Que os Orçamentos Sumiram

**Data:** 5 de Março de 2026
**Relacionado:** `2026-03-05-QUOTATIONS-LOADING-DEBUG.md`

---

## 🔀 Fluxo de Carregamento de Dados

### Fluxo Normal (Esperado)

```
User Acessa /comercial/orcamentos
  ↓
Comercial.tsx renderiza <SalesModule />
  ↓
SalesModule.tsx lê companyScopeData
  ↓
useCompanyScope() retorna:
  {
    data: {
      companyCode: "MOVEIS"  ← KEY FIELD
    }
  }
  ↓
SalesModule verifica:
  isFurniture = (companyCode === "MOVEIS") → TRUE
  ↓
Carrega furnitureQuotes ✅
  ↓
Renderiza tabela com dados ✅
```

### Fluxo com Problema (Atual)

```
User Acessa /comercial/orcamentos
  ↓
Comercial.tsx renderiza <SalesModule />
  ↓
SalesModule.tsx lê companyScopeData
  ↓
useCompanyScope() retorna:
  {
    data: {
      companyCode: undefined  ← PROBLEMA! 🔴
    }
  }
  ↓
SalesModule verifica:
  isFurniture = (undefined === "MOVEIS") → FALSE
  isWood = (undefined === "MADEIRAS") → FALSE
  ↓
quotes = []  (fallback para array vazio)
  ↓
Renderiza lista vazia ❌
```

---

## 🔍 Rastreamento: Onde o `companyCode` Vem?

### Passo 1: useCompanyScope Hook

**Arquivo:** `src/core/hooks/useCompanyScope.ts:148-150`

```typescript
const effectiveCompanyCode = useMemo(() => {
  return companiesList.find(c => c.id === effectiveCompanyId)?.code ||
         contextQuery.data?.defaultCompanyCode || null;
}, [effectiveCompanyId, companiesList, contextQuery.data]);
```

**Rastreamento:**
```
effectiveCompanyCode
  ↓
companiesList.find(...).code
  ↓
companiesList vem de contextQuery.data?.companies
```

### Passo 2: useCompanyScopeCache Hook

**Arquivo:** `src/core/hooks/useCompanyScopeCache.ts:170-174`

```typescript
companies: (myCompanies || []).map((c: unknown) => ({
  id: c.id,
  name: c.trade_name || 'Sem nome',
  code: c.code  ← ESPERADO AQUI
})),
```

### Passo 3: Fonte de Dados

**Arquivo:** `src/core/hooks/useCompanyScopeCache.ts:160`

```typescript
const { data: myCompanies } = await supabase.rpc('get_user_accessible_companies');
```

**Problema Detectado:**
- RPC pode falhar silenciosamente
- Ou retornar `code: null`
- `myCompanies` fica vazio/undefined
- `companiesList` vira `[]`
- `.find()` retorna `undefined`
- `companyCode` = `undefined` ❌

---

## 📊 Comparação: RPC vs Query Direta

### Modo Impersonação (Funciona) ✅

```typescript
// QUERY DIRETA
const { data: companies } = await supabase
  .from(TABLES.CORE_COMPANIES)
  .select('id, trade_name, fantasy_name, code')
  .in('id', companyIds);

// Retorna:
// [{id: "...", trade_name: "...", code: "MOVEIS"}, ...]

// Resultado:
companies.map(c => ({...c}))  // ✅ code está lá
```

### Modo Normal (Problema) ❌

```typescript
// RPC
const { data: myCompanies } = await supabase.rpc('get_user_accessible_companies');

// Esperado retorna:
// [{id: "...", trade_name: "...", code: "MOVEIS"}, ...]

// MAS: RPC pode falhar silenciosamente
// myCompanies = []  ❌
// myCompanies = undefined  ❌
// myCompanies[0].code = null  ❌

// Resultado:
myCompanies?.map(c => ({...c}))  // ❌ undefined ou code vazio
```

---

## 🔐 Problema de RLS

### Por Que a Nova Query Falha

**URL da Query:**
```
GET /rest/v1/vw_core_companies?
  select=id,trade_name,fantasy_name,code,is_default&
  id=in.(ca5a72d0-55af-4367-bb99-255b2c43c580,f7e8d9c0-1234-5678-9abc-def012345678)

RESPONSE: 400 Bad Request
```

**Causa:**
```
vw_core_companies (view com RLS)
  ↓
RLS Policy: USING (hub_company_id = auth.jwt() -> 'company_id'::text::uuid)
  ↓
Quando tenta filtrar por id=in.(...)
  ↓
RLS verifica se id está no escopo da empresa do usuário
  ↓
Supabase não consegue processar o filtro complexo
  ↓
Retorna 400 Bad Request 🔴
```

### Por Que RPC Funciona

```
supabase.rpc('get_user_accessible_companies')
  ↓
RPC é uma função PostgreSQL no backend
  ↓
Função ja tem a lógica:
  - Obtém user_id do JWT
  - Query as empresas do usuário
  - Aplica RLS internamente
  - Retorna dados já filtrados
  ↓
Sem necessidade de filtro client-side
  ↓
Funciona! ✅
```

---

## 🌳 Diagrama em Árvore de Decisão

```
useCompanyScopeCache inicializa
  │
  ├─ realUserQuery = buscar perfil real ✅
  │  └─ Sempre funciona
  │
  └─ contextQuery = buscar dados de contexto
     │
     ├─ SE impersonatedUserId AND isRealSuperAdmin:
     │  │
     │  ├─ MODO: Impersonação
     │  │
     │  ├─ buscar targetProfile
     │  ├─ buscar userCompanies (CORE_USER_COMPANIES)
     │  ├─ buscar companies (CORE_COMPANIES)  ← Query Direta ✅
     │  │
     │  └─ RESULTADO: companies com code ✅
     │
     └─ ELSE:
        │
        ├─ MODO: Real User
        │
        ├─ buscar profile
        ├─ buscar myCompanies via RPC ← Aqui estava o problema ❌
        │
        └─ RESULTADO: myCompanies com code (esperado) ❌
```

---

## 📈 Sequência Temporal

### Timeline do Bug

```
Sessão Anterior:
  - RPC funcionava normalmente
  - companiesList preenchido corretamente
  - companyCode carregava "MOVEIS" ou "MADEIRAS"
  - Orçamentos apareciam ✅

Sessão Atual (após refactor):
  - Alteração em useCompanyScopeCache.ts
  - Tentativa de padronizar queries (RPC → Query Direta)
  - Query Direta falha com 400 (RLS policy)
  - companiesList fica vazio
  - companyCode fica undefined
  - SalesModule não sabe qual é o nicho
  - quotations array vira []
  - Página fica vazia ❌
```

---

## 🔗 Dependências e Relacionamentos

```
SalesModule
  ↓ depende de
useCompanyScope
  ↓ computa
effectiveCompanyCode
  ↓ usa
companiesList (de contextQuery)
  ↓ vem de
useCompanyScopeCache
  ↓ retorna
companies array
  ↓ obtém de
RPC 'get_user_accessible_companies'
  ↓
Supabase Backend
```

---

## 🎯 Matriz de Soluções

| Solução | Risco | Complexidade | Tempo | Recomendação |
|---------|-------|--------------|-------|--------------|
| **Opção 1: Voltar RPC** | Baixo | Baixa | 5 min | ⭐⭐⭐⭐⭐ |
| **Opção 2: Tabela Base** | Médio | Baixa | 5 min | ⭐⭐⭐ |
| **Opção 3: Memory Filter** | Alto | Médio | 15 min | ⭐⭐ |
| **Opção 4: Fixar RLS Policy** | Alto | Alta | 1h | ⭐ |

---

## 📝 Checklist de Resolução

### Antes de Implementar
- [ ] Decidir qual opção usar
- [ ] Revisar RLS policies (se aplicável)
- [ ] Preparar rollback plan

### Durante Implementação
- [ ] Implementar mudança
- [ ] Verificar TypeScript
- [ ] Compilar com `npm run build`
- [ ] Limpar cache do navegador

### Testes
- [ ] Acessar `/comercial/orcamentos`
- [ ] Verificar console (sem 400 errors)
- [ ] Listar orçamentos (deve aparecer dados)
- [ ] Trocar empresa (dados devem atualizar)
- [ ] Testar ambos módulos (moveis + madeiras)

### Finalização
- [ ] Commit das mudanças
- [ ] Documentar decisão
- [ ] Atualizar memória do projeto

---

## 🔬 Análise Root Cause

### 5 Porquês

```
P1: Por que os orçamentos não carregam?
R1: companyCode é undefined

P2: Por que companyCode é undefined?
R2: companiesList está vazio

P3: Por que companiesList está vazio?
R3: contextQuery.data?.companies retorna []

P4: Por que companies é vazio?
R4: RPC 'get_user_accessible_companies' falha ou retorna vazio

P5: Por que a RPC pode falhar?
R5: Mudança no padrão de queries causou inconsistência + tentativa de usar query direta com RLS bloqueando
```

**Root Cause:** Inconsistência entre modo impersonação (query direta) e modo normal (RPC) + tentativa de padronizar sem considerar RLS policies.

---

## 💡 Lições Aprendidas

1. ✅ **RPC vs Query Direta:** Entender quando cada um é apropriado
2. ✅ **RLS Policies:** Sempre considerar na hora de fazer queries
3. ✅ **Silenciar Falhas:** RPC pode falhar silenciosamente, query direta dá erro explícito
4. ✅ **Padrões Inconsistentes:** Perigosos quando lidam com dados críticos
5. ✅ **Testes:** Testar logo após mudanças em hooks críticos

---

## 📚 Referências

**Documentos Relacionados:**
- `2026-03-05-QUOTATIONS-LOADING-DEBUG.md` - Detalhes técnicos completos
- `DATABASE_SCHEMA_DIAGRAM.md` - Schema de CORE_COMPANIES e CORE_USER_COMPANIES
- `MODULES_QUICK_REFERENCE.md` - Como as queries devem funcionar

**Código-Fonte:**
- `src/core/hooks/useCompanyScope.ts` - Orquestrador
- `src/core/hooks/useCompanyScopeCache.ts` - Fonte de dados
- `src/modules/comercial/vendas/nicho/madereira/SalesModule.tsx` - Consumidor
- `src/integrations/supabase/types.ts` - Tipos RPC

---

**Atualização:** 5 Março 2026
**Status:** 🔧 Awaiting Resolution Decision
**Próximo Passo:** Implementar Opção 1 (Voltar para RPC) ou Opção 2 (Tabela Base)
