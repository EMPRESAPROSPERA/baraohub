
## Decisão: solução definitiva e automática (escopo estrito Barão dos Móveis)

Análise confirmada no banco: hoje "converter em pedido" no Móveis **é** marcar o orçamento como `status='won'` (nenhum orçamento de Móveis usa `order_number`/`converted_at`). Portanto o gatilho correto e definitivo é `won`.

Uma única migration no banco, **sem tocar em uma linha de código** de Móveis, Madeiras, frontend ou edge function.

## O que a migration faz

**1) Função `mod_finance.fn_quote_won_to_cash_entry()` + trigger `AFTER INSERT OR UPDATE OF status` em `mod_crm.mod_crm_quotes`**

Regras da função (nesta ordem, com early-return):
- Se `hub_company_id <> Barão dos Móveis` → sai. **Madeiras nunca é afetada.**
- Se `NEW.status <> 'won'` → sai.
- Se `TG_OP='UPDATE' AND OLD.status='won'` → sai (evita re-inserção em edições posteriores do orçamento já ganho).
- Se `COALESCE(amount_net, amount_total, 0) <= 0` → sai.
- Insere em `mod_finance.cash_entries`:
  - `hub_company_id = NEW.hub_company_id`
  - `date = CURRENT_DATE`
  - `type = 'receita'`
  - `status = 'pendente'`
  - `amount = COALESCE(amount_net, amount_total)`
  - `account = 'Venda - Orçamento #' || quote_number`
  - `source_ref = 'quote:' || NEW.id`
  - `customer_supplier_id = NEW.customer_id`
  - `description = 'Lançamento automático — orçamento ganho'`
- `ON CONFLICT (hub_company_id, source_ref) DO NOTHING` (índice único já existe) → **nunca duplica**, inclusive protege os dois lançamentos que já inseri manualmente hoje (R$ 3.000 e R$ 12.000).

**2) Backfill idempotente (uma vez, na própria migration)**

`INSERT ... SELECT` de todos os orçamentos de Móveis com `status='won'` que **ainda não têm** um `cash_entries.source_ref = 'quote:<id>'` correspondente, aplicando as mesmas regras (valor > 0, mesmo `account`, mesmo `source_ref`). Assim tudo que já foi ganho e ficou órfão entra no financeiro como `pendente`, sem duplicar nada que já exista.

**3) Segurança**

- Função `SECURITY DEFINER` com `search_path = mod_finance, mod_crm, public` fixo.
- Guard de empresa é a **primeira** instrução da função.
- Nenhuma alteração em RLS, grants, views ou tabelas existentes.
- Nenhum arquivo do repositório é modificado.

## Reversível

Se algo der errado: `DROP TRIGGER trg_quote_won_to_cash_entry ON mod_crm.mod_crm_quotes;` volta ao comportamento manual atual. Os lançamentos criados ficam (ou podem ser apagados por `source_ref LIKE 'quote:%'`).

## O que NÃO muda (garantias de escopo)

- Madeiras: nada. Guard na primeira linha da função bloqueia.
- Código de Móveis (congelado): nada é tocado.
- Frontend, edge functions, RLS, grants, hooks React: nada é tocado.
- Ordens de produção e estoque de Móveis: nada é tocado (continuam como estão hoje).

## Comportamento final para o usuário

- Toda vez que um orçamento de Móveis for marcado como **Ganho**, aparece **automaticamente** um lançamento **pendente de receita** no Financeiro (Móveis), pronto para conciliação com os pagamentos parciais que entram pelo extrato.
- Os dois pedidos de hoje já estão lá (via inserção manual anterior) — o backfill os detecta como existentes pelo `source_ref` e não duplica.
- Pedidos "won" antigos que ficaram órfãos entram no Financeiro em uma única passada.

Se aprovar, aplico exatamente esta migration.
