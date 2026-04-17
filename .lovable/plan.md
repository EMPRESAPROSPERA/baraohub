
Do I know what the issue is? Sim.

## O problema real
A correção anterior não resolveu porque o erro não está no parser em si nem no worker. O arquivo atual já está assim:
- `import * as pdfjsLib from 'pdfjs-dist'`
- `const pdf = await (pdfjsLib as any).getDocument(...)`

Mesmo assim o preview continua lançando `pdfjsLib.getDocument is not a function`. Isso mostra que, neste fluxo, o módulo importado não está vindo com `getDocument` no topo do namespace.

O que encontrei:
- `pdfjs-dist@3.11.174` no projeto publica entrada principal UMD/AMD (`build/pdf.js`), não ESM puro.
- `public/pdf.worker.min.mjs` existe, então o worker não é o problema.
- `vite.config.ts` ainda exclui `pdfjs-dist` de `optimizeDeps`, o que deixa a interop desse pacote mais instável no preview/dev.
- O erro persistente indica que, no `pagbankParser.ts`, o objeto real provavelmente está em `default` (ou `default.default`), não em `pdfjsLib.getDocument`.

## Correção proposta
1. Em `src/modules/financeiro/contas/utils/pagbankParser.ts`, normalizar a importação do PDF.js antes de usar:
   - testar `pdfjsLib`
   - testar `pdfjsLib.default`
   - testar `pdfjsLib.default.default`
   - usar o primeiro que tiver `getDocument`
   - configurar `GlobalWorkerOptions` nesse objeto resolvido
   - se nada tiver `getDocument`, lançar erro explícito com as chaves do módulo para diagnóstico definitivo
2. Em `vite.config.ts`, remover `pdfjs-dist` de `optimizeDeps.exclude` para o Vite pré-bundlar o pacote e estabilizar a interop no preview.
3. Não tocar na lógica de parsing do PagBank (timestamp, NSU, valores, status).

## Arquivos afetados
- `src/modules/financeiro/contas/utils/pagbankParser.ts`
- `vite.config.ts`

## Validação
- Abrir `/financeiro` e subir o mesmo PDF do PagBank.
- Confirmar que o erro `pdfjsLib.getDocument is not a function` some.
- Confirmar que o preview mostra as vendas identificadas normalmente.
- Confirmar que colunas Bruto / Líquido / Desconto continuam corretas.

## Escopo não alterado
- UI do importador: sem mudança.
- Regras de parsing/conciliação: sem mudança.
- Madeiras: zero impacto; padrão verde preservado.
