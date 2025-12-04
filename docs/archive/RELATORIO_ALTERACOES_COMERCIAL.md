# Relatório de Alterações - Módulo Comercial (Últimas 115 Atualizações)

## Data: 2025-01-31

### Resumo Executivo
Nas últimas 115 atualizações do git, foram implementadas mudanças significativas no módulo comercial relacionadas a orçamentos (quotation/orçamento). As alterações focaram em:
- Refatoração de queries para melhor performance
- Implementação de controle de acesso baseado em roles
- Separação de queries para evitar ambiguidade
- Melhorias na gestão de dados

---

## Commits Principais Analisados

### 1. Commit `4855890` - "Refactor QuotationModule to streamline data retrieval and enhance role-based access"
**Data:** 2025-11-10 15:05:56  
**Autor:** Cazula

#### Arquivos Alterados:
- `src/modules/crm/comercial/vendas/components/QuotationModule.tsx` (145 linhas alteradas)
- `CORRECAO_QUOTATION_MODULE_2025-01-31.md` (novo arquivo)

#### Mudanças Principais:

##### A. Remoção da Query de Role Separada
**ANTES:**
```typescript
// Buscar role do usuário
const { data: userRole } = useQuery({
  queryKey: ['user-role'],
  queryFn: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data } = await supabase
      .from('core_user_roles')
      .select('role')
      .eq('user_id', user.id)
      .single();
    return data?.role;
  }
});
```

**DEPOIS:**
```typescript
const { data: companyData, isAdmin } = useCompanyScope();
const userCompany = companyData?.companyId;
const userRole = companyData?.role;
```

**Impacto:** ✅ Redução de queries desnecessárias, melhor performance

##### B. Mudança na Query de Orçamentos - Filtro Condicional por Role
**ANTES:**
```typescript
const { data, error } = await supabase
  .from(TABLES.ORCAMENTOS_PROPOSTAS)
  .select(`*, mod_comercial_clientes(*), mod_comercial_orcamentos_itens(*)`)
  .eq('hub_company_id', companyData.companyId)
  .eq('quote_type', 'furniture')
  .order('created_at', { ascending: false });
```

**DEPOIS:**
```typescript
let query = supabase
  .from(TABLES.ORCAMENTOS_PROPOSTAS)
  .select('*')
  .eq('quote_type', 'furniture');

// Aplicar filtro de empresa apenas se NÃO for superadmin
if (!isAdmin && userCompany) {
  query = query.eq('hub_company_id', userCompany);
}

const { data: quotes, error } = await query.order('created_at', { ascending: false });
```

**Impacto:** ⚠️ **MUDANÇA CRÍTICA** - Superadmins agora veem TODOS os orçamentos, não apenas da empresa

##### C. Separação de Queries (Itens e Clientes)
**ANTES:** Usava JOINs com `mod_comercial_clientes(*)` e `mod_comercial_orcamentos_itens(*)`

**DEPOIS:** 
- Busca orçamentos primeiro (sem join)
- Busca itens separadamente por `quote_id`
- Busca clientes separadamente por `customer_id`
- Agrupa dados no código usando Maps

**Código adicionado:**
```typescript
// Buscar itens separadamente
const quoteIds = quotes.map(q => q.id);
const { data: items } = await supabase
  .from(TABLES.ORCAMENTOS_ITENS)
  .select('*')
  .in('quote_id', quoteIds);

// Agrupar itens por quote_id
const itemsByQuoteId = new Map<string, any[]>();
items.forEach(item => {
  if (!itemsByQuoteId.has(item.quote_id)) {
    itemsByQuoteId.set(item.quote_id, []);
  }
  itemsByQuoteId.get(item.quote_id)!.push(item);
});

// Buscar clientes separadamente
const customerIds = quotes.map(q => q.customer_id).filter(Boolean) as string[];
const { data: customersData } = await supabase
  .from(TABLES.CLIENTES)
  .select('id, name, phone, email')
  .in('id', customerIds);
```

**Impacto:** ⚠️ **MUDANÇA ESTRUTURAL** - Pode afetar performance se houver muitos orçamentos/itens

##### D. Mudança na Condição `enabled` da Query
**ANTES:**
```typescript
enabled: !!companyData?.companyId
```

**DEPOIS:**
```typescript
enabled: (!!userCompany || isAdmin === true) && companyData !== undefined
```

**Impacto:** ⚠️ Query agora pode rodar mesmo sem `userCompany` se for superadmin

---

### 2. Commit `3477300` - "Refactor Quotation and Work Order components to improve data handling and role-based access"
**Data:** 2025-11-10 14:59:16  
**Autor:** Cazula

#### Arquivos Alterados:
- `src/modules/crm/comercial/vendas/components/QuotationModule.tsx` (17 linhas)
- `src/modules/crm/comercial/vendas/components/WoodQuotationModule.tsx` (90 linhas)
- `src/modules/erp/producao/components/WorkOrderDialog.tsx` (113 linhas)
- Vários arquivos de documentação MD

#### Mudanças Principais no WoodQuotationModule:

##### A. Mesmas Alterações de Role e Filtro
Similar ao QuotationModule:
- Uso direto de `useCompanyScope()`
- Filtro condicional: superadmins veem todos, outros veem apenas da empresa
- Queries separadas em vez de JOINs

**Código específico:**
```typescript
// Superadmin pode ver TODOS os orçamentos (sem filtro de empresa)
// Usuários normais só veem orçamentos da sua empresa
if (userRole !== 'superadmin' && userCompany) {
  query = query.eq('hub_company_id', userCompany);
}
```

##### B. Separação de Queries de Itens
Similar ao QuotationModule - busca itens separadamente e agrupa.

---

## ⚠️ POSSÍVEIS CAUSAS DOS 58 ERROS

### 1. **Problemas com Tipos TypeScript**
Com a mudança de JOINs para queries separadas, os tipos podem não estar alinhados:
- `quote_items` pode estar como `undefined` ou tipo diferente
- `customer_name`, `customer_phone`, `customer_email` podem estar faltando em alguns casos

### 2. **Problemas com Filtros Condicionais**
A condição `if (!isAdmin && userCompany)` pode resultar em:
- `isAdmin` sendo `undefined` ou `null` em alguns casos
- Superadmins vendo dados que não deveriam ver
- Usuários normais não vendo dados que deveriam ver

### 3. **Problemas com Agrupamento de Dados**
O uso de `Map` para agrupar itens pode ter problemas se:
- `quote_id` não existir ou estiver como `null`
- A estrutura de dados retornada for diferente do esperado

### 4. **Problemas com Condição `enabled`**
A nova condição `enabled: (!!userCompany || isAdmin === true) && companyData !== undefined` pode:
- Executar query quando `companyData` ainda está carregando
- Não executar quando deveria para superadmins

### 5. **Problemas com Variáveis Não Definidas**
Uso de `userRole` e `userCompany` que podem estar `undefined`:
- `userRole === 'superadmin'` pode falhar se `userRole` for `undefined`
- `userCompany` sendo usado em comparações sem verificação adequada

---

## 📋 CHECKLIST DE VERIFICAÇÃO

### Para Identificar os Erros:
1. ✅ Executar `npm run build` e verificar erros TypeScript
2. ✅ Executar `npm run lint` e verificar erros ESLint
3. ✅ Verificar console do navegador por erros em runtime
4. ✅ Verificar se `useCompanyScope()` retorna os dados esperados
5. ✅ Verificar se as queries separadas estão retornando dados corretos
6. ✅ Verificar se o agrupamento de dados está funcionando corretamente

### Verificações Específicas:
- [ ] `isAdmin` está definido e funcionando corretamente?
- [ ] `userRole` está sendo retornado corretamente por `useCompanyScope()`?
- [ ] As queries separadas de itens e clientes estão funcionando?
- [ ] O agrupamento com `Map` está correto?
- [ ] Os tipos TypeScript estão alinhados com as novas estruturas?

---

## 🔧 RECOMENDAÇÕES

### 1. Verificar `useCompanyScope()` Hook
```typescript
// Verificar se retorna isAdmin corretamente
const { data: companyData, isAdmin } = useCompanyScope();
console.log('Company Data:', companyData);
console.log('Is Admin:', isAdmin);
console.log('Role:', companyData?.role);
```

### 2. Adicionar Verificações Defensivas
```typescript
// Adicionar verificações antes de usar variáveis
if (!isAdmin && !userCompany) {
  console.warn('Usuário sem empresa e não é admin');
  return [];
}
```

### 3. Verificar Tipos TypeScript
```typescript
// Garantir que quote_items sempre existe
quote_items: itemsByQuoteId.get(quote.id) || [],
```

### 4. Adicionar Tratamento de Erros
```typescript
if (itemsError) {
  console.error('Erro ao buscar itens:', itemsError);
  // Não falhar completamente, continuar com array vazio
}
```

---

## 📊 IMPACTO DAS MUDANÇAS

### Positivo:
- ✅ Menos queries desnecessárias (remoção da query de role)
- ✅ Melhor controle de acesso baseado em roles
- ✅ Evita problemas de ambiguidade com JOINs
- ✅ Código mais explícito e fácil de debugar

### Negativo/Risco:
- ⚠️ Possível perda de performance com múltiplas queries
- ⚠️ Complexidade aumentada com agrupamento manual
- ⚠️ Maior chance de erros se dados não estiverem completos
- ⚠️ Mudança de comportamento para superadmins (veem todos os dados)

---

## 🎯 PRÓXIMOS PASSOS

1. **Identificar os 58 erros específicos** executando build/lint
2. **Verificar se `useCompanyScope()` está funcionando corretamente**
3. **Adicionar verificações defensivas** para evitar erros em runtime
4. **Corrigir tipos TypeScript** para refletir as novas estruturas
5. **Testar o comportamento** com diferentes roles de usuário


