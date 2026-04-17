

# Plano: corrigir tela branca do preview causada por `pdfjs-dist`

## Causa raiz
O build continua falhando no mesmo ponto (`top-level await` do `pdfjs-dist`), mesmo após downgrade para 3.11.174. Isso indica que ou o `package.json` ainda resolve a v4 (lockfile não atualizado), ou o import `pdfjs-dist/legacy/build/pdf.js` ainda está puxando o bundle ESM com TLA. Resultado: bundle quebrado → preview em branco.

## Estratégia (cirúrgica, só no parser PagBank)
Eliminar o import estático de `pdfjs-dist` do grafo do Vite. Isso resolve a tela branca de forma definitiva, independentemente da versão instalada.

### Passos
1. Verificar versão real instalada de `pdfjs-dist` em `package.json` / `bun.lock` e confirmar que está em 3.11.174 (não v4).
2. Em `src/modules/financeiro/contas/utils/pagbankParser.ts`:
   - Remover os imports estáticos `import * as pdfjsLib from 'pdfjs-dist/...'` e `import workerUrl from '...?url'`.
   - Carregar `pdfjs-dist` via **dynamic import dentro da função** `parsePagBankPdf`, usando o build legacy CJS (`pdfjs-dist/legacy/build/pdf.js`).
   - Configurar `GlobalWorkerOptions.workerSrc` apontando para o worker do CDN unpkg na versão exata 3.11.174 (evita o `?url` do Vite, que é o que está disparando o bundle quebrado).
3. Não tocar em mais nada (sem mexer em Madeiras, sem mexer no importador, sem refatorar).

### Por que isso resolve
- O Vite/esbuild deixa de tentar empacotar `pdfjs-dist` no bundle principal → o trecho do erro (`globalThis.pdfjsLib = await ...`) nunca entra no build.
- O import dinâmico só roda quando o usuário realmente abrir o modo PagBank → não afeta carregamento da app.
- Worker via CDN elimina a dependência do `?url` do Vite, que é o gatilho do erro atual.

## Arquivos a alterar
- `src/modules/financeiro/contas/utils/pagbankParser.ts` (única alteração)
- (opcional) `package.json` se a versão não estiver fixada em 3.11.174

## Verificação
1. Preview carrega sem tela branca.
2. Login funciona.
3. Financeiro → Importar abre normalmente.
4. Modo “Extrato bancário” (Bradesco .xls) funciona.
5. Modo “Relatório PagBank” carrega o parser sob demanda e processa o PDF.

## Escopo do que NÃO será mexido
- Nada de Madeiras, nada de roteamento, nada de auth, nada de RLS, nada do `useBatchImport`, nada do `bradescoParser`.

