## Diagnóstico (rota `/comercial/orcamentos/lista` — empresa Barão dos Móveis)

### 1) Wizard abre como "Orçamento Madeireira" mesmo na empresa Móveis
- `SalesQuotationDialog` (`src/modules/comercial/vendas/nicho/madereira/components/SalesQuotationDialog.tsx`) hoje usa **sempre** `WOOD_SALES_CONFIG`, cujo título é hardcoded `"Orçamento Madeireira"` (`registerModule.ts:49`).
- O `companyCode` do usuário é `MOVEIS` (`f7e8d9c0-1234-5678-9abc-def012345678`), e o `quote_type` já é enviado como `'furniture'`, mas o título/branding visual permanece como Madeireira (verde).

### 2) Bloco "Endereço de Entrega / Faturamento" não aparece
- Em `WoodQuotationCustomerStep.tsx`, a seção de endereço (linhas 450‑629) está dentro do scroll interno `flex-1 overflow-y-auto pr-2` (linha 329). Os campos só renderizam quando há cliente selecionado, e em modo "view" o conteúdo se reduz a uma única linha (`getAddressString`) + grids de número/bairro/cidade/UF/CEP/complemento/quadra/lote/km/condomínio/referência.
- O cliente "Mario Augusto Rodrigues Azevedo" foi consultado no banco e tem todos os campos preenchidos (Rua Francisco Rodrigues, 87, Parque Campolim, Sorocaba/SP, CEP 18048‑080). Ou seja, **não falta dado**: o bloco está sendo cortado abaixo do viewport sem indicação visual de scroll. No print do usuário só aparece a barra de título da seção, sem o conteúdo.

### 3) Endereço usa o título "Madereira (Madereira)" no Step
- Mesmo dentro do step, no header e em rótulos como "Seleção de Cliente (Madeireira)", o componente é o mesmo para os dois nichos. Sem contexto de empresa, o usuário não distingue se está no fluxo certo.

---

## Plano de correção

### A) Branding do Wizard por nicho (Móveis = azul, Madeiras = verde)
1. Em `src/modules/comercial/vendas/nicho/madereira/registerModule.ts`, criar uma segunda configuração `FURNITURE_SALES_CONFIG` espelhando `WOOD_SALES_CONFIG`, com:
   - `title: "Orçamento Móveis"`
   - mesmo conjunto de steps (Cliente / Itens / Pagamento / Revisão), reaproveitando os adapters já registrados (`WoodCustomerStepAdapter`, `WoodItemSelectionStep`, `GenericPaymentStep`, `GenericReviewStep`).
2. Em `SalesQuotationDialog.tsx`, ler `useCompanyScope().companyCode` e escolher `WOOD_SALES_CONFIG` (MADEIRAS) ou `FURNITURE_SALES_CONFIG` (MOVEIS) no `useMemo` de `config`.
3. No header do `GenericSalesWizard`, manter `config.sales_flow.title` (já é dinâmico). Garantir que rótulos internos do step Cliente ("Gerenciamento de Clientes" + chip "X clientes encontrados") permaneçam neutros — sem citar "Madeireira".
4. Atualizar o nome interno do step para "Seleção de Cliente" (sem o sufixo "(Madeireira)") na configuração de FURNITURE.

### B) Mostrar a seção "Endereço de Entrega / Faturamento"
1. Em `WoodQuotationCustomerStep.tsx` (linhas 327‑629):
   - Trocar o container interno de detalhes para garantir altura útil: substituir o wrapper que contém `flex-1 overflow-y-auto pr-2` por uma estrutura com `min-h-0` no pai imediato (linha 328) e `max-h-full` no scroller, evitando que o bloco de endereço fique abaixo do viewport sem possibilidade de rolagem visível.
   - Adicionar um indicador visual (chevron/seta) e um botão âncora "Ver endereço" no cabeçalho do card de cliente que faz `addressBlockRef.current?.scrollIntoView({behavior:'smooth'})`. Hoje esse scroll só é disparado ao entrar em modo edição.
   - Renderizar o bloco de endereço em modo "view" como **expandido por padrão**, mostrando os campos (Rua, Número, Bairro, Cidade/UF, CEP, Complemento, Quadra, Lote, Km, Condomínio, Referência) em texto, mesmo sem entrar em edição. Hoje só a primeira linha (`getAddressString`) aparece com destaque.
2. Garantir scrollbar visível: adicionar `scrollbar-gutter: stable` ao scroller para que o usuário perceba que há mais conteúdo.

### C) Auditoria final antes de prod
1. Conferir no DevTools (Console) que o `[QuotationModule]` continua logando `count` correto para Móveis e Madeiras separadamente (já segregado por `useFurnitureQuotes` / `useWoodQuotes`).
2. Verificar que os clientes da view `vw_mod_crm_customers` filtrados por `hub_company_id` MOVEIS aparecem somente para Móveis (já confirmado: Mario Augusto está corretamente vinculado a `f7e8d9c0...`).
3. Garantir que `SalesRepository.create` continua enviando `quote_type: 'furniture'` ao reservar um orçamento na empresa Móveis (já implementado em `useSalesQuotationForm.ts:400`).

### D) Detalhes técnicos (resumo)
- Tabela física: `mod_crm.mod_crm_quotes` (PK `id`, `hub_company_id`, `amount_total`, `quote_type`, `lost_reason/lost_notes/lost_at` já adicionados na migração anterior).
- View canônica de leitura/escrita: `public.vw_mod_crm_proposals` e `public.vw_mod_crm_quote_items`.
- Clientes: `public.vw_mod_crm_customers` (filtro `hub_company_id`). MOVEIS = `f7e8d9c0-1234-5678-9abc-def012345678`, MADEIRAS = `ca5a72d0-55af-4367-bb99-255b2c43c580`.
- Não haverá migração de banco neste passo — apenas alterações de UI/configuração de wizard.

## Arquivos que serão alterados
- `src/modules/comercial/vendas/nicho/madereira/registerModule.ts` (adicionar `FURNITURE_SALES_CONFIG`).
- `src/modules/comercial/vendas/nicho/madereira/components/SalesQuotationDialog.tsx` (escolha da config por `companyCode`).
- `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationCustomerStep.tsx` (endereço sempre visível + scroll/âncora).
- `src/modules/comercial/vendas/nicho/madereira/components/steps/WoodCustomerStepAdapter.tsx` (ajustar rótulo neutro do step).
