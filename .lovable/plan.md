Plano de correção P0 — tela branca no domínio publicado

Diagnóstico confirmado:
- O preview/live interno está renderizando a aplicação.
- O domínio publicado `baron-uni-nexus.lovable.app` entrega `index.html`, mas a tela fica branca.
- O bundle publicado ainda ficou com dependência circular de chunks:

```text
vendor-BwFq87gR.js  -> importa react-vendor-DsWY5Bfr.js
react-vendor-DsWY5Bfr.js -> importa vendor-BwFq87gR.js
```

Isso mantém o risco de erro de inicialização antes do React montar a tela. Como acontece antes do render, a página aparece totalmente branca até em aba anônima.

Escopo aprovado proposto: somente corrigir o boot/build da aplicação. Sem alterar PDF, UX, orçamento, aprovação, layout ou fluxo de negócio.

1. Corrigir `vite.config.ts`
- Remover o `manualChunks` customizado atual que separa `vendor`, `react-vendor`, `icons-vendor`, `supabase-vendor`, etc.
- Voltar para chunking automático do Vite/Rollup, ou usar uma estratégia mínima sem dependência circular.
- Objetivo: impedir que React e bibliotecas dependentes carreguem em ordem quebrada.

2. Ajustar PWA/cache para forçar atualização limpa
- Atualizar `PWA_RESET_VERSION` em `src/core/utils/pwa.ts` para uma nova versão.
- Isso força limpeza de caches e service workers nos navegadores que já abriram a versão quebrada.
- Manter a regra existente que não registra SW no preview/iframe.

3. Validar build local
- Rodar build de produção.
- Conferir no HTML gerado que os assets existem e que a estrutura de chunks não tem dependência circular óbvia entre `vendor` e `react-vendor`.

4. Validar comportamento esperado
- Preview interno deve continuar abrindo.
- Após Publish/Update, o domínio publicado deve carregar a tela em aba normal e anônima.
- Se algum usuário ainda estiver com cache antigo, o reset PWA deve limpar e recarregar automaticamente.

Arquivos previstos:
- `vite.config.ts`
- `src/core/utils/pwa.ts`

Fora do escopo:
- Não mexer no módulo de orçamento/PDF.
- Não alterar banco de dados.
- Não alterar layout/cores/UX.
- Não refatorar rotas ou módulos além do necessário para remover a tela branca.