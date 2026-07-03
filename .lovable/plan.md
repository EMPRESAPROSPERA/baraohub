## Diagnóstico aprofundado

Você está certo: minha leitura anterior estava incompleta porque eu olhei só os campos agregados do orçamento. Ao cruzar com os itens, ficou claro que o desconto foi aplicado duas vezes.

### O que existe hoje no banco para o orçamento da Aline

Orçamento `ORC-2026-MR3T2ROL` / `cb626b22-c961-4f42-bb1a-64272f7e5e5a`:

```text
Cliente: ALINE PIANCA
Item: 2 x R$ 350,00 = R$ 700,00
amount_discount: R$ 60,00
amount_total: R$ 640,00
amount_net: R$ 580,00
Financeiro/cash_entries.amount: R$ 580,00
```

O valor correto final deveria ser:

```text
R$ 700,00 venda bruta
- R$ 60,00 desconto
= R$ 640,00 líquido correto para financeiro
```

Mas o banco está com:

```text
amount_total = 640
amount_discount = 60
amount_net = 580
```

Ou seja: `amount_total` já foi salvo líquido, e depois o sistema subtraiu o desconto novamente para gerar `amount_net`.

## Causa raiz

A causa está no salvamento do orçamento no frontend, em `useSalesQuotationForm.ts`:

```ts
discount_amount: quotationForm.discount || 0,
total: items.reduce((acc, item) => acc + item.total, 0) - (quotationForm.discount || 0),
```

Depois, o repositório `SalesRepository.update` transforma esse `total` em `amount_total` e calcula:

```ts
amount_net = amount_total - amount_discount
```

Com os números da Aline:

```text
items total = 700
frontend envia total = 700 - 60 = 640
repositório salva amount_total = 640
repositório calcula amount_net = 640 - 60 = 580
financeiro usa amount_net = 580
```

Então o erro não nasceu no financeiro. O financeiro apenas consumiu o `amount_net` já errado.

## Também encontrei outro ponto importante

Existem múltiplos triggers/rotas financeiras ligadas ao status `won` em `mod_crm.mod_crm_quotes`:

- `mod_finance.fn_quote_won_to_cash_entry()` cria lançamento em `mod_finance.cash_entries`.
- `public.fn_create_finance_from_quote()` cria lançamento em `mod_finance.transactions`.
- `public.fn_moveis_trigger_finance_auto()` chama `create_moveis_finance_from_quote()`.
- O frontend também chama `approveQuoteWithFinancialIntegration` em um fluxo de status.

Para este caso da Aline, o registro visível no modal veio de `mod_finance.cash_entries`, com `source_ref = quote:cb626b22...`, valor R$ 580 e cliente vinculado corretamente.

## Plano de correção mínimo

### 1. Corrigir o cálculo ao salvar orçamento

Alterar somente o cálculo enviado por `useSalesQuotationForm.ts`:

```ts
// hoje, errado para a regra atual do repositório
total: somaDosItens - desconto

// correto
total: somaDosItens
```

Mantém:

```ts
discount_amount: desconto
```

Assim o `SalesRepository.update` passa a salvar corretamente:

```text
amount_total = 700
amount_discount = 60
amount_net = 640
```

### 2. Corrigir o orçamento existente da Aline

Atualizar apenas o orçamento `cb626b22-c961-4f42-bb1a-64272f7e5e5a` para:

```text
amount_total = 700
amount_discount = 60
amount_net = 640
```

### 3. Corrigir o lançamento financeiro existente da Aline

Atualizar apenas o lançamento `04ea67a2-0339-45cf-bcf4-c086b2c1fbbd` para:

```text
amount = 640
```

E ajustar a descrição para deixar explícito:

```text
Lançamento automático — orçamento ganho | Venda: R$ 700,00 | Desconto: R$ 60,00 | Líquido: R$ 640,00
```

### 4. Não mexer no restante

Não alterar:

- UI/layout.
- Módulo Madeiras.
- Fluxos de Produção/OS.
- RLS.
- Estrutura de tabelas.
- Templates/PDF.
- Outros lançamentos históricos.

## Observação sobre o cliente não aparecer no modal

O vínculo do cliente está correto no financeiro:

```text
customer_supplier_id = e8e37600-1487-4220-9b5e-54bfb9054d2e
customer_name = ALINE PIANCA
```

O problema visual é que o modal do financeiro não renderiza um campo “Cliente” nessa tela; ele mostra plano, centro de custo, forma de pagamento, conta, vencimento etc. Como esses campos não são preenchidos pelo trigger, aparecem como `N/A`. Isso é um ajuste separado de UI e eu não vou incluir nesta correção para manter o escopo mínimo.

## Escopo sensível

Essa correção toca o fluxo de orçamento de Móveis, que está congelado. Porém é uma correção pontual de bug de cálculo financeiro, limitada ao salvamento do orçamento e ao dado específico já incorreto da Aline.
