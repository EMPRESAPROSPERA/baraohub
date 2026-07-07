
## Problema

Ao tentar aprovar/converter em pedido o orçamento **ORC-2026-MR9NSFDW** (Barão dos Móveis), aparece o toast vermelho:

> "Erro ao atualizar status — Não foi possível aprovar o orçamento. Falha ao gerar Ordem de Serviço: Erro: Orçamento 004180ad-… sem itens. Adicione itens antes de aprovar."

### Causa raiz (confirmada no banco)

Consultei `vw_mod_crm_proposals` + `vw_mod_crm_quote_items`: o orçamento em questão realmente tem **0 itens** e total R$ 0,00 (a coluna "ITENS" da lista também mostra 0). A mensagem vem da RPC `generate_production_order_v2_from_quote`, que valida — corretamente — que não faz sentido gerar Pedido/OS de produção sem nenhum item.

Hoje o frontend deixa o usuário clicar em **Aprovar** e **Converter em Pedido** mesmo para orçamentos sem itens, e só descobre o problema depois de a RPC estourar erro — resultando na tela ruim de "Falha ao gerar Ordem de Serviço" que confunde o cliente.

## Solução (escopo escolhido: bloquear no frontend com aviso claro)

Apenas Barão dos Móveis (`isMoveis === true`). Madeiras permanece intocada. Nada de banco, nada de RPC, nada de refactor.

### Arquivo único afetado

`src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx`

### Mudanças pontuais

1. **Helper local** `hasItems(quotation)` — retorna `true` se `quotation.quote_items?.length > 0` OU `quotation.total > 0` (fallback para linhas da lista onde os itens não foram hidratados). Sem alterar tipos/interfaces.

2. **Ação "Aprovar" (id: `approve`, linhas 1071-1077)** — quando `isMoveis && !hasItems(quotation)`:
   - `disabled: true`
   - `tooltip: "Adicione itens ao orçamento antes de aprovar"`
   - `onClick` guardado: se disparado mesmo assim, dispara toast informativo (mesma mensagem) e retorna — não chama `handleApproveWithStockDeduction`.

3. **Ação "Converter em Pedido" (id: `convert-order`, linhas 1093-1105)** — mesma tratativa (`disabled` + tooltip + guard no `onClick`).

4. **Guards defensivos em `handleApproveWithStockDeduction` e `convertToOrderMutation.mutationFn`** — se o orçamento chegar sem itens (bulk action, atalho de teclado, etc.), abortar com toast claro antes de qualquer chamada Supabase/RPC. Mantém a RPC como última salvaguarda no banco.

5. **Mensagem do toast padrão** (usada tanto no guard como no fallback):
   - `title: "Orçamento sem itens"`
   - `description: "Adicione ao menos um item ao orçamento antes de aprovar ou converter em pedido."`
   - `variant: "default"` (não é erro do sistema, é validação de negócio)

### Escopo — o que NÃO muda

- Madeiras (`!isMoveis`): comportamento atual preservado 100%.
- Nenhuma alteração em SalesRepository, RPCs, edge functions, migrations ou tipos Supabase.
- Nenhuma mudança em layout, cores, ordem dos botões ou outras ações da linha.
- Botões continuam visíveis (apenas `disabled` com tooltip) — assim o usuário entende *por que* não pode clicar, em vez de o botão sumir.

## Detalhes técnicos

```ts
const hasItems = (q: Quotation): boolean =>
  (Array.isArray(q.quote_items) && q.quote_items.length > 0) ||
  Number(q.total ?? 0) > 0;

const blockedByNoItems = (q: Quotation) => isMoveis && !hasItems(q);

const warnNoItems = () => toast({
  title: "Orçamento sem itens",
  description: "Adicione ao menos um item ao orçamento antes de aprovar ou converter em pedido.",
});
```

Aplicado nas duas ações e nos dois handlers como guard inicial.

## Verificação

1. Abrir `ORC-2026-MR9NSFDW` (0 itens): botões "Aprovar" e "Converter em Pedido" ficam desabilitados com tooltip. Se forçado (bulk), aparece toast informativo — nenhuma chamada Supabase é feita.
2. Abrir `ORC-2026-MR57FIDT` (2 itens): fluxo normal, aprova e converte sem regressão.
3. Madeiras: comportamento inalterado (validação continua sendo só a da RPC, como hoje).
