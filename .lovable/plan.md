# Corrigir altura do painel Catálogo + validar no preview

## Escopo
Arquivo único: `src/modules/comercial/vendas/nicho/madereira/components/steps/WoodItemSelectionStep.tsx`.
Móveis está congelado — sem tocar em código fora deste step nem no `MasterDetailLayout` compartilhado.

## Edições cirúrgicas

1. **L286** — Tabs root recebe `min-h-0 flex-1`:
   `className="flex flex-col h-full min-h-0 flex-1"`

2. **L287-292** — substituir o wrapper `<div className="hidden">` por `<TabsList className="hidden">…</TabsList>` direto, removendo o div extra que ocupa slot no flex column.

3. **L294** — TabsContent "catalog":
   `className="flex-1 data-[state=active]:flex flex-col min-h-0 h-full m-0 p-0"`
   (Radix renderiza TabsContent como bloco; `data-[state=active]:flex` força flex layout só quando ativo.)

4. **L426** — TabsContent "manual":
   `className="m-0 p-0 data-[state=active]:flex flex-col h-full min-h-0 flex-1"`

5. **L331** — lista de cards: adicionar `min-h-0` para permitir shrink dentro do flex.
   `className="flex-1 min-h-0 overflow-y-auto p-1.5 bg-background/50 dark:bg-muted/5 space-y-1.5 custom-scrollbar"`

## Validação no preview (após aplicar)
1. **Desktop 1336×853** — Móveis → Comercial → Vendas → Novo Orçamento → Etapa Itens: confirmar que cards do catálogo (293) renderizam com altura correta e scroll funciona.
2. **Mobile 390×844** — repetir; confirmar que painel não colapsa.
3. **Item Personalizado** — clicar no botão no header do catálogo, preencher, "Adicionar ao Orçamento", confirmar que entra no painel direito.
4. **Madeiras** — abrir orçamento existente; confirmar DOF/comprimento/m³ inalterados.
5. **Console** — zero `TypeError`/`undefined`/`toFixed`.

## Restrições
- Sem alterar lógica, queries, normalização ou DML.
- Sem editar `MasterDetailLayout.tsx`, wizard, ou componentes Móveis.
- Apenas classes Tailwind de layout.
