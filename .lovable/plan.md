## Objetivo

Tornar o formulário de **Gestão Interna** (Reuniões, Atas, Planos de Ação 5W2H) e o **Wizard de Orçamento** confortáveis em telas de notebook 13–14" (1280–1440px) e usáveis em celular (<768px). Apenas **CSS / layout responsivo** — sem mudar lógica, payloads, queries ou fluxos.

## Respeito ao freeze do Móveis

Como o nicho Móveis está congelado, os ajustes serão **somente classes Tailwind responsivas** (grid, gaps, paddings, alturas de Dialog, ScrollArea). Nenhum hook, validação, query, schema ou texto de campo será alterado. As cores de marca (verde Madeiras / azul Móveis) permanecem.

## Escopo de arquivos

### 1) Gestão Interna (Madeiras — path `gestao-interna/components`)
- `ReunioesTab.tsx`
- `AtasTab.tsx`
- `PlanoAcaoTab.tsx`
- `RelatoriosGestaoTab.tsx` (apenas grids de cards, se necessário)

### 2) Orçamento (compartilhado Madeiras + Móveis)
- `comercial/vendas/_base/components/SalesWizard/GenericSalesWizard.tsx`
- `comercial/vendas/_base/components/SalesWizard/SalesSplitLayout.tsx`
- `comercial/vendas/_base/components/steps/GenericReviewStep.tsx`
- `comercial/vendas/_base/components/steps/GenericPaymentStep.tsx`
- `comercial/vendas/nicho/madereira/components/SalesQuotationDialog.tsx` (somente sizing do `<Dialog>`)

## Mudanças (padrão aplicado)

### Diálogos
- `DialogContent`: `max-w-[95vw] sm:max-w-2xl lg:max-w-4xl xl:max-w-5xl` + `max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col`
- Conteúdo interno em `<ScrollArea className="flex-1 pr-2">` para evitar corte em notebook.
- `DialogHeader` `pb-2` (mais denso); footer `sticky bottom-0 bg-background pt-3 border-t`.

### Grids de campos
- Substituir `grid-cols-2` fixos por `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3` quando houver 4+ campos curtos.
- Reduzir gaps em telas médias: `gap-3 lg:gap-4`.
- Inputs com `h-9` em `lg:` para densificar notebook (mantém `h-10` mobile p/ toque).

### Wizard de Orçamento
- `SalesSplitLayout`: trocar split fixo por `flex-col lg:flex-row`; sidebar `w-full lg:w-80 xl:w-96`; conteúdo `flex-1 min-w-0`.
- Stepper: rolagem horizontal em mobile (`overflow-x-auto`), labels ocultos em `<sm` (`hidden sm:inline`).
- Botões "Voltar/Próximo": `sticky bottom-0` em mobile; full-width em `<sm`.
- Tabela de itens (Review): wrap em `<div className="overflow-x-auto">` + `min-w-[640px]` na tabela.

### Listas/Cards (Reuniões, Atas, Planos)
- Cards em `grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3`.
- Badges/ações com `flex flex-wrap gap-2` para não estourar em mobile.

### Tipografia/densidade notebook
- Títulos de seção: `text-base lg:text-sm` (mais informação por tela em 1366px).
- Padding de `Card`: `p-4 lg:p-3`.

## Fora de escopo

- Nenhuma mudança em: queries Supabase, RLS, edge functions, regras de negócio, validações, persistência, navegação ou textos.
- Nenhum arquivo dentro de `nicho/moveis/**` será editado (freeze respeitado). Móveis recebe melhorias apenas via componentes compartilhados do Wizard.

## Validação

- Conferir visualmente nos breakpoints: 360, 768, 1280, 1366, 1440, 1920.
- Testar abertura/edição de uma reunião, uma ata, um plano e um orçamento em Madeiras.
- Smoke test em Móveis abrindo o Wizard de orçamento (sem submeter), confirmando que o branding azul e o fluxo permanecem idênticos.

## Estimativa

~30–45 min de edições puramente de classes Tailwind, em ~8 arquivos.
