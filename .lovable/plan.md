## O que o usuário sente

Uma única venda aparece "várias vezes" no Financeiro. Isso é real, e a checagem no banco confirma três gravações distintas por orçamento ganho da Barão dos Móveis:

| Onde grava | Quem grava | Aparece na UI? | Volume atual |
|---|---|---|---|
| `mod_finance.cash_entries` — "Venda - Orçamento #X" | conversão do orçamento | Sim, aba **Lançamentos** | 48 lançamentos ainda "pendente", R$ 196.719 |
| `mod_finance.installments` — parcelas | RPC `create_moveis_installments_from_quote` | Sim, aba **Recebimentos** | 65 parcelas / 64 orçamentos |
| `mod_finance.transactions` — "sombra" | trigger `fn_create_finance_from_quote` | **Não** (nenhuma view pública lê) | 112 linhas |

## Os dois defeitos confirmados (não são só percepção)

**1. Receita contada em dobro em Lançamentos.**
Ao registrar o recebimento de uma parcela, a RPC `register_moveis_installment_payment` cria um **novo** lançamento de receita ("Recebimento parcela 1 do orçamento X", status pago) e atualiza o status apenas em `mod_finance.transactions` (tabela invisível). O lançamento original "Venda - Orçamento #X" continua **pendente para sempre**.
Exemplo real — ORC-2026-MQJVQLX7:
```text
Lançamentos:
  19/06  Venda - Orçamento #ORC-2026-MQJVQLX7   R$ 24.860,00   pendente
  15/07  Recebimento parcela 1 ORC-2026-MQJVQLX7 R$ 27.970,00   pago
```
Duas receitas para a mesma venda. Hoje já existem 11 recebimentos assim (R$ 51.430) somados por cima dos lançamentos de venda.

**2. Valores divergentes entre a venda e as parcelas.**
O lançamento de venda e as parcelas são gerados por caminhos diferentes e não se reconciliam. Casos confirmados: 25.300 × 31.800; 24.860 × 27.970; 3.810 × 5.000; 2.540 × 4.000; 234 × 312; 4.565 × 4.855. Há também orçamento com lançamento de venda e **nenhuma** parcela.

## Modelo alvo (uma venda = um título + suas parcelas)

```text
Venda (orçamento ganho)
  └── Título a receber  (1 lançamento, valor do pedido)
        ├── Parcela 1 → recebimento baixa a parcela E o título
        └── Parcela 2 → ...
```
Regra: **o recebimento nunca cria receita nova**; ele baixa a parcela e atualiza o título original (pendente → parcial → pago). Nenhum valor entra duas vezes no caixa.

## Plano

### Etapa 1 — Diagnóstico visível (sem risco)
Painel "Conciliação de Vendas" na aba Manutenção do Financeiro, listando por orçamento: valor do pedido, valor do lançamento de venda, soma das parcelas, soma dos recebimentos e um selo de status (OK / valor divergente / sem parcelas / receita duplicada). Serve para o cliente enxergar exatamente os 48 casos antes de qualquer correção.

### Etapa 2 — Corrigir a origem da duplicidade
Ajustar `register_moveis_installment_payment` para, em vez de criar um lançamento novo:
- baixar a parcela (como hoje);
- atualizar o **lançamento de venda original** em `cash_entries` (`status` pendente/parcial/pago, `payment_date`, valor recebido acumulado);
- manter o vínculo do recebimento em `installment_payments` (histórico preservado, sem virar receita nova).

### Etapa 3 — Alinhar valor da venda com as parcelas
Na geração das parcelas, o total das parcelas passa a ser a fonte do valor do título; se divergir do lançamento de venda, o lançamento é ajustado (e registrado no histórico). Orçamento ganho sem parcelas passa a gerar a parcela única automaticamente.

### Etapa 4 — Limpeza dos dados existentes
Script de correção pontual, aplicado somente após aprovação da lista da Etapa 1:
- os 11 lançamentos "Recebimento parcela..." viram baixa do título de venda correspondente (deixam de contar como receita extra);
- lançamentos de venda com valor divergente são acertados pelo valor real das parcelas;
- nada é apagado sem constar no relatório de conciliação.

### Etapa 5 — UI
Na aba **Lançamentos**, o título de venda ganha indicação "3/5 parcelas recebidas" com link para a aba **Recebimentos**, deixando claro que são a mesma venda vista de dois ângulos (título × cronograma), não dois valores.

### Fora de escopo
- Tabela sombra `mod_finance.transactions`: só será tratada depois, em etapa separada — hoje ela não alimenta nenhuma tela.
- Nada de Madeiras é alterado (os lançamentos `quote_id:` de Madeiras não possuem parcelas e seguem o fluxo atual).

## Detalhes técnicos

- Funções tocadas: `public.register_moveis_installment_payment`, `public.create_moveis_installments_from_quote`.
- Tabelas tocadas: `mod_finance.cash_entries` (status/valor), `mod_finance.installments`, `mod_finance.installment_payments` (sem mudança estrutural além de eventual coluna de vínculo do título).
- Views: `vw_mod_finance_transactions` (lê `cash_entries`) e `vw_mod_finance_installments` seguem como estão.
- Frontend: `src/modules/financeiro/contas/pages/Financeiro.tsx`, `MoveisReceivablesPanel.tsx` e um novo componente de conciliação.
- Toda alteração restrita à `hub_company_id` da Barão dos Móveis.
