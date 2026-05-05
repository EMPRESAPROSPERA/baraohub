## Auditoria — Barão dos Móveis (estado atual)

### 1) PDF sem nome do produto
**Causa raiz confirmada no banco** — todos os itens recentes em `mod_crm.mod_crm_quote_items` para Móveis estão com `product_name = ''` (string vazia). O SKU vai em `product_sku`, mas o nome legível (ex.: "Adega 070313") nunca é gravado.

- Origem: `useSalesQuotationForm.ts` (linhas 536-557) faz `product_name: item.productName`. No catálogo Móveis o `productName` está chegando vazio quando o usuário escolhe pelo SKU/imagem.
- Consequência:
  - PDF: `normalizeFurnitureQuoteItem` cai no fallback `'Item sem descrição'`.
  - RPC `generate_production_orders_from_quote`: usa `COALESCE(NULLIF(product_name,''), product_sku, 'Item')` — por isso a OS sai com o SKU bruto, não com o nome do produto.

### 2) Item personalizado não gera orçamento
- `useSalesQuotationForm.ts` exige `item.code` para itens não-manuais em Móveis (lança erro "Item de catálogo sem SKU/product_code"). Para item manual o caminho existe (`is_custom_manual=true → product_code=null`), mas hoje a UI de seleção (`WoodItemSelectionStep`) só marca `is_custom_manual` quando `!currentItem.productId` — e o Step de Móveis pode estar setando `productId` parcial (ex.: rascunho de catálogo) e ao mesmo tempo deixando o `code` vazio, derrubando o salvamento.
- Validar: `WoodItemSelectionStep` linha 162 + caminho de adicionar item personalizado no fluxo de Móveis (modal `BudgetProductModal` em produção atual).

### 3) Produção: 1 OS por item (atual) → precisa virar 1 OS por orçamento
- RPC `generate_production_orders_from_quote` faz `FOR v_item IN SELECT … LOOP INSERT INTO mod_production.orders` — cria N ordens.
- Requisito novo: **1 ordem única** com lista de produtos, e dentro dela escolher quais **etapas de acabamento** rodam para cada produto e quem executa.

### 4) Etapas + atribuição de funcionário
- Schema atual `mod_production_steps`: `step_name, step_description, vendor_observation, executor_observation, is_completed, completed_by, step_order` (sem `assigned_to`).
- `mod_production.orders` tem `assigned_operator` (uma pessoa por OS).
- Falta:
  - Coluna `assigned_to uuid` em `mod_production_steps` (referência ao funcionário responsável pela etapa).
  - UI no `WorkOrderDialog` para escolher funcionário por etapa.
  - No momento da conversão (botão "Converter em pedido"), abrir um dialog para o vendedor escolher etapas iniciais por produto e atribuir funcionários.

---

## Plano de correção (ordem de execução)

### Fase A — PDF e nome de produto (crítico go-live)
1. **`useSalesQuotationForm.ts`** — ao construir `mappedItems` para Móveis, garantir `product_name`:
   - se `item.productName` vazio, buscar do catálogo carregado (`item.name`, `item.title`, ou último `productName` do select); fallback final: `item.code || 'Produto sem nome'`.
   - bloquear save com toast claro se nome continuar vazio.
2. **`SalesRepository.ts` `buildItemInsertPayload`** — `product_name: it.product_name || it.name || it.productName || it.product_code || ''` (defesa em profundidade) e nunca permitir string vazia: lançar erro se vazio (orçamento Móveis exige nome).
3. **Backfill** dos itens já gravados com `product_name=''`: migration que faz `UPDATE` setando `product_name = product_sku` quando vazio (apenas para Móveis), para os PDFs antigos não saírem em branco.
4. **PDF Móveis** (`QuotationPDFGenerator.tsx` linha 521) — ajustar `fullDesc` para mostrar `product_name` em destaque + medida + acabamento (já normalizado via `normalizeFurnitureQuoteItem`); hoje concatena com `' — '` o que pode estar somando descrição vazia.

### Fase B — Item personalizado
5. Auditar fluxo de adicionar item personalizado no Móveis (`BudgetProductModal` + `WoodItemSelectionStep`):
   - Garantir que ao escolher "personalizado" o estado seta `is_custom_manual=true` E zera `productId/code`.
   - `productName` obrigatório no formulário do item personalizado (validação inline).
   - No `useSalesQuotationForm` linha 274 (`if (!currentItem.is_custom_manual && (!selectedProductId || !currentItem.productName))`) — adicionar validação para o caminho manual também (`if (currentItem.is_custom_manual && !currentItem.productName) erro`).

### Fase C — Ordem de produção única + etapas + funcionário
6. **Migration**:
   - `ALTER TABLE mod_production.production_steps ADD COLUMN assigned_to uuid REFERENCES core.profiles(user_id);`
   - Nova tabela `mod_production.order_items` (id, order_id, product_name, product_sku, quantity, customer_notes) **OU** reaproveitar coluna JSONB `items` em `orders` — escolher conforme padrão do projeto (sugiro tabela filha para permitir etapas por produto).
   - `ALTER TABLE mod_production.production_steps ADD COLUMN order_item_id uuid` (etapa pertence a um item específico do pedido).
7. **RPC `generate_production_orders_from_quote`**: refatorar para:
   - criar **1 única** `mod_production.orders` por quote (idempotência pelo marker permanece);
   - inserir todos os itens do quote em `mod_production.order_items`;
   - **não** criar etapas automaticamente — o vendedor escolherá no UI logo após.
8. **UI nova: `ConvertToOrderDialog`** (abre depois de aprovar/converter o orçamento):
   - lista produtos do pedido;
   - para cada produto, multi-select de etapas (a partir de `production_step_templates`) + criar etapa avulsa;
   - para cada etapa, combo de funcionário (`mod_rh.employees` filtrados por `hub_company_id`);
   - botão "Confirmar" → grava `mod_production.production_steps` em batch.
9. **`WorkOrderDialog.tsx`**: 
   - exibir produtos da OS (loop em `order_items`);
   - cada etapa mostra `assigned_to` (nome do funcionário) e permite trocar inline;
   - check de "concluída" exige etapa estar atribuída.

### Fase D — Validação manual (checklist go-live)
- [ ] Criar orçamento Móveis com 2 produtos catálogo + 1 personalizado → salva sem erro.
- [ ] PDF mostra nome do produto + medida + acabamento (não "Item sem descrição").
- [ ] Aprovar → "Converter em pedido" → abre `ConvertToOrderDialog`.
- [ ] Selecionar etapas + funcionários → 1 OS criada com N produtos e M etapas.
- [ ] WorkOrderDialog lista todos os produtos e etapas com responsáveis.
- [ ] Idempotência: clicar "Converter" duas vezes não duplica OS.

---

## Arquivos afetados (estimativa)

```text
src/modules/comercial/vendas/nicho/madereira/hooks/useSalesQuotationForm.ts     [edit]
src/modules/comercial/vendas/shared/repositories/SalesRepository.ts             [edit]
src/modules/comercial/vendas/nicho/madereira/components/QuotationPDFGenerator.tsx [edit]
src/modules/comercial/vendas/nicho/madereira/components/steps/WoodItemSelectionStep.tsx [edit]
src/modules/operacional/producao/nicho/madereira/components/WorkOrderDialog.tsx [edit]
src/modules/operacional/producao/nicho/madereira/components/ConvertToOrderDialog.tsx [new]
src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationModule/hooks/useQuotationMutations.ts [edit — abrir dialog após convert]
supabase migration: alter production_steps + order_items + RPC v2          [new]
backfill migration: product_name vazio em mod_crm_quote_items (Móveis)     [new]
```

## Riscos / observações
- **Móveis está marcado como CONGELADO (26/04/2026)** — usuária autorizou exceção pontual em mensagens anteriores. Manter mudanças cirúrgicas, sem tocar em Madeiras (todas as alterações têm guard `isMoveis`).
- RPC v2 mantém marker `[CRM_QUOTE:<id>]` para idempotência; bloco financeiro permanece intocado.
- Backfill é seguro (apenas onde `product_name = ''`).

## Validação esperada após implementação
A usuária consegue: criar orçamento (catálogo + personalizado) → PDF correto com nome → converter em pedido → escolher etapas e funcionários → 1 única OS gerada → produção executa pelo `WorkOrderDialog` com responsáveis visíveis.
