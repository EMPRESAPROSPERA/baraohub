## Auditoria do fluxo de Orçamento (Madeiras)

Fiz uma varredura no que mudou nas últimas alterações pontuais (Item Personalizado / Sob Encomenda) e cruzei com os erros do banco. Achei **um bug real introduzido por mim** e validei que o restante do fluxo de orçamento continua intacto. Nada precisa ser revertido — só corrigir 1 ponto.

### Diagnóstico

**1. Bug introduzido — `CustomProductDialog` quebra ao abrir**
- O dialog faz `select("id,name")` em `vw_mod_production_step_templates`.
- Erro real no Postgres logs (timestamp de hoje):
  `column vw_mod_production_step_templates.name does not exist`
- A view tem na verdade `step_name` / `step_description` (confirmado no schema).
- Resultado: ao clicar em "Item Personalizado" o cadastro falha (toast de erro), exatamente o sintoma relatado.

**2. Catálogo continua OK**
- Os logs do console mostram `getCatalogItems` retornando produtos normalmente.
- O insert em `mod_stock.catalog_items` via `supabase.schema('mod_stock')` é o mesmo padrão usado no hook de catálogo que já funciona — quando o passo 1 for corrigido, o produto aparece no estoque normalmente.

**3. Lista de orçamentos `/comercial/orcamentos/lista` — sem regressão**
- `WoodQuotationModule` / `useQuotationQueries` lê de `vw_mod_crm_proposals` e `vw_mod_crm_quote_items`. Não foi tocado.
- Migrations 162931 / 163302 só adicionaram `default_step_template_ids` em `mod_stock.catalog_items` e `pending_purchase` em `mod_production.order_items`, mais a recriação da view `vw_mod_production_order_items` (não usada pela lista de orçamentos).
- O erro `vw_mod_crm_proposals.sale_date does not exist` que aparece nos logs é **pré-existente** (vem de `useEnhancedDashboardMetrics` / Relatórios) e não tem relação com as mudanças desta sessão.

**4. RPC `generate_production_order_v2_from_quote`**
- Lógica de baixa de estoque / `pending_purchase` aplicada está correta e idempotente.
- Não interfere na lista nem na criação de orçamento — só roda na aprovação.

### Correção (mínima, cirúrgica)

**Arquivo:** `src/modules/comercial/vendas/nicho/madereira/components/steps/CustomProductDialog.tsx`

1. Trocar a query de `step_templates`:
   - `.select("id,name")` → `.select("id, step_name")`
   - Atualizar a interface `StepTemplate` para `{ id: string; step_name: string }`
   - Renderizar `s.step_name` no checkbox.

2. Garantir que falha no carregamento das etapas **não bloqueia o cadastro** (já está com `useQuery` retornando array vazio em erro, mas vou logar erro silencioso para diagnosticar).

### O que NÃO vou tocar

- `WoodQuotationModule`, `useQuotationQueries`, `useQuotationMutations` — intactos.
- `WoodItemSelectionStep` (exceto o que já está) — botão e wiring continuam.
- Migrations já aplicadas — mantidas.
- `WorkOrderDialog` — badge `pending_purchase` mantida.
- Erro `sale_date` em relatórios/dashboard — fora de escopo (não foi causado por mim).

Após o fix, peço para você testar:
1. Abrir um orçamento → clicar **Item Personalizado** → preencher → cadastrar.
2. Verificar que aparece em **Estoque › Catálogo** com SKU `SOB-XXXXXX`.
3. Aprovar o orçamento e confirmar OS gerada com badge "Aguardando Compra" (já que sob encomenda não tem estoque).