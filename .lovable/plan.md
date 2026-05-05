## Problema

Na etapa 2 (Itens) do orçamento de Móveis, o botão **"Item Personalizado"** (canto superior direito do painel Catálogo) não faz nada ao ser clicado. O usuário não consegue adicionar produtos personalizados/sob encomenda — quebrando o fluxo de geração de OS para itens fora do catálogo.

## Causa Raiz

Em `src/modules/comercial/vendas/nicho/madereira/components/steps/WoodItemSelectionStep.tsx`:

- A `TabsList` que alterna entre `catalog` e `manual` está dentro de `<div className="hidden">` (linha 280), então o usuário só consegue ver a aba `catalog`.
- O botão "Item Personalizado" (linhas 293-295) **não tem `onClick`** — é puramente decorativo.
- A aba `manual` (TabsContent, linha 407) já existe e funciona, mas é inacessível.

## Correção

Arquivo: `src/modules/comercial/vendas/nicho/madereira/components/steps/WoodItemSelectionStep.tsx`

1. Adicionar `onClick` no botão "Item Personalizado" para alternar `activeTab` entre `catalog` ↔ `manual` (toggle), permitindo voltar ao catálogo.
2. Atualizar o label dinamicamente ("Item Personalizado" quando em `catalog`; "Voltar ao Catálogo" quando em `manual`) e ajustar o título do painel ("Catálogo" vs "Item Personalizado").
3. Garantir que ao entrar em modo manual o `currentItem` seja resetado com `is_custom_manual: true` implícito (já tratado em `addItemManual` via `!currentItem.productId`).

Mudança cirúrgica, ~10 linhas, escopo restrito ao componente. Não afeta Madeiras (componente é compartilhado mas botão já era decorativo para ambos; comportamento atual = nenhum, novo = funcional para os dois nichos, alinhado ao que a UI já promete).

## Validação

- Clicar "Item Personalizado" → abre formulário manual (Descrição, Quantidade, Preço Unit., botão Adicionar).
- Adicionar item manual → aparece na lista de itens do orçamento com `is_custom_manual: true`.
- Avançar para etapa 3, gerar PDF → nome do produto aparece corretamente (já corrigido em Fase A).
- Converter em OS de produção (Móveis) → item personalizado entra em `order_items` (já suportado pela RPC v2 da Fase C).
