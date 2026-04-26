Correção cirúrgica P0 — destravar build de produção bloqueado por terser ausente.

Escopo
- Alterar somente `vite.config.ts`.
- Não mexer em catálogo, produto, orçamento, Supabase, repositórios, hooks ou qualquer outro arquivo.
- Não instalar nenhuma dependência nova.
- Não refatorar e não alterar lógica de negócio.

Diagnóstico confirmado
- Produção (`app.grupoobarao.com.br`) ainda serve:
  - `index-DG4orkuv.js`
  - `Catalogo-DckkUkIr.js`
- Bundle publicado ainda contém `nexus-api` e não contém `[P0 FIX]`.
- `vite.config.ts` força `build.minify: 'terser'`.
- `require.resolve('terser')` falha com `MODULE_NOT_FOUND`.
- `terser` não é dependência raiz do `package.json` e não existe em `node_modules/terser`.
- Vite 5 trata `terser` como dependência opcional e quebra o build de produção com `terser not found` quando ele é exigido mas não está instalado, o que explica o build novo nunca ser publicado.

Mudança exata no `vite.config.ts` (apenas o bloco de minificação)

Antes
```ts
  // OTIMIZAÇÃO FASE 3: Build otimizado para produção
  build: {
    target: 'es2020',
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: mode === 'production', // Remove console.log em produção
        drop_debugger: true,
        pure_funcs: mode === 'production' ? ['console.log', 'console.info'] : [],
      },
    },
    rollupOptions: {
```

Depois
```ts
  // OTIMIZAÇÃO FASE 3: Build otimizado para produção
  build: {
    target: 'es2020',
    // P0 FIX: trocado de 'terser' para 'esbuild' porque o pacote opcional
    // `terser` não estava instalado, fazendo o build falhar com
    // "terser not found" e impedindo o Publish/Update.
    // esbuild é o minificador padrão do Vite 5 e não exige dependência extra.
    minify: 'esbuild',
    // terserOptions removidas — não se aplicam quando minify !== 'terser'.
    rollupOptions: {
```

Nada mais no arquivo é tocado: PWA, alias, dedupe, optimizeDeps, plugins e demais blocos permanecem idênticos.

Validação após a edição
1. Rodar `bun run build`.
2. Se o build falhar com um erro novo de import (ex.: `Could not resolve ...`), eu paro e reporto a mensagem exata e o arquivo, sem corrigir nada além disso sem nova autorização.
3. Se o build passar, confirmar:
   - `dist/` foi gerado.
   - Existe novo `dist/assets/index-*.js` com hash diferente de `DG4orkuv`.
   - Existe novo `dist/assets/Catalogo-*.js` com hash diferente de `DckkUkIr`.
   - O bundle local não contém mais a string `nexus-api` em chamadas para `/products`.

Entregáveis ao final
- Antes/depois do `vite.config.ts` (somente bloco de minificação).
- Resultado do build (sucesso ou erro).
- Se apareceu erro novo, qual é exatamente.
- Confirmação se está liberado para você acionar Publish → Update.

Após sua aprovação eu saio do modo Plan, aplico a edição e executo o build.