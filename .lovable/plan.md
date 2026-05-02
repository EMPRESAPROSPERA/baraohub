## Problema
O diálogo "Novo/Editar Lançamento Financeiro" (Barão das Madeiras) tem mais conteúdo do que cabe na tela (especialmente em tablet/laptop), e hoje não há scroll — o usuário não consegue chegar até os botões "Salvar/Atualizar".

## Causa
Em `src/modules/financeiro/contas/components/FinanceiroDialogs.tsx`, o `DialogContent` do lançamento usa apenas `className="max-w-4xl"` e o `<form>` interno não tem limite de altura nem `overflow`. Resultado: o modal cresce além da viewport e o conteúdo é cortado.

## Correção (1 arquivo, ~15 linhas)

Em `FinanceiroDialogs.tsx`, no diálogo de Cash Entry (linhas ~141–153):

1. **`DialogContent`** → adicionar `max-h-[90vh] flex flex-col p-0 gap-0` para limitar à viewport e organizar header/body/footer em coluna.
2. **`DialogHeader`** → `px-6 pt-6 pb-4 border-b shrink-0` (fixo no topo).
3. **`<form>`** → trocar `className="space-y-6"` por `className="flex-1 overflow-y-auto px-6 py-4 space-y-6 overscroll-contain"`. Isso faz o corpo do formulário rolar internamente.
4. **Footer de ações** (linhas ~384–397, "Limpar/Salvar"): mover para fora do `<form>` rolável **OU** mantê-lo dentro com `sticky bottom-0 bg-background pb-2 pt-4 border-t -mx-6 px-6` para ficar sempre visível mesmo durante o scroll. Vou usar a abordagem **sticky** (mantém o submit do form funcionando sem refatorar refs).

Resultado:
- Header fixo com título.
- Corpo do formulário rolável com a roda do mouse / dedo no tablet.
- Botões "Limpar" e "Salvar/Atualizar" sempre visíveis no rodapé.
- Funciona em qualquer altura de viewport (mobile, tablet, desktop).

### Arquivo alterado
- `src/modules/financeiro/contas/components/FinanceiroDialogs.tsx` (apenas o bloco do diálogo de lançamento — não toca no diálogo de Conta Bancária nem no de Reset).

### Não impacta
- Móveis (congelado): este componente é da camada Madeiras (`contas/components/`); o equivalente compartilhado em `contas/comum/` não é alterado, então o nicho Móveis fica intacto.