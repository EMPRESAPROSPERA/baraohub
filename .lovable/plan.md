## Objetivo

Diminuir a sensação de "loop" / lentidão entre o login e a tela /home renderizada, atacando 3 causas reais identificadas no boot atual:

1. **Prefetch ineficaz**: `main.tsx` adiciona `<link rel="prefetch" href="/home">` — isso faz o browser baixar o `index.html`, **não** o chunk JS da página Home. Não acelera nada.
2. **Skeleton "cheio" duplicado**: `AppShell` mostra um `PageLoader` grande (header + 4 cards + bloco 96) **antes mesmo** das rotas montarem, enquanto `useModulesReady` espera evento (até 1500ms de fallback). Resulta em 2 skeletons em sequência (`PublicRouteLoader` do `providers.tsx` → `PageLoader` do `AppShell` → `PageLoader` do Suspense da Home), reforçando a sensação de "pisca-pisca/loop".
3. **Gate `useModulesReady` bloqueia rotas estáticas**: rotas como `/home`, `/comercial`, `/produtos/*` são definidas estaticamente em `AppShell.tsx` e não dependem de `dynamicRoutes`. Mesmo assim, o gate atrasa o `<Routes>` inteiro até os módulos dinâmicos sinalizarem prontidão. Isso bloqueia desnecessariamente o caminho mais comum pós-login.

## Mudanças propostas

### 1. Prefetch real do chunk da Home (e rotas críticas) — `src/main.tsx`

Substituir o bloco que cria `<link rel="prefetch" href="/home">` (rotas) por um prefetch direto dos **módulos lazy** durante o `requestIdleCallback`. Isso dispara o download dos chunks reais de `Home.tsx`, `CommercialModuleFacade.tsx`, `Estoque.tsx` e `Financeiro.tsx`, que ficarão prontos no cache do Vite quando o usuário navegar.

```ts
requestIdleCallback(() => {
  import('@/modules/plataforma/home/_base/pages/Home');
  import('@/modules/comercial/CommercialModuleFacade');
  import('@/modules/operacional/estoque/nicho/madereira/pages/Estoque');
  import('@/modules/financeiro/contas/pages/Financeiro');
});
```

Resultado esperado: quando o `Suspense` da Home dispara, o chunk já está baixado → render quase instantâneo.

### 2. Skeleton menor e único — `src/app/AppShell.tsx` e `src/app/providers.tsx`

- Trocar o `PageLoader` do gate inicial (`!modulesReady`) por um skeleton mínimo (apenas uma faixa fina no topo + área central vazia com `bg-background`), idêntico visualmente ao `PublicRouteLoader` do `providers.tsx`. Isso evita a transição "skeleton grande → outro skeleton → conteúdo".
- Reaproveitar o mesmo componente em ambos arquivos (extrair para `src/core/ui/components/BootSkeleton.tsx` se ainda não existir, ou inline mínimo).

### 3. Não bloquear rotas estáticas no gate — `src/app/AppShell.tsx`

Remover o `if (!modulesReady) return <PageLoader/>` que envolve o `<Routes>` inteiro. Em vez disso, renderizar o `<Routes>` imediatamente e:

- Deixar o `Suspense fallback={<PageLoader/>}` cobrir o tempo de download de chunk (que será curto graças ao prefetch da etapa 1).
- Renderizar `{dynamicRoutes}` **somente quando** `modulesReady === true`. Enquanto não estiver pronto, renderizar `null` no lugar — rotas estáticas (incluindo `/home`) seguem funcionando normalmente. O catch-all `*` (NotFound) continua, mas como `/home` é estática, não há flash 404 para o caminho pós-login.

```tsx
<Suspense fallback={<MinimalLoader/>}>
  <Routes>
    {/* ... rotas estáticas como hoje ... */}
    {modulesReady ? dynamicRoutes : null}
    <Route path="*" element={<Pages.NotFound />} />
  </Routes>
</Suspense>
```

Isso elimina ~500–1500ms de espera observados no boot atual.

### 4. Reduzir AuthProvider monts (opcional, apenas se 1–3 não bastarem)

Os logs mostram `AuthProvider` montando várias vezes no boot. Causa provável: re-render do `AppProviders` por mudança de `currentPath` derivado de `window.location.pathname` na ramificação `isPublicAuthRoute` vs. shell completo. Não tocar nesta etapa para manter escopo cirúrgico — incluído como item 4 do "out of scope" abaixo.

## Arquivos tocados

- `src/main.tsx` — substituir prefetch de URL por prefetch de chunks lazy.
- `src/app/AppShell.tsx` — skeleton mínimo, remover gate global, renderizar `dynamicRoutes` condicionalmente.
- `src/app/providers.tsx` — alinhar `PublicRouteLoader` com o novo skeleton mínimo (visual unificado).

## Validação

1. Login → /home: medir tempo até render do dashboard. Esperado: redução perceptível e ausência de "double skeleton".
2. Navegar para `/comercial`, `/produtos/estoque`, `/financeiro`: chunks já estarão em cache (prefetch).
3. Smoke test no nicho MOVEIS e MADEIRAS (rotas dinâmicas continuam montando após `modulesReady`).
4. Confirmar que rotas dinâmicas de módulos ainda funcionam (ex.: rotas registradas via `moduleRegistry`).
5. Confirmar que `*` (NotFound) não dispara para `/home` durante o boot inicial.

## Out of scope

- Investigação dos múltiplos mounts do `AuthProvider` (separar em outra tarefa se ainda incomodar após 1–3).
- Mudanças no `bootstrap.ts` / `initializeBaraoHub` (sem ganho proporcional ao risco agora).
- Qualquer alteração no fluxo de orçamentos / produção / PDF (já validado nas sessões anteriores).
