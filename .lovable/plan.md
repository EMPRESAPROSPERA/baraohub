## Diagnóstico (verificado no banco e no código)

Você está certo: **os comprimentos já estão cadastrados**. A tela de Estoque lê `vw_mod_stock_dimension_balances`, e essa view tem dados reais — ex.: CAIBRO GARAPEIRA 5 X 5 com 2,00m/172un, 2,50m/232un, 3,00m/105un… Levantamento: dos **150 produtos de madeira**, **103 têm saldo por comprimento cadastrado** (e também `width`/`thickness` preenchidos); **87 desses 103 são DOF**.

O orçamento não puxa esses dados por **três defeitos no código** (nenhum de dado):

1. **Produto com DOF nunca chega ao seletor de comprimento.** Em `WoodItemSelectionStep.handleProductClick` há `if (stagingItem.dof_required) { setIsDofSelectorOpen(true); return; }` — o `return` corta o fluxo antes do bloco dimensional. Como 87 dos 103 produtos com comprimento cadastrado são DOF, é justamente o caso do CAIBRO/DECK que você testou.
2. **O diálogo de dimensões renderiza a fonte errada e quebrada.** O componente já faz a consulta certa (`stockRepository.getProductDimensionBalances` → `vw_mod_stock_dimension_balances`, guardada em `dimensionBalances`), mas **essa variável nunca é usada na tabela**. A tabela renderiza `stockByLength`, vindo de `useWoodStockByLength`, que chama `api.get('/stock/balances/...')` — e `api` **não está importado** naquele arquivo (`src/modules/comercial/crm/_base/hooks/useWoodStockByLength.ts`), então a query sempre falha e a lista aparece vazia (“Nenhum saldo por dimensão encontrado”).
3. **Diálogo DOF sem medidas.** `vw_mod_stock_dof_items` tem 127 cargas com saldo e **zero** com `length`/`width`/`thickness` preenchidos — por isso “Medidas: C - m | L - cm | A - cm”. As medidas têm de vir do comprimento escolhido + `width`/`thickness` do produto, não da carga.

## Correções

### 1. Seletor de comprimento também para produtos DOF
- Em `handleProductClick`, trocar o `return` antecipado por: abrir **primeiro** o seletor de comprimento sempre que o produto tiver saldo dimensional; o seletor de lotes DOF passa a abrir **depois** da escolha do comprimento (encadeado em `confirmDimensionalSelection`).
- Produto DOF **sem** saldo dimensional (os 47 SKUs em que o comprimento já está no nome, tipo “DECK CUMARU 2 25 M”) mantém o comportamento atual: vai direto ao seletor de lotes, com o comprimento lido do próprio produto/nome.

### 2. Ler o comprimento da fonte real (sem chute)
- Passar a tabela do diálogo a consumir `dimensionBalances` (`vw_mod_stock_dimension_balances`), com `length`, `quantity`, `width`, `thickness` — exatamente o mesmo dado do card “DETALHAMENTO POR COMPRIMENTO” do Estoque.
- Habilitar a query assim que o produto é selecionado (hoje depende do diálogo já estar aberto).
- Corrigir/aposentar `useWoodStockByLength`: apontar para o repositório Supabase em vez do `api` inexistente, eliminando o erro silencioso. Sem inventar comprimento por parsing de nome quando existe saldo cadastrado — o parsing fica só como último recurso para os SKUs sem saldo dimensional.
- Repassar `width`/`thickness` da linha escolhida para o item do orçamento (hoje usa os do produto), mantendo o cálculo de m³ coerente.

### 3. Medidas visíveis no fluxo DOF
- `DofLoteSelector` passa a receber e exibir o comprimento escolhido e a seção (largura × espessura) do produto, usando os valores da carga apenas quando existirem.
- Gravar essas medidas na alocação do item (`length`, `width`, `thickness`), para que apareçam no item salvo e no PDF.

## Detalhes técnicos

- Arquivos: `src/modules/comercial/vendas/nicho/madereira/components/steps/WoodItemSelectionStep.tsx`, `src/modules/comercial/crm/_base/hooks/useWoodStockByLength.ts`, `src/modules/operacional/estoque/nicho/madereira/components/dof/DofLoteSelector.tsx`.
- Sem migração de banco: os dados já existem em `vw_mod_stock_dimension_balances`.
- Escopo restrito ao nicho madeireira (padrão verde). Nada de Barão dos Móveis é tocado.

## Validação

- CAIBRO GARAPEIRA 5 X 5 (DOF, com saldo por comprimento): abrir o orçamento → lista de comprimentos idêntica à do Estoque (2,00 / 2,50 / 3,00 / 3,50 / 4,00 / 4,50 / 5,00 / 5,50 / 6,00 / 6,50 / 7,00 / 7,50 m com os saldos correspondentes) → escolher quantidade → seletor de lotes DOF com medidas preenchidas.
- DECK CUMARU 2 25 M (DOF, sem saldo dimensional): segue direto para o lote DOF com comprimento 2,25 m exibido.
