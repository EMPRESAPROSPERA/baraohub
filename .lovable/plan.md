
# Plano de Correção - Ordens de Servico (Barao dos Moveis)

## Diagnostico

Foram identificados **dois problemas distintos**:

### Problema 1: Erro ao criar etapas de execucao
**Causa raiz:** As constantes `TABLES.PRODUCTION_STEP_TEMPLATES` e `TABLES.PRODUCTION_ORDER_STEPS` nao existem no arquivo `supabase-tables.ts`. Quando o codigo tenta usar `supabase.from(TABLES.PRODUCTION_STEP_TEMPLATES)`, o valor e `undefined`, resultando na query `"Could not find the table 'public.undefined'"`.

**Tabelas reais no banco:**
- `vw_mod_production_step_templates` (templates de etapas)
- `vw_mod_production_order_steps` (etapas das OS)

### Problema 2: OS nao recebe todos os produtos
**Causa raiz:** Quando a mutation `createProductionOrderMutation` e disparada apos mudar o status para "won", ela usa `quotations.find()` para buscar o orcamento no estado atual do React Query. Porem, os dados podem estar desatualizados ou os `quote_items` podem nao estar populados corretamente nesse momento.

---

## Correcoes Necessarias

### Correcao 1: Adicionar constantes faltantes no TABLES
**Arquivo:** `src/core/utils/supabase-tables.ts`

Adicionar as seguintes constantes na secao de Producao:

```text
PRODUCTION_STEP_TEMPLATES: 'vw_mod_production_step_templates',
PRODUCTION_ORDER_STEPS: 'vw_mod_production_order_steps',
```

### Correcao 2: Buscar itens diretamente na mutation (nao depender do cache)
**Arquivo:** `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx`

Alterar a mutation `createProductionOrderMutation` para:
1. Buscar os dados do orcamento diretamente do banco (nao do cache React Query)
2. Buscar os itens separadamente para garantir que todos sejam incluidos

```text
Antes:
  const quote = quotations.find(q => q.id === quoteId);
  ...
  const productionItems = quote.quote_items.map(...)

Depois:
  // Buscar orcamento diretamente do banco
  const { data: quote, error: quoteError } = await supabase
    .from(TABLES.PROPOSALS)
    .select('*')
    .eq('id', quoteId)
    .single();
  
  // Buscar itens diretamente do banco
  const { data: quoteItems, error: itemsError } = await supabase
    .from(TABLES.PROPOSAL_ITEMS)
    .select('*')
    .eq('quote_id', quoteId);
  
  // Criar ordens de producao com os itens reais
  const productionItems = quoteItems.map(...)
```

---

## Arquivos a Modificar

| Arquivo | Alteracao |
|---------|-----------|
| `src/core/utils/supabase-tables.ts` | Adicionar `PRODUCTION_STEP_TEMPLATES` e `PRODUCTION_ORDER_STEPS` |
| `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx` | Buscar orcamento e itens diretamente do banco na mutation |

---

## Beneficios

1. **Etapas de execucao funcionais:** O WorkOrderDialog conseguira carregar e salvar templates/etapas corretamente
2. **Todos os produtos na OS:** A mutation buscara os itens diretamente do banco, garantindo que nenhum produto seja perdido
3. **Robustez:** Nao depender de cache React Query para operacoes criticas

---

## Observacoes Tecnicas

- Nenhuma alteracao de estrutura de banco de dados necessaria
- Nenhuma alteracao em outros modulos
- Alteracoes cirurgicas e pontuais conforme solicitado
