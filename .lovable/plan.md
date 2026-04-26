
# Auditoria Cirúrgica P0 — "Converter em Pedido" (Barão dos Móveis)

> Sem alterações no código, banco, FKs ou tabelas. Apenas diagnóstico.

## 1. Cadeia de execução do botão

| # | Camada | Arquivo / Função | O que faz |
|---|--------|------------------|-----------|
| 1 | UI | `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx:1020` (botão "Converter em Pedido", `convertToOrderMutation.mutate(quotation.id)`) | Dispara a mutation com o `id` do orçamento |
| 2 | Hook | Mesmo arquivo, linhas 558–603, `convertToOrderMutation` | (a) `SalesRepository.update(...)` muda status p/ `won`; (b) chama RPC |
| 3 | RPC | `public.generate_production_orders_from_quote(p_quote_id uuid)` | INSERT em `mod_production.orders` |
| 4 | DB | `mod_production.orders` | Sofre o INSERT, validado pela FK |

Observação: o módulo é compartilhado (`nicho/madereira/.../QuotationModule.tsx`) e está sendo reaproveitado pelo Móveis — não existe variante separada em `nicho/moveis/`.

## 2. O que a RPC faz (corpo real no banco)

```text
search_path = public, mod_production, mod_comercial, mod_crm
1) Tenta achar o orçamento em mod_comercial.orcamentos_propostas
2) Se não achar, tenta em mod_crm.mod_crm_quotes  ← caminho do MÓVEIS
3) Itera itens (UNION) de mod_comercial.orcamentos_itens + mod_crm.mod_crm_quote_items
4) INSERT INTO mod_production.orders (quote_id, ...)  ← usa SEMPRE o p_quote_id original
```

A RPC foi escrita para aceitar as duas origens de orçamento, **mas o INSERT sempre grava o `p_quote_id` puro na coluna `quote_id`** — sem traduzir conforme a origem.

## 3. As Foreign Keys reais de `mod_production.orders`

| Constraint | Coluna | Aponta para |
|---|---|---|
| `production_orders_quote_id_fkey` | `quote_id` | **`mod_comercial.orcamentos_propostas(id)`** |
| `production_orders_mod_quote_id_fkey` | `mod_quote_id` | `mod_crm.orcamentos(id)` (legado, nem é a tabela atual do Móveis) |

Não existe FK que aponte para `mod_crm.mod_crm_quotes` (a fonte oficial do Móveis).

## 4. Matriz de causa raiz

| Etapa | Arquivo/Função | Tabela usada | quote_id enviado | Onde quote_id existe | FK aponta para | Causa raiz | Correção mínima |
|---|---|---|---|---|---|---|---|
| Click | `QuotationModule.tsx:1020` | — | `quotation.id` (UUID do `mod_crm.mod_crm_quotes`) | `mod_crm.mod_crm_quotes` ✅ | — | OK | — |
| Update status | `SalesRepository.update` | `mod_crm.mod_crm_quotes` (Móveis) | mesmo UUID | mesma tabela ✅ | — | OK | — |
| RPC find | `generate_production_orders_from_quote` | tenta `mod_comercial.orcamentos_propostas` ❌, depois `mod_crm.mod_crm_quotes` ✅ | mesmo UUID | `mod_crm.mod_crm_quotes` | — | OK | — |
| **INSERT orders** | mesma RPC | `mod_production.orders` | UUID do **mod_crm.mod_crm_quotes** | **NÃO existe** em `mod_comercial.orcamentos_propostas` | `mod_comercial.orcamentos_propostas(id)` | **FK incompatível com a fonte oficial do Móveis** | Gravar o id no campo certo conforme origem (ver §6) |

## 5. Onde o `quote_id` de Móveis existe / não existe

- `mod_crm.mod_crm_quotes` → ✅ existe (origem)
- `vw_mod_crm_proposals` → ✅ (view sobre a anterior)
- `mod_comercial.orcamentos_propostas` → ❌ **não existe** → causa direta da violação de FK
- `mod_crm.orcamentos` (legado) → ❌ não existe (tabela com 5 linhas legadas)

## 6. Diagnóstico final

A tabela `mod_production.orders` foi modelada para o **mundo antigo** (orçamento em `mod_comercial.orcamentos_propostas`). Existe inclusive uma coluna paralela `mod_quote_id` com FK para `mod_crm.orcamentos` (legado), o que prova que houve uma tentativa anterior de suportar duas origens — mas a coluna nova para a fonte oficial atual do Móveis (`mod_crm.mod_crm_quotes`) **nunca foi adicionada**.

A RPC, por sua vez, joga o id sempre em `quote_id` — independente da origem detectada.

### Respostas diretas

1. **A FK `production_orders_quote_id_fkey` aponta para qual tabela?**
   `mod_comercial.orcamentos_propostas(id)`.

2. **O orçamento convertido está vindo de `mod_crm.mod_crm_quotes`?**
   Sim — é a fonte oficial do Móveis e o id que chega na RPC é dela.

3. **A tabela `orders` está compatível com `mod_crm.mod_crm_quotes`?**
   **Não.** Não há FK nem coluna apontando para `mod_crm.mod_crm_quotes`. As únicas FKs existentes (`quote_id`, `mod_quote_id`) apontam para tabelas legadas/comerciais.

4. **Qual é a menor correção segura?**
   Ajustar a RPC `generate_production_orders_from_quote` para, quando a origem for `mod_crm` (Móveis), **não preencher `quote_id`** (que tem FK para a tabela errada) e gravar o id em uma coluna sem FK conflitante (ex.: `mod_quote_id` permanece NULL pois também é legado, ou usar uma coluna nova/livre). Na prática, a opção mais segura e cirúrgica é:
   - **Opção A (mínima, sem DDL):** alterar somente a RPC para gravar `quote_id = NULL` quando a origem for `mod_crm`, mantendo rastreabilidade pelo `customer_id` + `product_name`. Não viola FK, não perde dados (id original já está no `mod_crm.mod_crm_quotes` via `won` + `order_number`).
   - **Opção B (recomendada, requer migration futura):** adicionar coluna `crm_quote_id uuid` (sem FK ou com FK para `mod_crm.mod_crm_quotes`) e a RPC grava no campo correto conforme a origem.

   Para o **go-live imediato** (sem DDL/migration, conforme regra), use **Opção A**.

5. **A correção deve ser no banco, na RPC ou no frontend?**
   **Na RPC** (`public.generate_production_orders_from_quote`). O frontend está correto e a FK no banco é a constraint legítima — o erro está na RPC, que escolhe a coluna errada para gravar o id de orçamentos vindos do CRM.

6. **Isso bloqueia produção ou só bloqueia conversão em pedido?**
   **Bloqueia apenas a conversão "Orçamento → Pedido" no Móveis.** Não bloqueia: cadastro de orçamento, aprovação (status `won`), baixa manual de estoque, financeiro, nem qualquer operação em `mod_crm.*`. A produção em si (kanban, OS já existentes) segue funcionando — só não consegue criar OS novas a partir desse caminho.

## 7. Fluxo correto para o go-live MOVEIS (recomendação de produto)

Pela memória do projeto (`mem://constraints/barao-moveis/manual-stock-week-one` + `mem://features/barao-moveis/production-order-automation`), o fluxo do Móveis no go-live é:

```text
Orçamento (mod_crm.mod_crm_quotes) → Aprovação (won) → Baixa MANUAL de estoque + Financeiro
                                                  └→ (opcional) OS de produção
```

A geração automática de OS é **desejada** (existe automação para isso), mas **não é P0 para o go-live** se a baixa de estoque é manual. Portanto:
- Se o cliente precisa converter em pedido **agora**: aplicar Opção A (RPC fix) — 1 linha de mudança, sem DDL.
- Se pode aguardar: aplicar Opção B em janela controlada.

## 8. Próximo passo (somente após sua aprovação)

Aplicar a correção mínima — **Opção A** — na RPC `public.generate_production_orders_from_quote`: quando a origem detectada for `crm`, gravar `quote_id = NULL` no INSERT. Sem mexer em FK, tabela, frontend ou na fonte oficial de orçamentos.
