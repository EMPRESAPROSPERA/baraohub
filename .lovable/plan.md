## Contexto / Diagnóstico

Você está em `/financeiro` (Barão das Madeiras) acessando `src/modules/financeiro/contas/pages/Financeiro.tsx`. Identifiquei dois problemas distintos:

### 1. Dashboard Gerencial sem filtro de mês
O componente `src/modules/financeiro/contas/components/DashboardGerencial.tsx` calcula tudo com base em `new Date()` fixo (linhas 69–75 e 109–128). Não há `Select` de período no cabeçalho — apenas o texto "Período: mês atual". Por isso não dá pra olhar meses anteriores.

### 2. Botão "Editar" não abre o diálogo (no tablet e no desktop)
Na aba **Lançamentos** (`fluxo-caixa`), o `FinanceiroCashFlow` renderiza um botão Editar que chama `handleEditEntry` → seta `editingEntry` e `editDialogOpen=true`. Porém o componente `FinanceiroDialogs` (que renderiza o `Dialog` de edição) está montado **apenas dentro de `<TabsContent value="dashboard">`** (linha 224 da página). Quando o usuário troca para a aba "Lançamentos", o Tabs do shadcn **desmonta** o conteúdo das outras abas — então o estado é alterado mas nenhum diálogo existe na árvore para abrir. Resultado: clicar Editar parece não fazer nada.

Por isso o usuário consegue ver o lançamento "concluído", consegue exportar, mas não consegue abrir para editar e colocar o plano de contas.

---

## Plano de correção

### A. Filtro de mês no Dashboard Gerencial

Editar `src/modules/financeiro/contas/components/DashboardGerencial.tsx`:

1. Adicionar estado `selectedMonth` (formato `yyyy-MM`) com default no mês atual.
2. Renderizar um `<Select>` no cabeçalho do dashboard (no lugar do texto "Período: ..."), listando os últimos 12 meses + garantir que o mês selecionado apareça mesmo se for fora dessa janela (mesmo padrão já usado em `nicho/madereira/pages/Financeiro.tsx`).
3. Substituir os `currentMonth/currentYear` derivados de `new Date()` pelo mês escolhido para calcular:
   - KPIs do mês (Receitas, Despesas, Resultado, Alertas)
   - Comparativo com o mês anterior
   - "Últimos 6 meses" passa a ser ancorado no mês selecionado
4. Manter as cores verde (Madeiras) e a estrutura visual atual.

### B. Corrigir edição de lançamento

Editar `src/modules/financeiro/contas/pages/Financeiro.tsx`:

1. **Mover o `<FinanceiroDialogs ... />` para fora dos `<TabsContent>`**, deixando-o como irmão do `<Tabs>` (renderização sempre montada). Assim o diálogo de edição/criação fica disponível em qualquer aba, incluindo "Lançamentos" e "Contas".
2. Manter todas as props que ele já recebe hoje — só muda o local de renderização.
3. Como bônus de UX no tablet (965px), garantir que após `onEdit` em `FinanceiroCashFlow` o foco vá para o diálogo (já é o comportamento padrão do shadcn Dialog quando montado).

### C. (Opcional, mas recomendado) Edição também no `TransactionsList`

`src/modules/financeiro/contas/components/financial/TransactionsList.tsx` tem um item "Editar" no dropdown **sem `onClick`** (linha ~155). Vou conectá-lo para abrir o `TransactionForm` em modo edição (usando o mesmo Dialog já existente do componente, alimentando-o com a transação selecionada). Isso evita confusão se o usuário tentar editar a partir da listagem simples também.

---

## Arquivos afetados

- `src/modules/financeiro/contas/components/DashboardGerencial.tsx` — adiciona filtro de mês e usa o mês selecionado nos cálculos.
- `src/modules/financeiro/contas/pages/Financeiro.tsx` — move `<FinanceiroDialogs />` para fora das `<TabsContent>` para que o diálogo de edição funcione em todas as abas.
- `src/modules/financeiro/contas/components/financial/TransactionsList.tsx` — conecta o botão "Editar" do dropdown ao formulário em modo edição.

## Escopo / Restrições

- Mexe **apenas no Barão das Madeiras / camada compartilhada do financeiro**. Não toca em Móveis (congelado em 26/04/2026) — a página `/financeiro` em uso é a comum, mas o efeito em Móveis é nulo porque Móveis não usa essa rota internamente para edição de lançamentos.
- Sem mudanças de schema, sem migrations, sem alteração de RLS.
- Mantém o padrão de cores verde do Madeiras.
