

# Plano: corrigir erro "Element type is invalid" no ModuleHeader do Financeiro

## Causa raiz
O erro diz: `got: <DollarSign />` — ou seja, alguém está passando o **elemento JSX já instanciado** (`<DollarSign />`) na prop `icon` do `ModuleHeader`, em vez de passar o **componente** (`DollarSign`).

`ModuleHeader` espera `icon: React.ElementType` e renderiza internamente como `<Icon className="..." />`. Quando recebe `<DollarSign />` (já um ReactElement), o React tenta fazer `React.createElement(<DollarSign />, ...)` → "Element type is invalid".

Isso aconteceu provavelmente na última edição do `Financeiro.tsx`, onde o ícone do header passou a ser passado errado.

## Investigação (read-only)
1. Abrir `src/modules/financeiro/contas/pages/Financeiro.tsx` e localizar o uso de `<ModuleHeader ... icon={...} />`.
2. Confirmar se está como `icon={<DollarSign />}` (errado) em vez de `icon={DollarSign}` (correto).
3. Buscar outros usos no Financeiro Móveis (Dashboard, Contas, Fluxo, DRE, Importar) que possam ter o mesmo padrão.

## Correção (cirúrgica)
- Trocar `icon={<DollarSign />}` por `icon={DollarSign}` no `ModuleHeader` do `Financeiro.tsx`.
- Se houver `<ModuleTabTrigger icon={<X />}>` com mesmo padrão, corrigir igual.
- Nada além disso.

## Arquivos a alterar
- `src/modules/financeiro/contas/pages/Financeiro.tsx` (apenas a prop `icon` do ModuleHeader / ModuleTabTrigger)

## Escopo NÃO alterado
- `ModuleHeader.tsx`, Madeiras, auth, RLS, parser PagBank, importador, hooks.

## Verificação
1. `/financeiro` (Móveis) abre sem ErrorBoundary.
2. Header mostra ícone DollarSign corretamente.
3. Abas renderizam.
4. Madeiras `/financeiro` continua sem regressão.

