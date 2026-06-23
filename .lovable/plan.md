
## Diagnóstico (causa raiz)

A lista `/comercial/orcamentos/lista` renderiza `WoodQuotationModule` para Madeiras alimentado pelo hook `useWoodQuotes(isWood)` em `SalesModule.tsx:67`. Esse hook usa `useCompanyScope().data.companyId` direto:

```ts
// useWoodQuotes.ts
const userCompany = companyData?.companyId;
SalesRepository.list({ companyId: userCompany, type: 'wood' })
```

E o repositório (fallback Supabase) filtra:

```ts
.eq('hub_company_id', companyId)
.eq('quote_type', 'wood')
```

**Verificação no banco confirma que os dados existem:**
- MADEIRAS (`ca5a72d0-…`) → **60** wood quotes
- MOVEIS (`f7e8d9c0-…`) → **1** wood quote, **47** furniture

**Causa raiz — mesmo bug que já corrigimos no wizard "Orçamento Móveis":** divergência entre `companyCode` e `companyId` vindo de `useCompanyScope`. Quando `localStorage.currentCompanyId` aponta para MOVEIS mas o `companyCode` ativo é MADEIRAS (ou durante a janela de carregamento), o hook envia `hub_company_id=MOVEIS_ID` + `quote_type=wood` → retorna **1** registro (ou **0**), e Madeiras aparece "sem orçamentos".

No fix anterior aplicamos a derivação `companyCode → companyId via companies` apenas no `SalesQuotationDialog`. Os hooks de listagem (`useWoodQuotes` / `useFurnitureQuotes`) ficaram fora do escopo e continuam consumindo o `companyId` cru — daí o sintoma agora visível em Madeiras.

## Correção cirúrgica (3 arquivos, diff mínimo)

### 1. `src/modules/comercial/vendas/nicho/madereira/hooks/useWoodQuotes.ts`
Aceitar `companyId` opcional por parâmetro. Se vier, usa-o; senão mantém o `companyData?.companyId` atual (compatibilidade):

```ts
export function useWoodQuotes(enabled = true, companyIdOverride?: string) {
  const { data: companyData, isAdmin } = useCompanyScope();
  const userCompany = companyIdOverride || companyData?.companyId;
  // ...resto idêntico (queryKey inclui userCompany)
}
```

### 2. `src/modules/comercial/vendas/nicho/madereira/hooks/useFurnitureQuotes.ts`
Mesmo patch (parâmetro `companyIdOverride` opcional).

### 3. `src/modules/comercial/vendas/nicho/madereira/SalesModule.tsx`
Já temos `companyScopeCompanies` exposto e a derivação foi aplicada para o wizard. Reusar a mesma `resolvedCompanyId` para os dois hooks:

```tsx
const resolvedCompanyId = React.useMemo(() => {
  const byCode = companyScopeCompanies?.find(
    c => (c.code || '').toUpperCase() === companyCode
  )?.id;
  return byCode || companyScopeData?.companyId || '';
}, [companyScopeCompanies, companyCode, companyScopeData?.companyId]);

const { data: woodQuotes = [], isLoading: woodLoading, refetch: refetchWood } =
  useWoodQuotes(isWood, resolvedCompanyId);
const { data: furnitureQuotes = [], isLoading: furnitureLoading, refetch: refetchFurniture } =
  useFurnitureQuotes(isFurniture, resolvedCompanyId);
```

> Observação: a `resolvedCompanyId` já foi adicionada anteriormente no `SalesModule.tsx` para o `SalesQuotationDialog`. Se já estiver presente, só reaproveitamos; não duplicamos.

## O que NÃO será alterado (respeita freeze de Móveis e escopo)

- `useCompanyScope.ts` — intocado.
- `SalesRepository.ts` / Supabase fallback — intocados.
- `QuotationModule.tsx` (Móveis) e `WoodQuotationModule.tsx` — intocados internamente; apenas recebem `quotes` corretos via prop, como já recebem hoje.
- RLS, views, edge functions, schema — **zero** mudança.
- Comportamento de Móveis: para usuários com `currentCompanyId=MOVEIS_ID` e `companyCode=MOVEIS`, `resolvedCompanyId` resolve para o mesmo MOVEIS_ID atual → **comportamento idêntico**. A correção só age quando havia mismatch (que é justamente o bug).

## Validação pós-deploy

1. Logar como usuário Madeiras → `/comercial/orcamentos/lista` deve listar ~60 orçamentos (status mistos: sent, won, draft).
2. Trocar no seletor superior para Móveis (mesma sessão) → lista muda para ~47 orçamentos furniture.
3. Forçar `localStorage.setItem('currentCompanyId', 'f7e8d9c0-1234-5678-9abc-def012345678')` e abrir o app com seletor Madeiras → ainda deve listar os 60 wood (não 1).
4. Console: `[SalesRepository] 🔄 Usando fallback Supabase direto` (esperado em produção sem NestJS).

## Risco

Mínimo. Parâmetro novo é opcional e default-compatible. Se `companyScopeCompanies` ainda não tiver carregado, `resolvedCompanyId` cai no `companyScopeData?.companyId` (mesmo comportamento de hoje). `queryKey` inclui o `userCompany` resolvido, então a invalidação/cache do React Query continua correta.

**Entregável:** 1 commit, 3 arquivos, diff total < 25 linhas.
