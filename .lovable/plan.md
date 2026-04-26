## Problemas

**1. PDF do orçamento (Móveis) dá erro ao clicar no ícone**
Em `src/modules/comercial/vendas/nicho/madereira/components/QuotationPDFGenerator.tsx`, o gerador usa `pdf-lib` com fontes padrão (`StandardFonts.TimesRoman`), que só suportam **WinAnsi**. Qualquer caractere fora dessa tabela (emoji, símbolos especiais, alguns acentos colados, traços longos `–/—`, aspas curvas `"`, etc., comuns em nomes de cliente, observações ou descrições de produto) faz `widthOfTextAtSize` / `drawText` lançarem `WinAnsi cannot encode "X"` → toast de erro e nenhum PDF gerado. Não há sanitização de strings antes de desenhar.

**2. "Tela branca" em produção**
A produção (`app.grupoobarao.com.br`) carrega a landing, mas o app interno fica em branco quando o usuário entra. Causas detectadas:

- A última publicação introduziu `manualChunks` separando React, Radix, Supabase, Recharts, etc. em chunks distintos. O Service Worker antigo cacheado nos navegadores dos usuários ainda referencia hashes antigos que não existem mais → `Failed to fetch dynamically imported module` no boot, antes de qualquer componente montar.
- O `ErrorBoundary` já trata esse erro em React (`componentDidCatch`), mas erros de chunk em `import()` que ocorrem fora do ciclo de render do React (ex.: lazy do React Router) chegam como `unhandledrejection` global e **não são capturados** → tela branca permanente até o usuário limpar cache manualmente.
- Splitting de React/Radix em chunks separados também tem risco de ordem de inicialização (Radix tentando ler React antes do `react-vendor` resolver).

## Correções

### A. PDF do orçamento — Móveis
Em `QuotationPDFGenerator.tsx`:
1. Adicionar helper `safeText(s: string)` que substitui caracteres não-WinAnsi por equivalentes ASCII (aspas curvas → retas, travessões → hífen, "•" → "-", remove emojis/caracteres de controle restantes).
2. Aplicar `safeText()` em **todas** as strings antes de passar para `drawText` e `widthOfTextAtSize` (nome empresa, endereço, dados cliente, descrição produto, observações, forma pagamento, total).
3. Envolver `generateQuotationPDF` num `try/catch` que loga o caractere problemático no console para diagnóstico futuro.

### B. Tela branca em produção
1. Em `src/main.tsx` (ou `src/app/bootstrap.ts`), adicionar listener global `window.addEventListener('unhandledrejection', ...)` que detecta `Failed to fetch dynamically imported module` / `Importing a module script failed` / `Loading chunk` e dispara o mesmo fluxo de auto-reload já existente (com guard de 10s via `sessionStorage`).
2. Antes de recarregar, chamar `caches.keys()` + `caches.delete(...)` e `navigator.serviceWorker.getRegistrations()` + `unregister()` (já existe utilitário em `src/core/utils/pwa.ts` — reutilizar) para garantir que a próxima request busque o `index.html` novo, com os hashes válidos.
3. Em `vite.config.ts`, agrupar React + React-DOM + scheduler + react-router **e** Radix UI no mesmo chunk `react-vendor` (em vez de Radix em `ui-vendor` separado). Isso elimina o risco de Radix carregar antes do React estar disponível.
4. Manter `query-vendor`, `supabase-vendor`, `chart-vendor`, `icons-vendor`, `motion-vendor` separados (são seguros, não dependem de React em init time).

## Detalhes técnicos

- Sanitização WinAnsi: tabela de substituição cobre `\u2013→-`, `\u2014→-`, `\u2018\u2019→'`, `\u201C\u201D→"`, `\u2022→-`, `\u2026→...`, `\u00A0→ `; demais code points >0x7F que não estão no WinAnsi-1252 são removidos via regex.
- Listener global é adicionado **uma vez** no bootstrap, antes do `createRoot`, para também cobrir falhas durante a hidratação inicial.
- Não tocar em `workbox.runtimeCaching` — a invalidação do precache já é gerida pelo `registerType: 'autoUpdate'` do VitePWA quando o novo SW assume.

## Fora de escopo
- Não mexer no fluxo financeiro (já implementado).
- Não mexer em PDFs de Madeiras (template/funil diferente).
- Não regredir as otimizações de prefetch e cache do React Query.
