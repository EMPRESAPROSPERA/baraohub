## Objetivo

Adicionar um botão discreto **"+ Novo Lançamento"** dentro da aba **Lançamentos** (`value="fluxo-caixa"`) do Financeiro, no topo do conteúdo da aba, alinhado à direita. Ao clicar, abre o mesmo `Dialog` já existente (`FinanceiroDialogs` → `editDialogOpen`) em modo criação.

## Escopo

Arquivo único: `src/modules/financeiro/contas/pages/Financeiro.tsx`.

- Dentro de `<TabsContent value="fluxo-caixa">`, antes do `<FinanceiroCashFlow />`, inserir uma linha com um `Button` variant `outline` (tamanho `sm`), ícone `Plus`, texto "Novo Lançamento", alinhado à direita (`flex justify-end`).
- `onClick`: `state.setEditingEntry(null); state.setEditDialogOpen(true);` — reaproveita o fluxo existente já usado pelo botão de editar.

Nada mais é alterado: sem novos hooks, sem mudanças em `FinanceiroDialogs`, sem mexer em Madeiras, sem alterar layout global das outras abas.