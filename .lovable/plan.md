
# Auditoria Cirúrgica P0 — Pós-conversão (Barão dos Móveis)

> Somente diagnóstico. Nenhuma alteração no código, banco, RPC, FK ou tabelas.

## Caso real auditado

- Quote CRM: `eb535059-0a6f-461b-8a4f-f47aa8ede08e` (status `won`, R$ 4.410)
- Cliente: Mario Augusto Rodrigues Azevedo (`115c5180-…`) — endereço **existe** no CRM:
  `Rua Francisco Rodrigues, 87, Parque Campolim, 265, SP`
- 3 itens (ADEGA070313, APARAD070564, APARAD071179), todos com `product_name = ''` (vazio) e SKU/medidas no `description` JSON
- 3 OS criadas em `mod_production.orders` com `[CRM_QUOTE:eb535059…]` em `issue_notes` ✅
- 0 lançamentos em `mod_finance.cash_entries` para esse cliente/quote ❌

---

## 1) Endereço não aparece no pedido — CAUSA RAIZ

**Onde está**: `src/modules/comercial/vendas/shared/repositories/SalesRepository.ts` → `SupabaseSalesFallback.list()` (linhas 141–152).

A listagem usada nos cards de orçamento/pedido carrega **somente** `id, name, phone, email` da view `vw_mod_crm_customers`:

```ts
.select('id, name, phone, email')   // ← endereço NÃO é carregado
```

Resultado: o objeto `Quotation` montado em `list()` (linhas 180–203) não inclui `customer_address`, `customer_cep`, `customer_cidade`, etc. Esses campos só existem quando se abre detalhes (`getById`, linha 219, que carrega tudo corretamente).

**Confirmação no banco**:
- `vw_mod_crm_customers` expõe `address`, `full_address`, `city`, `zip_code`, `street_name`, `number`, `neighborhood` ✅
- O cliente do quote testado tem `full_address` populado ✅
- Logo, **o dado existe**; o problema é puramente de SELECT incompleto na listagem.

**Menor correção segura**: ampliar o `select` em `SupabaseSalesFallback.list()` para incluir os campos de endereço e mapeá-los em `customer_address / _cep / _cidade / _bairro / _document` no objeto retornado (mesmo padrão já implementado em `getById`).

**Camada da correção**: **frontend** (1 arquivo, ~10 linhas). Não exige migration nem mudança de view.

---

## 2) OS de produção sem todos os itens — CAUSA RAIZ

As 3 OS foram criadas (1 por item ✅), mas **`product_name` está vazio** em todas. Olhando os dados de `mod_crm.mod_crm_quote_items`:

| product_sku   | product_name | description (JSON com medidas) |
|---------------|--------------|--------------------------------|
| ADEGA070313   | `""`         | `{"measurement":"0.6 x 0.9", …}` |
| APARAD070564  | `""`         | `{"measurement":"1 x 0.9", …}`   |
| APARAD071179  | `""`         | `{"measurement":"1.6 x 0.9", …}` |

A RPC `generate_production_orders_from_quote` faz:

```sql
SELECT product_name, quantity, description
  FROM mod_crm.mod_crm_quote_items
 WHERE quote_id = p_quote_id
```

Como `product_name` na tabela base está vazio (Móveis grava o nome só em `product_sku` + JSON description), a OS herda o vazio. Não é problema da RPC nem da FK — é falta de **fallback de nome** no INSERT.

**Confirmações**:
- Todos os 3 itens viraram OS (não há item perdido) ✅
- Quantidade copiada correta (1 cada) ✅
- O que falta: **rótulo legível** do produto na OS

**Menor correção segura — duas opções, ambas só na RPC**:

- **Opção A (mínima)**: trocar `product_name` no SELECT por
  `COALESCE(NULLIF(product_name,''), product_sku, 'Item')`
  Resultado imediato: OS passa a mostrar `ADEGA070313`, `APARAD070564`, etc.

- **Opção B (mais rica)**: fazer LEFT JOIN com `mod_estoque_produto` por SKU para puxar o nome real do produto do catálogo. Funciona se a vinculação SKU estiver consistente.

**Camada da correção**: **RPC** (`public.generate_production_orders_from_quote`). Frontend e tabela ficam intactos.

**Importante (efeito colateral controlado)**: a idempotência por `[CRM_QUOTE:<uuid>]` já está em vigor — re-rodar a RPC para um quote já convertido devolve 0 sem duplicar. Para reprocessar este quote específico seria necessário deletar as 3 OS existentes antes (decisão sua).

---

## 3) Financeiro NÃO está sendo alimentado — CONFIRMADO

**Resultado do banco** (consulta direta a `mod_finance.cash_entries`):

```sql
WHERE customer_supplier_id = '115c5180-…'  → 0 linhas
   OR source_ref ILIKE '%eb535059%'        → 0 linhas
```

Nenhuma receita/lançamento foi gerado para o quote convertido.

**Por que não foi**: existe um helper `FinancialIntegrationService.createRevenueFromQuote` em `packages/lib/services/financial-integration-service.ts`, mas:

- Ele aponta para tabelas legadas (`from('cash_entries')` sem schema, `from('quotes')`) que **não existem mais** — a tabela atual é `mod_finance.cash_entries` e o orçamento vive em `mod_crm.mod_crm_quotes`.
- Ele **não é invocado** em momento algum dentro de `convertToOrderMutation` (linhas 558–603 de `QuotationModule.tsx`). Confirmado via `rg`: zero referências a `createRevenueFromQuote`, `cash_entries` ou `FinancialIntegrationService` nesse arquivo e em `SalesRepository.ts`.
- A RPC `generate_production_orders_from_quote` também não cria lançamento financeiro — ela só insere em `mod_production.orders`.

**Conclusão**: o fluxo de "Converter em Pedido" hoje executa apenas:
1. `update status = 'won'` em `mod_crm.mod_crm_quotes`
2. `INSERT` em `mod_production.orders` via RPC

O financeiro **não é tocado**. Isso é consistente com a memória `mem://constraints/barao-moveis/manual-stock-week-one` (baixa de estoque manual no go-live), mas o usuário precisa decidir se o lançamento financeiro também deve ser manual ou automático.

---

## Resumo executivo

| Item | Status atual | Causa | Camada da correção | Risco |
|---|---|---|---|---|
| Endereço no pedido | ❌ não aparece na lista | `SELECT` incompleto em `SupabaseSalesFallback.list()` | Frontend | Baixo |
| Itens completos na OS | ✅ todos vieram, ❌ sem nome | `product_name` vazio na tabela CRM (Móveis usa `product_sku`) | RPC (COALESCE) | Baixo |
| Financeiro alimentado | ❌ zero lançamentos | Nenhum código chama integração financeira no convert | Decisão de produto + frontend/RPC | Médio (precisa definir conta, plano, status default) |

## Perguntas antes de qualquer correção

1. Endereço na **listagem** ou também precisa aparecer em algum outro card específico (kanban, OS, etc.)?
2. OS deve mostrar **SKU** (Opção A — mínima) ou **nome do produto do catálogo** (Opção B — JOIN com estoque)?
3. Lançamento financeiro automático no convert deve ser:
   - receita pendente em "Vendas"? valor = `amount_net` ou `amount_total`?
   - data = hoje ou conforme `delivery_forecast`?
   - vincular ao `customer_id` em `customer_supplier_id`?
   - origem (`source_ref`) deve usar `quote_number` ou `id`?
4. Manter regra atual de "baixa manual de estoque" (memory ativa) ou financeiro entra junto agora?
