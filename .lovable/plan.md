## Escopo (cirúrgico, só Financeiro)

Os dois botões que aparecem como barras grandes ao final da tela ("Novo Lançamento" gradiente azul→roxo e "Nova Conta Bancária") vêm do componente `src/modules/financeiro/contas/components/FinanceiroDialogs.tsx`, que hoje mistura duas responsabilidades:

1. Renderiza os `<Dialog>` de criação/edição de lançamento e de conta bancária (necessário e usado por handlers de edição em várias abas).
2. Também renderiza `<DialogTrigger asChild><Button>…</Button></DialogTrigger>` — esses `<Button>` viram filhos diretos do `<div className="flex-1 flex flex-col">` em `Financeiro.tsx`, esticam a largura toda e aparecem sobrepostos no rodapé da tela (exatamente o que a screenshot mostra).

Como os diálogos já são controlados por estado (`state.editDialogOpen` / `setEditDialogOpen`) e a criação de lançamento acontece pelos botões próprios das abas (Dashboard Gerencial, Lançamentos, etc.), os `DialogTrigger` são redundantes.

## Alterações

Arquivo único: `src/modules/financeiro/contas/components/FinanceiroDialogs.tsx`

1. Remover o bloco `<DialogTrigger asChild><Button><Plus/> Novo Lançamento</Button></DialogTrigger>` (linhas ~135-140) — manter o `<Dialog>` e `<DialogContent>` intactos, controlados por `editDialogOpen`.
2. Remover o bloco `<DialogTrigger asChild><Button variant="outline"><CreditCard/> Nova Conta Bancária</Button></DialogTrigger>` (linhas ~407-412) — manter o `<Dialog>` e `<DialogContent>` intactos.
3. Envolver o retorno das barras internas de configurações/reset (se houver algum outro `DialogTrigger` órfão no mesmo arquivo) — validação rápida durante a edição, mesma abordagem.

## Melhoria de UX (mínima, sem mudar layout global)

Em `src/modules/financeiro/contas/pages/Financeiro.tsx`:

- Ajustar o container dos `Tabs` para tornar a barra de abas com scroll horizontal mais suave (`scrollbar-thin` já usado no projeto) e adicionar `whitespace-nowrap` nos `TabsTrigger` para evitar quebra em telas ~950px como a da screenshot.
- Trocar o `<Input>` de busca por um `<Input>` com ícone à esquerda para reduzir confusão visual com o botão "Filtros".

Nenhuma lógica de negócio, hook, migration ou schema muda. Nenhum arquivo fora de `src/modules/financeiro/contas/` é tocado. Madeiras não é afetada.

## Riscos

Baixo. Se algum ponto ainda dependesse do trigger visual, o dialog continuaria abrindo via `setEditDialogOpen(true)` (padrão já usado no `handleEditEntry`). Vou fazer um `rg` por qualquer chamada externa que dependa dos triggers antes de remover.

## Validação

- `bun run build` para garantir compilação.
- Abrir aba Dashboard do Financeiro Móveis: as duas barras devem sumir; abas ficam legíveis; botão "Novo Lançamento" continua funcionando via cards existentes (que já chamam `setEditDialogOpen`).