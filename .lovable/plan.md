## Problema

Ao clicar em "Acessar Sistema" (Móveis ou Madeiras) no preview do Lovable, **a URL nem muda** — a tela do login nunca abre. O console mostra repetidos `🏢 Redirecionando para: /auth/moveis` e `[BOOT 30] Index.tsx`, indicando que `navigate()` é chamado mas o React Router não navega.

## Causa raiz

O projeto registra um Service Worker via `vite-plugin-pwa` em `src/core/utils/pwa.ts` (`initPWA()`), e dispara `registration.update()` a cada 30s. Dentro do iframe do preview do Lovable, o Service Worker **intercepta** as navegações de SPA, bloqueando silenciosamente o `navigate("/auth/moveis")`.

A documentação oficial do Lovable diz explicitamente para **não usar Service Workers**, e quando existirem, **desregistrá-los em preview/iframe**. Hoje o projeto não tem esse guard — por isso quebra só no preview, mas funciona em produção.

Confirmação:
- Sintoma só aparece no preview (`id-preview--*.lovable.app`).
- A URL não muda quando `navigate()` é chamado (clássico de SW interceptando).
- Em produção (`app.grupobarao.com.br`) o login abre normalmente.

## Correção mínima

Arquivo único: `src/core/utils/pwa.ts`

Adicionar no início de `initPWA()` um guard que:
1. Detecta se a app está rodando dentro de um `<iframe>` (`window.self !== window.top`).
2. Detecta se o hostname é de preview Lovable (`id-preview--*`, `lovableproject.com`).
3. Em qualquer um desses casos:
   - Desregistra todos os Service Workers existentes.
   - Limpa o cache da API `caches`.
   - **Aborta** o registro de novo SW (`return` antes de `registerSW`).

Em produção (fora de iframe, hostname `app.grupobarao.com.br`), a função continua funcionando exatamente como hoje — nada muda no go-live.

## O que NÃO é tocado

- Nenhum código de autenticação (`AuthContext`, `Auth.tsx`, Supabase).
- Nenhuma rota (`providers.tsx`, `AppShell.tsx`, `routes.ts`).
- Nenhum redirect ou guard (`ProtectedRoute`).
- Nenhum env var ou config Supabase.
- Nenhum repositório, hook ou módulo de negócio.
- `vite.config.ts` permanece igual (PWA segue habilitado para produção).

## Validação após aplicar

1. Abrir o preview do Lovable.
2. Console deve mostrar: `[PWA] Preview/iframe detectado — desregistrando service workers e abortando init`.
3. Clicar em "Acessar Sistema" no card MOVEIS → URL muda para `/auth/moveis` → tela de login do Barão dos Móveis (azul) renderiza.
4. Clicar em "Acessar Sistema" no card MADEIRAS → tela de login do Madeiras (verde).
5. Em produção (`app.grupobarao.com.br`) — após Publish/Update — o SW continua registrado normalmente; nada regride.

## Detalhes técnicos

```ts
// src/core/utils/pwa.ts (início de initPWA)
if (!('serviceWorker' in navigator)) return

const isInIframe = (() => {
  try { return window.self !== window.top } catch { return true }
})()
const hostname = window.location.hostname
const isPreviewHost =
  hostname.includes('id-preview--') ||
  hostname.includes('lovableproject.com')

if (isInIframe || isPreviewHost) {
  navigator.serviceWorker.getRegistrations()
    .then((regs) => regs.forEach((r) => r.unregister()))
    .catch(() => {})
  try {
    caches.keys().then((names) => names.forEach((n) => caches.delete(n)))
  } catch {}
  return  // aborta antes de registrar novo SW
}

// ...resto da função permanece igual
```

Mudança total: ~25 linhas adicionadas no topo de uma única função, zero linhas removidas, zero impacto em produção.
