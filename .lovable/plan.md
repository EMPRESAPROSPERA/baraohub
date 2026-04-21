

## Auditoria + correção cirúrgica — 2 bugs no fluxo Pedido + PDF

### Bug 1 — "Erro ao converter em pedido: schema must be one of..."

**Causa raiz (dupla):**

1. **RPC quebrada.** `public.generate_production_orders_from_quote` (migration `20260419181557`) faz:
   ```sql
   INSERT INTO mod_production.orders
     (quote_id, quote_item_id, customer_id, hub_company_id, product_id, product_name,
      quantity, unit_price, total_price, status, created_at)
   ```
   Mas `mod_production.orders` **não tem** as colunas `quote_item_id`, `product_id`, `unit_price`, `total_price`. Consulta no banco confirma; colunas reais relevantes: `id, order_id, product_name, quantity, status, quote_id, customer_id, hub_company_id, mod_quote_id, mod_customer_id, payment_terms, quality_notes, ...`. Logo a RPC sempre retorna `42703 column "quote_item_id" of relation "orders" does not exist` (visível no console).

2. **Fallback manual também quebrado.** Quando a RPC falha, `QuotationModule.tsx:600-602` chama `createProductionOrderMutation` que faz:
   ```ts
   await supabase.schema('mod_production').from('orders').insert(productionItems);
   ```
   O cliente PostgREST **não expõe** o schema `mod_production` (mensagem: "schema must be one of: public, mod_finance, storage, graphql_public, mod_stock"). Resultado: o erro do schema sobrescreve o erro real e estoura para o usuário.

**Correção (cirúrgica, sem nova migration de schema):**

| Onde | O quê |
|---|---|
| Nova migration | `CREATE OR REPLACE FUNCTION public.generate_production_orders_from_quote` removendo `quote_item_id`, `product_id`, `unit_price`, `total_price` do INSERT (alinhar com colunas reais de `mod_production.orders`). Manter campos válidos: `quote_id, customer_id, hub_company_id, product_name, quantity, status, created_at`. Retornar contagem. |
| `QuotationModule.tsx` linhas 539-574 (`createProductionOrderMutation`) | Remover `supabase.schema('mod_production').from('orders')...` (impossível via REST). Trocar por chamada à mesma RPC `generate_production_orders_from_quote` ou simplesmente apagar o fallback — a RPC corrigida é suficiente. Recomendado: remover o fallback inteiro e fazer a `convertToOrderMutation` (linhas 577-617) propagar erro real da RPC, sem `console.warn` mascarando. |
| `QuotationModule.tsx` linha 543 (verificação de existência prévia) | Trocar `supabase.schema('mod_production').from('orders').select('id').eq('quote_id', quoteId)` por `supabase.from('vw_mod_production_orders').select('id').eq('quote_id', quoteId)` (view já está em `TABLES.PRODUCTION_ORDERS` e é exposta). |
| `QuotationModule.tsx` linha 631 (delete on cancel) | Mesma troca: usar uma RPC nova `delete_production_orders_for_quote(uuid)` ou ignorar — não pode acessar `mod_production` direto via REST. |
| `useQuotationMutations.ts` linhas 173-224 | Já usa só RPC: nada a mexer ali além de garantir que RPC corrigida funcione. |

**Não tocar:** schemas expostos no Supabase, FK existente da migration `20260419181557`, `vw_mod_production_orders`, código de produção.

### Bug 2 — PDF não traz endereço do cliente

**Causa raiz:** `src/modules/comercial/crm/nicho/madereira/hooks/useCustomers.ts` linha 59 faz SELECT minimalista para "otimização de autocomplete":
```ts
.select('id, name, document, phone, email, is_active, hub_company_id, created_at, updated_at')
```
Não inclui `street_type, street_name, number, neighborhood, city, state, zip_code, complement, full_address, ...`. O wizard joga esse objeto truncado direto em `quoteData.customer` → `WoodQuotationN8NService` envia ao N8N → log do usuário confirma `customer` sem endereço. A view `vw_mod_crm_customers` **tem** todos esses campos.

**Correção (1 linha):**

| Onde | O quê |
|---|---|
| `useCustomers.ts` linha 59 | Expandir SELECT incluindo: `street_type, street_name, number, complement, neighborhood, city, state, zip_code, block, lot, condominium, km, reference, phone_secondary, full_address, customer_type`. Manter `staleTime` 5min — overhead irrisório (mesma linha, só mais colunas). |

**Efeito colateral positivo:** PDF de aprovação (`ApprovedQuotationPDF.tsx`) e gerador legacy (`QuotationPDFGenerator.tsx`) — ambos já leem `customer_address`, `customer_bairro`, `customer_cep` — passam a receber dados reais sem outras mudanças.

**Não tocar:** view, RLS, sanitizer de write, hook de update/create do customer.

### Arquivos tocados

| Arquivo | Mudança | Risco |
|---|---|---|
| Nova migration SQL | Recriar RPC `generate_production_orders_from_quote` com colunas válidas | Baixo — substitui versão quebrada |
| `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx` | Remover acessos a `supabase.schema('mod_production')` (linhas ~543, 566, 631); simplificar fallback removendo `createProductionOrderMutation` ou redirecionar para RPC | Médio — escopo MADEIRAS |
| `src/modules/comercial/crm/nicho/madereira/hooks/useCustomers.ts` linha 59 | Expandir lista de colunas no SELECT | Baixíssimo |

**Não tocar:** `useQuotationMutations.ts` (já usa RPC), wizard, steps, view `vw_mod_crm_customers`, RLS.

### Validação obrigatória

1. **MADEIRAS — converter pedido**
   - Aprovar orçamento → "Converter em Pedido".
   - Esperado: toast "Pedido PED-YYYY-XXXX Criado!" com N OS geradas. Sem erro de schema.
   - SQL de prova: `SELECT count(*) FROM mod_production.orders WHERE quote_id = '<id>';`
2. **MADEIRAS — PDF com endereço**
   - Editar/abrir orçamento de cliente com endereço cadastrado.
   - Gerar preview PDF.
   - Esperado: `ENDEREÇO`, `CEP`, `BAIRRO`, `CIDADE` preenchidos no PDF; payload N8N (console raw data) traz `customer.street_name`, `customer.zip_code`, etc.
3. **MOVEIS — não-regressão**
   - Confirmar que conversão e PDF de móveis não regrediram (usam mesmo hook de customers + mesma RPC).

### Entrega ao final

- Diff dos 2 arquivos TS + 1 migration SQL.
- 2 queries SQL para prova de persistência.
- Confirmação explícita de não-regressão MOVEIS.

