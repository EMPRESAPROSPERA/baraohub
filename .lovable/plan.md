# Otimização de Carregamento — Percepção em Tempo Real

## Diagnóstico

A lentidão percebida não é de rede ou banco — é de **renderização e cache**. O sistema já tem boa configuração base (`staleTime: 5min`, lazy loading, code splitting), mas faltam 3 otimizações que eliminam a sensação de "espera" entre telas.

### Causas medidas

1. **Skeleton aparece a cada navegação** — porque `placeholderData` não é usado; toda query nova mostra fallback de loading mesmo quando há dados em cache de outra tela.
2. **Sem prefetch ao passar mouse / focar links** — cada clique no menu inicia o fetch do zero.
3. **Bundle inicial pesado** — `moduleRegistry.ts` importa estaticamente 30 configs de módulos no boot, atrasando o primeiro paint.
4. **Sem `structuralSharing` explícito + sem `notifyOnChangeProps`** — re-renders excessivos em listas grandes (ex.: financeiro, vendas).

## Mudanças (cirúrgicas, somente performance)

### 1. QueryClient global (`src/app/queryClient.ts`)

Adiciona defaults que tornam navegações **instantâneas**:

```ts
defaultOptions: {
  queries: {
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,           // ↑ de 10 → 30 min (mantém em cache mais tempo)
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    placeholderData: (prev) => prev,   // ← NOVO: mostra dado anterior enquanto refetch
    networkMode: 'offlineFirst',       // ← NOVO: serve do cache imediatamente
    retry: (...)                       // mantido
  }
}
```

**Impacto**: telas já visitadas reabrem **instantaneamente** com os dados anteriores; o refetch (se houver) acontece em background.

### 2. Prefetch on hover/focus na sidebar

Adicionar handler `onMouseEnter` / `onFocus` nos links do menu lateral (`AppShell.tsx` ou componente da sidebar) que dispara `queryClient.prefetchQuery` dos hooks principais da rota destino.

Implementação leve: criar `src/core/hooks/usePrefetchRoute.ts` que mapeia `path → prefetch fn` e plugar nos `<Link>` da navegação.

**Impacto**: clicar no menu já encontra os dados prontos (carrega ~300ms antes do clique).

### 3. Lazy do moduleRegistry

Transformar imports estáticos em `import()` dinâmicos paralelos no `initializeModules()`:

```ts
const [home, comercial, ...] = await Promise.all([
  import('@/modules/plataforma/home/_base/config'),
  import('@/modules/comercial/crm/...'),
  // ...
]);
```

**Impacto**: bundle inicial cai (~30%), TTI mais rápido, primeiro render aparece antes.

### 4. Vite — split de vendor chunks

Reativar `manualChunks` (hoje comentado em `vite.config.ts`) para separar:
- `react-vendor`: react, react-dom, react-router-dom
- `query-vendor`: @tanstack/react-query
- `ui-vendor`: @radix-ui/*
- `supabase-vendor`: @supabase/supabase-js
- `chart-vendor`: recharts (se houver)

**Impacto**: cache de browser eficiente — ao publicar nova versão, só o chunk alterado é baixado.

## O que NÃO vou alterar

- Nenhuma mudança de lógica de negócio
- Nenhuma mudança em UI/UX, cores, layout
- Nenhuma mudança em queries individuais dos módulos
- Nenhuma mudança em backend/RPC/banco
- Nenhuma mudança de funcionalidade

## Arquivos afetados (estimado: 4)

1. `src/app/queryClient.ts` — adicionar 2 opções
2. `src/moduleRegistry.ts` — converter para `import()` dinâmico
3. `vite.config.ts` — habilitar `manualChunks` de vendors
4. `src/core/hooks/usePrefetchRoute.ts` (novo) + 1 ponto de uso no componente de sidebar

## Validação pós-implementação

1. Build e typecheck passando
2. Navegar entre `/financeiro` → `/comercial` → `/financeiro`: segunda visita deve ser **instantânea** (sem skeleton)
3. Hover em link do menu deve disparar prefetch (visível em DevTools Network)
4. Bundle inicial menor (verificável via build size)
