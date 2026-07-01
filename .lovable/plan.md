## Diagnóstico

Reproduzi o fluxo do botão **Editar** de um DOF em Madeiras. O bug tem duas camadas:

1. **`DofLotesPage.tsx` (linha 234)**: o `onEdit` está apontando erradamente para `handleViewDetails`, ou seja, o clique em "Editar" abre o `DofLoteDetailsDialog` (visualização) em vez do `EditDofLoteDialog` (edição).
2. **`EditDofLoteDialog.tsx`**: mesmo quando aberto corretamente, ele só edita os metadados do DOF (número, cor, espécie, fornecedor, quantidade, preço, data, observações). **Não existe nenhuma seção para incluir/gerenciar peças (produtos)** dentro dele — por isso o usuário sente que "abre sem nada" para colocar produtos.

O componente que realmente cadastra peças é o `AddStockPiecesDialog` (usado hoje só pela ação separada "Incluir Produtos" do menu).

## Escopo da correção (cirúrgica, só Madeiras/DOF)

### 1. `DofLotesPage.tsx`
- Criar `const [loteToEdit, setLoteToEdit] = useState<DofLote | null>(null)`.
- Trocar `onEdit={handleViewDetails}` por `onEdit={setLoteToEdit}`.
- Renderizar `<EditDofLoteDialog>` controlado por `loteToEdit`, invalidando `['dof-lotes']` e `['dof-products']` ao fechar.

### 2. `EditDofLoteDialog.tsx`
- Aumentar `max-w-2xl` → `max-w-4xl` para caber a seção de peças.
- Adicionar, abaixo dos campos e antes dos botões, uma nova seção **"Produtos vinculados a este DOF"** que reaproveita o `DofLotePiecesSection` já existente (mesma UI usada no dialog de detalhes) — ele lista peças e permite abrir o `AddStockPiecesDialog` para incluir novos produtos, sem duplicar lógica.
- Não mexer no schema Zod nem no `useUpdateDofLote` (a edição de metadados continua igual).

### 3. Nada fora desse escopo
- Não altero `DofLotesList` (não é renderizada nesta página).
- Não altero hooks de dados, RLS, tabelas nem nenhum componente de Móveis.
- Não altero o fluxo "Incluir Produtos" que já existe no menu de ações.

## Resultado esperado

- Clicar em **Editar** em qualquer lote DOF abre o `EditDofLoteDialog` já preenchido com os dados do lote.
- Dentro do mesmo dialog, o usuário vê a lista de peças/produtos vinculados e tem um botão para **Incluir Produtos** (peças) que abre o fluxo já validado.
- Nenhum outro comportamento do módulo Madeiras/Móveis é afetado.