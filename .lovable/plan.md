# OS única com produção por produto — Barão dos Móveis

Hoje a OS gera 8 etapas globais (Conferência → Qualidade) ligadas só à `production_order`. Você precisa que a OS continue sendo **um único documento do pedido**, mas as etapas, responsáveis e ação "Iniciar Produção" sejam **por produto** (item da OS).

A coluna `order_item_id` já existe em `mod_production.order_steps` — vamos usá-la de fato.

## Escopo (apenas Móveis — Madeiras intacto)

### 1. Banco — `generate_production_order_v2_from_quote`

- Continuar criando **1 `orders**` por orçamento (OS única).
- Para **cada `order_items**` inserido, criar as 8 etapas padrão (Conferência, Corte, Montagem, Lixamento, Acabamento, Pintura/Verniz, Revisão, Qualidade) com `order_item_id` preenchido E botao de criar etapa e cada etapa preciso que tenha observação para ser persistente na OS.
- Adicionar coluna `mod_production.order_items.status` (`aguardando | produzindo | concluido | qualidade`) + `started_at`, `finished_at`, `assigned_to` (uuid) e `assigned_to_name` (text — nome livre, sem exigir cadastro).
- Backfill: para OS já existentes sem `order_item_id` nas etapas, recriar etapas por item (clonando as 8) e remover as antigas globais.

### 2. Views

- `vw_mod_production_order_steps`: expor `order_item_id`, `product_name`, `product_sku`.
- Nova `vw_mod_production_order_items_moveis`: por item retorna `status`, `assigned_to_name`, contagem de etapas (`total_steps`, `completed_steps`), nome da próxima etapa.
- `vw_mod_production_orders_moveis`: trocar agregados de etapa para considerar **todos os itens** (somatório), e `current_step_name` passa a ser informativo do item mais avançado/atrasado.

### 3. Frontend (`src/modules/operacional/producao/nicho/moveis/`)

`**MoveisProductionCard.tsx**`

- Remover botão único "Iniciar Produção" da OS.
- Mostrar lista de produtos do pedido com:
  - Nome / SKU / Quantidade / Acabamento / Medida.
  - Badge de status do **item** (Aguardando / Em Produção / Concluído).
  - Campo "Responsável" inline (texto livre) — obrigatório antes de iniciar.
  - Botão **"Iniciar Produção"** por produto → muda `order_items.status='produzindo'`, abre o dialog focado nesse item.
  - Barra de progresso `completed_steps / total_steps` do item.
- Status da OS (no topo) é derivado: aguardando se nenhum item iniciou, produzindo se algum em produção, qualidade quando todos os itens concluíram etapas produtivas, finalizado quando tudo aprovado.

`**MoveisWorkOrderDialog.tsx**`

- Receber `selectedItemId` opcional. Quando vier, mostra apenas as 8 etapas daquele produto + cabeçalho do produto (nome, SKU, qtd, acabamento, medida).
- Quando aberto via "Ver OS" sem item, mostrar accordion: cada produto expande para suas 8 etapas.
- Cada etapa: input "Responsável (nome)", textarea "Observações", botões Iniciar/Concluir (já existem; passam a gravar `assigned_to_name` em `executor_observation` ou em coluna nova de step).

`**MoveisWorkOrderPrint.tsx**`

- Layout: cabeçalho do pedido (cliente, endereço, previsão), depois **uma seção por produto** com tabela das 8 etapas (sem preço). Mantém OS única no papel.

`**useMoveisProductionOrders.ts**`

- Novo hook `useMoveisOrderItemsWithProgress(orderId)` consumindo `vw_mod_production_order_items_moveis`.
- `useMoveisOrderSteps` aceita `itemId` opcional para filtrar.

### 4. Regras

- Iniciar produção exige responsável definido **no item** (não na etapa).
- Concluir item: marca `status='concluido'` quando as 7 etapas produtivas (1–7) terminam; etapa 8 (Qualidade) move o item para `qualidade`.
- OS só vai para `quality_check` quando **todos** os itens estiverem em `qualidade` ou `concluido`.

## Fora deste escopo

- Logística / romaneio / qualidade avançada permanecem sem alteração.
- Madeiras não é tocado.

## Arquivos afetados

- Migração SQL nova (colunas + função + view + backfill).
- `src/modules/operacional/producao/nicho/moveis/components/MoveisProductionCard.tsx`
- `src/modules/operacional/producao/nicho/moveis/components/MoveisWorkOrderDialog.tsx`
- `src/modules/operacional/producao/nicho/moveis/pages/MoveisWorkOrderPrint.tsx`
- `src/modules/operacional/producao/nicho/moveis/hooks/useMoveisProductionOrders.ts`