## Contexto

Hoje em Barão dos Móveis 2 orçamentos foram marcados como **won** mas **não geraram lançamento** em `mod_finance.cash_entries`:

| Orçamento | Valor | Cliente | Hora |
|---|---|---|---|
| ORC-2026-MR2GRQUI (`738e87dc…`) | R$ 3.000,00 | `9cf88a36…` | 19:23 |
| ORC-2026-MR22BRLO (`d8b2f174…`) | R$ 12.000,00 | `7548f5c3…` | 12:39 |

Você confirmou que foi **um pedido grande com pagamento parcial** — logo precisa aparecer no financeiro para conciliar com o extrato.

Isto é uma **exceção ao congelamento de Móveis**, feita de forma cirúrgica só na integração comercial→financeiro.

## Passo 1 — Backfill imediato (dados, sem código)

Inserir 2 linhas em `mod_finance.cash_entries` (via ferramenta de dados, com sua aprovação) para os 2 orçamentos:

- `hub_company_id` = Móveis (`f7e8d9c0-…`)
- `type` = `receita`, `account` = `Vendas`, `status` = `pendente` (você concilia manualmente conforme os pagamentos parciais entram)
- `amount` = 3000 / 12000
- `date` = 2026-07-01
- `source_ref` = `quote:<id>` (bloqueia duplicata futura)
- `description` = `Receita do orçamento aprovado ORC-2026-MR2GRQUI` / `…MR22BRLO`
- `customer_supplier_id` = customer_id do orçamento

Com isso os R$ 3.000 e R$ 12.000 aparecem hoje no Financeiro de Móveis e você casa manualmente com as parcelas do extrato (o PIX de R$ 3.000 do Francisco já está lá como `BRAD-…`).

## Passo 2 — Correção cirúrgica (código, só Móveis, escopo mínimo)

Investigar por que o hook `approveQuoteWithFinancialIntegration` não é disparado no fluxo de "won" de Móveis (o hook existe em `src/modules/financeiro/contas/hooks/useFinancialIntegration.ts` e insere com `source_ref = quote:<id>`).

Ações previstas (a confirmar após a leitura dos arquivos do wizard/dialog de venda Móveis — nenhum arquivo será tocado sem antes eu te mostrar exatamente onde e o quê):

1. Localizar o ponto onde o status do orçamento Móveis vira `won` (provável `SalesQuotationDialog` / hook `useUpdateQuoteStatus` do fluxo Móveis).
2. No `onSuccess` desse ponto, chamar `approveQuoteWithFinancialIntegration.mutateAsync({...})` só quando `status === 'won'` e `hub_company_id === Móveis`, passando `quoteId`, `amount = amount_total`, `customerName`, `companyId`, `customerId`.
3. Remover a gravação em `TABLES.QUOTES_VIEW.financial_entry_id` do próprio hook (essa coluna não existe mais em `mod_crm_quotes` — foi o motivo silencioso do fluxo ter parado). Manter só a inserção em `cash_entries` com `source_ref = quote:<id>`.
4. Escopo do arquivo tocado: **apenas** o hook de integração + o handler de "won" de Móveis. **Nada** de schema, RLS, layout, Madeiras, ou lógica de estoque.

## Detalhes técnicos

- Deduplicação já garantida pelo índice único `(hub_company_id, source_ref)` em `cash_entries` — rodar o backfill 2x não duplica.
- Status inicial = `pendente` (não `pago`) para respeitar o fluxo de pagamento parcial; conciliação manual muda para `pago` conforme o extrato baixa.
- Não altera nada em Madeiras (o hook já é compartilhado, mas o gatilho novo é condicionado a `hub_company_id === Móveis`).

## O que preciso do seu OK

- **A)** Só Passo 1 (backfill dos 2 pedidos agora, sem tocar código). Rápido, resolve hoje, mas os próximos "won" de Móveis vão continuar não lançando.
- **B)** Passo 1 + Passo 2 (backfill + religar a integração). Recomendado, resolve hoje e no futuro. Viola o congelamento de Móveis de forma cirúrgica — preciso do seu OK explícito.

Me confirme A ou B para eu executar.
