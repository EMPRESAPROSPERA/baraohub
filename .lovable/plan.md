
## Causa-raiz definitiva
O `pagbankParser.ts` usa `await import('pdfjs-dist/legacy/build/pdf')` e variantes. No Vite/ESM do projeto, esses subpaths não resolvem em runtime (não estão no export map de `pdfjs-dist` v3 para ESM dinâmico) — todas as 3 tentativas falham e cai no `throw` da linha 103.

O componente `src/core/modules/pdf-designer/components/PDFTemplateDesigner.tsx` **já usa PDF.js com sucesso** via:
- `import * as pdfjs from 'pdfjs-dist'` (estático, no topo do arquivo)
- `pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'` (worker local em `public/`)

## Correção (cirúrgica, 1 arquivo)

**Arquivo:** `src/modules/financeiro/contas/utils/pagbankParser.ts`

1. Substituir todo o bloco `loadPdfjs()` (linhas 76-112) e a constante `WORKER_CDN` (linha 33) pelo padrão estático já validado:

```ts
import * as pdfjsLib from 'pdfjs-dist';

// Worker local (mesmo arquivo usado pelo PDFTemplateDesigner)
if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
}
```

2. Em `parsePagBankPdf` (linha 114-116), remover `const pdfjsLib = await loadPdfjs();` — a lib já está importada estaticamente. Manter `pdfjsLib.getDocument({ data: buffer }).promise` igual.

3. Remover `pdfjsPromise` e a função `loadPdfjs` inteira (não há mais carregamento assíncrono).

## Por que isso resolve
- Import estático garante que o Vite resolva `pdfjs-dist` no bundle de build, exatamente como já faz para o PDF Designer.
- Worker local (`public/pdf.worker.min.mjs`) elimina dependência de CDN e bate com a versão exata do pacote instalado.
- Padrão idêntico ao componente que já funciona em produção → risco quase zero.

## Escopo NÃO alterado
- Lógica de parsing (timestamps, NSU, valores, status): intacta.
- UI da aba PagBank, hooks de importação, conciliação, dashboard: zero mudança.
- Madeiras: zero impacto (cor verde preservada).

## Validação
1. `/financeiro` → aba PagBank → Importar.
2. Subir o PDF → console deve mostrar "Encontradas N vendas Aprovadas" sem o `throw`.
3. Preview com colunas Bruto / Líquido / Desconto renderiza.

## Risco
Mínimo — replica padrão já em produção no PDF Designer.
