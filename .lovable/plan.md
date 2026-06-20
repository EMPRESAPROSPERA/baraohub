
## Diagnóstico (root cause)

O “piscar” a cada tela dentro de `/comercial/...` é causado por **remontagens em cascata + fallbacks de skeleton sobrepostos**, não por um bug visual isolado. Três causas se somam:

1. **Rotas fragmentadas em `src/app/AppShell.tsx` (linhas 85–140).**
   Cada sub-rota (`/comercial/indicadores`, `/comercial/orcamentos/*`, `/comercial/clientes`, `/comercial/configuracoes`, etc.) é declarada como um `<Route>` separado apontando para o mesmo `<Pages.Comercial />`. O React Router enxerga elementos diferentes por path e **desmonta/remonta** o lazy `CommercialModuleFacade` a cada troca de aba/URL. Isso dispara:
   - Skeleton do `<Suspense fallback={<PageLoader/>}>` do AppShell.
   - Em seguida o `<PageLoader/>` interno do `CommercialModuleFacade`.
   - Em seguida o spinner do `Comercial.tsx` (`if (companyScopeLoading) …`).
   Três fallbacks visuais um após o outro = sensação de “piscar”.
   Os logs confirmam: `[CommercialFacade] 🚀 Roteando para nicho: MOVEIS` aparece 4× seguidos e o session replay registra `skeleton loader/layout structure was added to the page` exatamente após `navigate` para `/comercial/orcamentos/clientes`.

2. **`CommercialModuleFacade` mostra `<PageLoader/>` sempre que `useCompanyScope().isLoading` é `true`** (linhas 29–33). Como `useCompanyScope` combina `contextQuery.isLoading || realUserQuery.isLoading`, qualquer refetch silencioso (foco de janela, invalidate, sync de empresa) repinta o skeleton inteiro mesmo com a empresa já resolvida.

3. **`useCompanyScope` não memoiza o objeto `data` retornado** (`src/core/hooks/useCompanyScope.ts` linha 169). Cada render gera nova referência → `useEffect`s consumidores (`[Comercial] 🔄 Empresa mudou - invalidando cache`, `[Comercial] 🎯 Módulo de Orçamentos Ativo`, `[Comercial] 🔄 Scope Status` em `Comercial.tsx` linhas 142–180) reagem com frequência maior que o necessário, invalidando queries do módulo (`quotations`, `quotes`, `customers`, `commercial_leads`) sem motivo, o que reabre estados de loading nos filhos.

Escopo: **apenas Comercial Móveis** (nicho ativo). Não toca em Madeiras (congelado), não altera lógica de negócio, RLS ou backend — só camada de roteamento/apresentação e estabilidade de referência do hook compartilhado.

## Plano de correção

### 1. Consolidar rotas do Comercial em uma única entrada (mantém Facade montado)
Arquivo: `src/app/AppShell.tsx`

Substituir o bloco das linhas 85–140 (12 `<Route>` separados apontando para `<Pages.Comercial />`) por **uma única** rota wildcard:

```tsx
<Route path={`${ROUTES.COMERCIAL}/*`} element={
  <ProtectedRoute>
    <Pages.Comercial />
  </ProtectedRoute>
} />
```

Efeito: ao navegar entre `/comercial/indicadores`, `/comercial/orcamentos`, `/comercial/orcamentos/clientes`, `/comercial/configuracoes`, o elemento de rota é o **mesmo** — React Router não desmonta o `CommercialModuleFacade` nem o `Comercial.tsx`. O roteamento interno por aba já é feito por `Comercial.tsx` via `location.pathname` (linhas 100–133), então nada de lógica precisa mudar. Os `<Route>` específicos preservados em outro bloco (`/comercial/crm`, `/comercial/atendimento-live`, `/comercial/vendas`, `/comercial/disparo`, `/comercial/indicadores` linhas 233–267, `/comercial/pdf-designer*`, `/comercial/document-editor*`) **permanecem intocados** porque renderizam páginas diferentes; a wildcard `/comercial/*` só captura o que não casa antes (ordem de declaração das rotas no arquivo já garante isso — vamos manter as específicas declaradas antes da wildcard ou converter usando React Router v6 ranking, que naturalmente prefere a rota mais específica).

Cuidado: hoje existe `<Route path="/comercial/indicadores">` apontando para `<Pages.IndicadoresPage />` (linha 261) **e** outro mais acima apontando para `<Pages.Comercial />` (linha 91). Como já é uma duplicação que o React Router resolve por ordem/specificity, vamos preservar o comportamento atual: manter a rota da linha 261 e remover a duplicata da linha 91 (que estava sendo sombreada de qualquer forma).

### 2. Tornar o `CommercialModuleFacade` resiliente a refetch
Arquivo: `src/modules/comercial/CommercialModuleFacade.tsx`

- Trocar `if (isLoading) return <PageLoader/>` por: só mostrar `PageLoader` quando **não há** `companyData?.companyId` ainda (boot inicial). Em refetches silenciosos posteriores o componente já renderizado continua na tela.
- Manter o `<Suspense fallback={<PageLoader/>}>` (cobre apenas o chunk lazy na primeira carga).
- Remover o `console.log` que executa em todo render (ou movê-lo para `useEffect` com dep `[businessType]`) para reduzir ruído sem efeito visual.

### 3. Estabilizar referência de `data` em `useCompanyScope`
Arquivo: `src/core/hooks/useCompanyScope.ts` (linhas 167–185)

Envolver o objeto retornado em `useMemo` com dependências primitivas:

```ts
const data = useMemo(() => ({
  userId: contextQuery.data?.userId || realUserQuery.data?.id || '',
  companyId: effectiveCompanyId,
  companyCode: effectiveCompanyCode,
  role: effectiveRole,
  status: contextQuery.data?.status,
  isImpersonating: !!(impersonatedRole || impersonatedUserId),
}), [
  contextQuery.data?.userId, realUserQuery.data?.id,
  effectiveCompanyId, effectiveCompanyCode, effectiveRole,
  contextQuery.data?.status, impersonatedRole, impersonatedUserId,
]);

return { data, isLoading, isCompanyScopeReady, isAdmin: isAdminEffective, isRealAdmin, isRealSuperAdmin, companies: companiesList, setCompanyId, setImpersonation };
```

Sem mudar nenhum valor de saída — só impede que consumidores reajam por mudança de referência. Memória `Móveis CONGELADO` continua respeitada: a estabilização não muda comportamento, apenas evita re-renders.

### 4. Reduzir invalidate redundante em `Comercial.tsx`
Arquivo: `src/modules/comercial/crm/nicho/madereira/pages/Comercial.tsx` (linhas 142–180)

- Guardar `previousCompanyIdRef = useRef<string|null>(null)` e só disparar `invalidateQueries` quando `companyScopeData.companyId !== previousCompanyIdRef.current && previousCompanyIdRef.current !== null` (i.e., troca real entre empresas, não o primeiro set). Atualizar a ref no final do effect.
- Manter os `console.log` de debug, mas dentro do mesmo guard, para parar o ruído.

Isso evita que o primeiro mount invalide caches que o `SalesModule` acabou de popular (o que hoje deixa as listas em loading logo após abrir a tela).

## Verificação

1. `rg -n "Pages.Comercial" src/app/AppShell.tsx` deve retornar apenas a rota wildcard `/comercial/*` + as rotas específicas preservadas (CRM, vendas, indicadores, etc.).
2. Abrir Móveis em `/comercial/indicadores`, alternar para `/comercial/orcamentos`, `/comercial/orcamentos/clientes`, `/comercial/configuracoes` e voltar. Esperado nos logs:
   - `[CommercialFacade] 🚀 Roteando para nicho: MOVEIS` aparece **uma vez** por sessão (não 4×).
   - `[Comercial] 🔄 Empresa mudou - invalidando cache` **não** dispara em navegação interna.
3. Visualmente: nenhum skeleton/spinner aparece ao trocar de aba dentro de Comercial; só na primeira entrada do módulo.
4. `npm run typecheck` + smoke manual em Madeiras (`/comercial` para garantir que o nicho verde continua abrindo normalmente — mesma página `Comercial.tsx` é compartilhada).

## Fora de escopo (explicitamente não tocar)

- Lógica de Madeiras (`Móveis CONGELADO` 26/04/2026 → respeitado; mudanças aqui não alteram comportamento Madeiras, só estabilidade de mount/refs).
- Rotas `/comercial/crm`, `/comercial/vendas`, `/comercial/disparo`, `/comercial/pdf-designer*`, `/comercial/document-editor*`, `/comercial/atendimento-live`, `/comercial/indicadores` que apontam para páginas dedicadas (linhas 233–289).
- Dynamic routes, módulos registry, RLS, edge functions, schema.
- Estilos, design tokens, componentes de UI.
