# Integração Financeira na Conversão de Orçamento → Pedido

## Decisões confirmadas

| Item | Valor |
|---|---|
| Valor base | `amount_total` |
| Data inicial | `CURRENT_DATE` (hoje) |
| Conta contábil | Mapear via `payment_terms` (à vista vs. a prazo) |
| Parcelamento | 1 entry por parcela conforme termo (ex.: 30/60/90 = 3 entries) |
| Status | `pendente` |
| Escopo temporal | **Apenas próximos pedidos** — orçamentos já convertidos não retroagem |

## Como vai funcionar

Na RPC `public.generate_production_orders_from_quote(p_quote_id uuid)` — que já é chamada no convert — adicionar um bloco final que, **após** criar as OS, insere lançamentos em `mod_finance.cash_entries`.

### Lógica de parcelamento

A RPC lê o nome do `mod_finance.payment_terms` referenciado em `quotes.payment_terms` (ou o texto livre, se não for UUID):

1. **Extrai dias do nome** via regex: `30`, `30/60`, `30/60/90`, `30/60/90/120`, etc.
2. **Se encontrar N dias** → cria N parcelas:
   - `amount = round(amount_total / N, 2)` (última parcela ajusta centavos)
   - `date = CURRENT_DATE + dias[i]`
3. **Se não encontrar (à vista, vazio, etc.)** → 1 parcela única:
   - `amount = amount_total`
   - `date = CURRENT_DATE`

### Mapeamento de conta contábil

| Termo | Conta (`chart_account_id`) |
|---|---|
| Contém "vista", "pix", "dinheiro", "débito" | `3.1.001 — Vendas à Vista` |
| Caso contrário (parcelado, crédito, prazo) | `3.1.002 — Vendas a Prazo` |

A RPC busca o `id` da `chart_of_accounts` por `code` (`3.1.001` / `3.1.002`) filtrando pelo `hub_company_id` do quote — com fallback global se não houver específico do tenant.

### Campos preenchidos em `cash_entries`

```
type                  = 'receita'
account               = 'Vendas'
amount                = parcela calculada
date                  = vencimento da parcela
status                = 'pendente'
chart_account_id      = mapeado (vista vs prazo)
customer_supplier_id  = quote.customer_id
payment_method_id     = quote.payment_method_id (se houver)
hub_company_id        = quote.hub_company_id
description           = 'Pedido <quote_number> — Parcela X/N'
source_ref            = 'CRM_QUOTE:<quote_id>:<n>'   ← idempotência por parcela
document_number       = quote.order_number ou quote_number
```

### Idempotência

Antes de inserir, a RPC verifica se já existe `cash_entries` com `source_ref LIKE 'CRM_QUOTE:<quote_id>:%'`. Se já houver qualquer lançamento, **não cria nada** (evita duplicar em re-conversões). Mesmo padrão da OS.

### Não retroativo

Orçamentos já convertidos antes desta migration **não geram lançamentos automaticamente**. A função só dispara via RPC, e a RPC só roda durante o convert. Para os 0 lançamentos que já existem para o quote `eb535059…`, não fazemos nada (conforme decisão).

## Arquivos a alterar

1. **Migration nova**: `supabase/migrations/<timestamp>_add_finance_to_convert_rpc.sql`
   - Recria `public.generate_production_orders_from_quote` adicionando o bloco financeiro ao final, mantendo toda a lógica de OS já corrigida (COALESCE de `product_name`, marker `[CRM_QUOTE:…]`).

2. **Nada no frontend** — o convert já chama a RPC.

## Validação pós-implementação

1. Criar orçamento de teste no Móveis com `payment_terms` "À vista" → converter → verificar 1 entry em `mod_finance.cash_entries` com vencimento hoje.
2. Criar orçamento com termo "30/60/90" → converter → verificar 3 entries com vencimentos +30/+60/+90 dias e soma = `amount_total`.
3. Re-rodar a RPC para o mesmo quote → 0 novos lançamentos (idempotência).
4. Confirmar que listagem do Financeiro (`/financeiro`) mostra os lançamentos do tenant correto.

## Pontos técnicos

- `mod_finance.cash_entries.payment_terms` não existe na tabela — o termo fica refletido apenas no `description` e na escolha do `chart_account_id`.
- Se `quote.payment_terms` for um UUID que não bate com nenhum `payment_terms.id` existente, tratamos como "à vista" (fallback seguro).
- A RPC continua `SECURITY DEFINER` com `search_path` controlado.
- Nenhuma alteração em RLS — `mod_finance.cash_entries` já tem isolamento por `hub_company_id`.
