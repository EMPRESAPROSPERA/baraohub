## Objetivo

Transformar o "Item Personalizado" em um **produto sob encomenda** real do catálogo, integrado ao fluxo padrão de orçamento → estoque → produção. Hoje é texto livre que não alimenta nada além do PDF.

## Decisões aprovadas

- **Cadastro:** cria produto novo em `mod_stock.catalog_items` (com SKU gerado, `inventory_type='sob_encomenda'`, `is_active=true`), e o orçamento usa o `product_id` real.
- **Campos no formulário:** Nome, Categoria, Unidade, Dimensões (largura/altura/comprimento), Acabamento (opcional), Etapas de produção previstas, Quantidade, Preço de venda.
- **Pós-aprovação:**
  - Se houver estoque → baixa automática (fluxo padrão).
  - Se não houver → marca pendência ("aguardando compra"), sem disparar OC automático (compra manual pela operação).
  - Item entra na OS de produção (já suportado pela Fase C: `order_items`).
  - Etapas pré-selecionadas no momento do cadastro são gravadas em `order_steps` quando a OS for confirmada.

## Arquivos / mudanças

### 1. Nova tabela auxiliar (Migration)
- Adicionar coluna `pending_purchase` (boolean, default false) em `mod_production.order_items` — para marcar itens sob encomenda sem estoque.
- Adicionar coluna `default_step_template_ids` (uuid[]) em `mod_stock.catalog_items` — guarda etapas sugeridas para produtos sob encomenda (usadas no `ConvertToOrderDialog` como pré-seleção).
- Permitir `inventory_type='sob_encomenda'` (não há CHECK constraint hoje, então só doc).

### 2. Novo componente: `CustomProductDialog.tsx`
Localização: `src/modules/comercial/vendas/nicho/madereira/components/steps/CustomProductDialog.tsx`

Modal acionado pelo botão "Item Personalizado" com:
- Nome (obrigatório)
- Categoria (select de `mod_stock.categories`)
- Unidade (select; default `un`)
- Largura / Altura / Comprimento (cm) — opcionais
- Acabamento / Material (text)
- Preço de venda (R$)
- Quantidade
- **Etapas de produção previstas** — multi-select de `vw_mod_production_step_templates` (opcional; default = "Acabamento sob encomenda")

Ao confirmar:
1. Insere em `mod_stock.catalog_items` com `hub_company_id`, `inventory_type='sob_encomenda'`, SKU auto-gerado (`SOB-{6 chars}`), `default_step_template_ids` salvos.
2. Recebe `product_id` e adiciona o item ao orçamento com o mesmo shape de um produto do catálogo (com `productId`, `code`, etc.) — não é mais `is_custom_manual`.
3. Invalida cache de catálogo.

### 3. `WoodItemSelectionStep.tsx`
- Substituir o toggle de aba "manual" pelo `CustomProductDialog` (botão abre modal em vez de trocar tab).
- Remover/limpar a aba `manual` (mantida só para compat caso já exista código).

### 4. `ConvertToOrderDialog.tsx`
- Quando carregar os `order_items`, buscar `catalog_items.default_step_template_ids` e pré-selecionar essas etapas para cada item sob encomenda.

### 5. Fluxo de aprovação (já existente, ajuste mínimo)
- Em `useQuotationMutations` / RPC de aprovação: se `quantity_on_hand < quantity_needed` para item com `inventory_type='sob_encomenda'`, gravar `pending_purchase=true` no `order_items` correspondente. Não dispara OC.
- UI da OS exibe badge "Aguardando Compra" para esses itens (chip simples no `WorkOrderDialog`).

### 6. PDF
- Como agora vira produto real, o `product_name` já vem certo. Remover ramo `is_custom_manual` do `useQuotationPDF` (deixa fallback genérico).

## Restrição de escopo

- Móveis está congelado; este fluxo é **Madeiras**. Mas o componente `WoodItemSelectionStep` é compartilhado — vou usar guard `isMoveis` para manter o comportamento atual de Móveis intocado (botão continua abrindo formulário simples sem cadastro de produto, conforme freeze).

## Fora de escopo

- Disparo automático de Pedido de Compra ao fornecedor (decisão: manual).
- Edição posterior do produto sob encomenda (usa o cadastro padrão de produtos existente).
