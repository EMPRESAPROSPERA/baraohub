

# Plano: corrigir erro ao abrir o Financeiro

## Diagnóstico
Confirmado: o erro aparece **ao abrir a página do Financeiro** (não ao clicar em Importar). Isso significa que algo no grafo de imports da página está lançando exceção em runtime, derrubando para o `ErrorBoundary`.

Suspeito principal: `ImportadorExtratoBancario.tsx` faz `import { parsePagBankPdf } from '../utils/pagbankParser'` no topo. Mesmo que o `pdfjs-dist` seja dynamic import dentro do parser, o módulo `pagbankParser.ts` é avaliado no carregamento da página. Se houver qualquer erro de avaliação (ex.: tipo, regex inválida em build prod, ou re-export quebrado), a página inteira quebra.

Outros candidatos:
- `useBatchImport.ts` chamado em render com payload inválido.
- Algum import quebrado introduzido no refactor do importador.

## Investigação (read-only)
1. Ler `code--read_console_logs` e `code--read_runtime_errors` para obter stack exata.
2. Ler `tail` de `/tmp/dev-server-logs/dev-server.log` para erros de build/HMR.
3. Revisar:
   - `src/modules/financeiro/contas/components/ImportadorExtratoBancario.tsx` (imports e render)
   - `src/modules/financeiro/contas/hooks/useBatchImport.ts`
   - Página que monta o importador no Financeiro Móveis
4. Confirmar se o erro vem do parser PagBank ou de outra parte do refactor.

## Correção (cirúrgica, conforme stack)
- Tornar o import do `pagbankParser` **lazy** dentro do componente (`const { parsePagBankPdf } = await import('../utils/pagbankParser')` só quando o usuário escolher modo PagBank). Remove o parser do grafo inicial da página.
- Envolver o handler de arquivo em `try/catch` com toast de erro, evitando que exceção derrube a árvore.
- Corrigir o ponto exato apontado pela stack (sem refatoração além disso).

## Arquivos a alterar
- `src/modules/financeiro/contas/components/ImportadorExtratoBancario.tsx` (lazy import + try/catch)
- Outros somente se a stack apontar.

## Escopo NÃO alterado
- Madeiras, auth, RLS, roteamento, plano de contas, `bradescoParser`, `useBatchImport` (a menos que stack aponte).

## Verificação
1. Abrir Financeiro Móveis → carrega sem ErrorBoundary.
2. Abrir modal Importar → funciona.
3. Modo Bradesco → funcional.
4. Modo PagBank → carrega parser sob demanda e processa PDF.
5. Madeiras continua sem regressão.

