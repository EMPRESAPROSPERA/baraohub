
## Causa-raiz
O parser `pagbankParser.ts` faz `await import('pdfjs-dist')` e tenta resolver `mod.getDocument` ou `mod.default.getDocument`. No build atual do Vite, `pdfjs-dist` v3 expõe `getDocument` apenas via subpath `pdfjs-dist/build/pdf` (ou `pdfjs-dist/legacy/build/pdf`). O import root retorna um módulo sem `getDocument`, disparando o throw na linha 60.

## Correção (cirúrgica, 1 arquivo)

**Arquivo:** `src/modules/financeiro/contas/utils/pagbankParser.ts`

Trocar o `loadPdfjs()` para importar diretamente do entrypoint correto e usar a versão legacy (compatível com bundlers e sem depender de worker module ESM):

```ts
async function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      // @ts-ignore - subpath sem types
      const lib: any = await import('pdfjs-dist/legacy/build/pdf');
      if (!lib?.getDocument) {
        throw new Error('pdfjs-dist getDocument não encontrado');
      }
      if (lib.GlobalWorkerOptions) {
        lib.GlobalWorkerOptions.workerSrc = WORKER_CDN;
      }
      return lib;
    })();
  }
  return pdfjsPromise;
}
```

Fallback de segurança: se `pdfjs-dist/legacy/build/pdf` falhar (resolve), tentar `pdfjs-dist/build/pdf` em catch.

Manter o `WORKER_CDN` apontando para `pdf.worker.min.js` v3.11.174 (já configurado).

## Escopo NÃO alterado
- Lógica de parsing (timestamps, NSU, valores) intacta.
- UI do importador, hooks, migrations, Madeiras: zero mudança.

## Validação
1. Reabrir aba PagBank em `/financeiro` → Importar.
2. Subir o PDF de exemplo → console deve mostrar "Encontradas N vendas Aprovadas" sem o erro de `getDocument`.
3. Preview com colunas Bruto / Líquido / Desconto deve renderizar.

## Risco
Mínimo. Mudança isolada na função de carregamento da lib.
