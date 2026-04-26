## Problema

Produção (`baron-uni-nexus.lovable.app`) está com tela branca. O console mostra:

```
Uncaught TypeError: Cannot read properties of undefined (reading 'useLayoutEffect')
  at vendor-n8cqaJNB.js:10
```

Isso vem do chunk genérico `vendor` — não do `react-vendor`. Significa que **alguma biblioteca em `node_modules` que importa `React` foi parar no chunk `vendor` e está executando ANTES do chunk `react-vendor`**, então `React` chega como `undefined` e quebra na primeira chamada `React.useLayoutEffect`.

## Causa raiz

No `vite.config.ts` a função `manualChunks` agrupa no `react-vendor` apenas:
- `/react/`, `/react-dom/`, `scheduler`, `react-router`, `@radix-ui`

Tudo o mais que depende de React (ex.: `react-hook-form`, `react-day-picker`, `cmdk`, `vaul`, `sonner`, `react-resizable-panels`, `embla-carousel-react`, `input-otp`, `react-helmet`, `next-themes`, `class-variance-authority` consumers, etc.) cai no `vendor` genérico. Em produção, o `vendor` carrega antes e quebra.

Além disso, o filtro `id.includes('/react/')` falha em pacotes cujo caminho normalizado não tem barra antes (ex.: Windows / pnpm), e não pega `react/jsx-runtime` corretamente em todos os casos.

## Solução (cirúrgica, só `vite.config.ts`)

1. **Reescrever `manualChunks`** para garantir que TODA biblioteca que dependa de React fique no mesmo chunk do React, ou simplesmente desabilitar o split manual e deixar o Rollup decidir (mais seguro).

   Estratégia adotada: manter split por performance, mas com regex robusta e lista de libs React-dependentes explícita:
   - `react-vendor`: `react`, `react-dom`, `react/jsx-runtime`, `scheduler`, `react-router`, `react-router-dom`, `@radix-ui/*`, `react-hook-form`, `@hookform/*`, `react-day-picker`, `cmdk`, `vaul`, `sonner`, `react-resizable-panels`, `embla-carousel-react`, `input-otp`, `react-helmet*`, `next-themes`, `react-error-boundary`
   - Demais chunks (`query-vendor`, `supabase-vendor`, `chart-vendor`, `icons-vendor`, `motion-vendor`) permanecem.
   - Fallback final: `vendor`.

2. **Normalizar `id`** com `id.replace(/\\/g, '/')` antes do match para funcionar em qualquer SO de build.

3. Adicionar `'react/jsx-runtime'` ao `optimizeDeps.include` para evitar regressão em dev.

4. Após o deploy, o usuário precisa **fazer hard refresh** (ou o Service Worker já registrado vai limpar via `autoUpdate` na próxima visita). O `main.tsx` já tem `recoverFromStaleChunk` para auto-reload em chunk error, então usuários antigos serão recuperados automaticamente.

## Fora de escopo (não faço agora)

- Não mexo em PWA, providers, App, rotas, módulos, PDF, modais ou qualquer UI.
- Não removo o split de chunks (continua otimizado).
- Não toco em código de Madeiras/Móveis.

## Validação

- Build de produção (`npm run build`) sem erros.
- Verificar no `dist/assets/` que existe `react-vendor-*.js` contendo radix + react-hook-form + cmdk + sonner + vaul.
- Abrir Published URL → deve carregar sem `useLayoutEffect undefined`.
- Login → Home → navegação básica funciona.

## Arquivos alterados

- `vite.config.ts` (somente `manualChunks` e `optimizeDeps.include`).
