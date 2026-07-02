## Objetivo

Trocar o campo **Plano de Contas** do dialog "Novo Lançamento Financeiro" por um **Combobox** que permite:
- digitar para filtrar o nome/código da conta, **e**
- abrir a lista completa e escolher com o mouse (como já funciona hoje).

## Escopo

Arquivo único: `src/modules/financeiro/contas/components/FinanceiroDialogs.tsx`.

- Substituir o `<Select>` das linhas ~184–199 (campo `chart_account_id`) por um combobox baseado em `Popover` + `Command` (`CommandInput`, `CommandList`, `CommandEmpty`, `CommandGroup`, `CommandItem`) já disponíveis em `@/core/ui/library/{popover,command}`.
- Trigger: `Button variant="outline"` com aparência do `SelectTrigger` atual (mesmo tamanho/estilo), exibindo `code - name` da conta selecionada ou "Selecione a conta".
- Ícones: `ChevronsUpDown` no trigger, `Check` no item selecionado (lucide-react).
- Filtragem: `CommandInput` filtra pelo texto exibido (`{code} - {name}`).
- Selecionar item: `setValue('chart_account_id', account.id)` e fecha o popover.

Sem tocar em outros campos, outros dialogs, hooks, tipos, ou em Madeiras. Sem mudar o schema do formulário.