## Objetivo

Adicionar uma ação **"Incluir Produtos"** em cada DOF já cadastrado (especialmente os finalizados sem rastreio), permitindo abrir direto o cadastro de peças/produtos sem precisar entrar nos detalhes.

## Escopo (cirúrgico — só Madeiras)

Hoje só dá pra incluir peças entrando em **Detalhes do DOF → seção Peças**. Para lotes registrados com "Finalizar sem rastreio" (saldo 0), o operador não vê de cara como adicionar produtos. Vou expor o fluxo direto na linha da tabela.

## Mudanças

### 1. `DofLotesTable.tsx` (Madeiras)
- Importar `AddStockPiecesDialog` e ícone `Package`.
- Adicionar estado local `loteToAddPieces`.
- Acrescentar ação **"Incluir Produtos"** no `ModuleRowActions` de cada linha (acima de "Editar"), com ícone `Package`. Sempre disponível para lotes não bloqueados; destacada (label "Incluir Produtos ⚠") quando `currentQuantity === 0` (DOF sem rastreio).
- Renderizar `<AddStockPiecesDialog lote={loteToAddPieces} open=... />` no fim do componente.
- Invalidar `dof-lotes` e `dof-products` no `onOpenChange(false)` para o saldo/status recalcular automaticamente.

### 2. Nada mais é alterado
- `EditDofLoteDialog` continua só para editar metadados do DOF (número, espécie, fornecedor, quantidade inicial, preços, notas) — não vou misturar produtos lá.
- `AddStockPiecesDialog` já existe e funciona (usado em `DofLotePiecesSection`) — só reaproveito.
- Móveis: nada tocado (FREEZE respeitado — DOF é exclusivo de Madeiras).

## Resultado para o usuário

Na lista de DOF (Madeiras), no menu "…" de cada linha aparece **"Incluir Produtos"**. Clicando, abre o mesmo dialog de peças já usado nos detalhes, com o lote pré-selecionado. Ao salvar, o saldo do lote sobe e o status passa de "encerrado" (saldo 0) para "ativo" automaticamente.
