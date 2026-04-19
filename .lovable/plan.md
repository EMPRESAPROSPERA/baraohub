

## Plano aprovado — execução

### Frente 1 — Banco (investigar antes de criar)

**Passo 1.1 — Listar triggers atuais em `vw_mod_crm_quote_items`**
```sql
SELECT trigger_name, event_manipulation, action_timing
  FROM information_schema.triggers
 WHERE event_object_schema = 'public'
   AND event_object_table = 'vw_mod_crm_quote_items';
```

**Passo 1.2 — Confirmar tabela base e colunas reais**
- Confirmar definição da view (`pg_views`) para mapear colunas → tabela base `mod_crm.mod_crm_quote_items`
- Confirmar coluna física `product_sku` vs alias `product_code` da view (memória já aponta isso)

**Passo 1.3 — Criar apenas o que faltar**
- Se `INSTEAD OF UPDATE` ausente → criar função + trigger roteando para `mod_crm.mod_crm_quote_items`
- Se `INSTEAD OF DELETE` ausente → criar função + trigger roteando para `mod_crm.mod_crm_quote_items`
- Se já existirem → não tocar
- INSERT já tem `vw_mod_crm_quote_items_insert_trg` confirmado em sessão anterior

### Frente 2 — Frontend `SalesRepository.ts`

Trocar 4 chamadas de `.schema('mod_crm').from('mod_crm_quote_items')` para `.from('vw_mod_crm_quote_items')`:
- L283-286: INSERT no `create`
- L337: DELETE no `update`
- L341-344: INSERT no `update`
- L366: DELETE no `delete`

Manter payload já gerado por `buildItemInsertPayload` (campos batem com a view).

### Frente 3 — Frontend `useQuotationMutations.ts`

Validar antes do INSERT do quote:
```ts
if (!input.customer_id) {
  throw new Error('Selecione um cliente cadastrado antes de salvar o orçamento.');
}
```
Sem mudança em outros nichos.

### Frente 4 — Recovery do quote `ORC-2026-MO62ZNMV`

Quote já está em `draft` (reset anterior funcionou). `customer_id` continua NULL e `item_count = 0`. Como não temos como adivinhar o cliente original, vou:
- Manter o reset atual
- Usuário reabre na UI, seleciona cliente, adiciona itens, salva → agora persiste corretamente

Se o usuário preferir deletar e criar do zero, faço sob demanda.

### Validação final

1. SQL em `mod_crm.mod_crm_quote_items WHERE quote_id = '12203393-...'` retornando linhas após o usuário salvar via UI (confirma roteamento da view → tabela base)
2. UI mostra Cliente, Documento, Telefone, E-mail preenchidos
3. PDF preview com CÓDIGO, DESCRIÇÃO, MEDIDA preenchidos
4. Aprovar → OS gerada via trigger existente

### Arquivos tocados

- `src/modules/comercial/vendas/shared/repositories/SalesRepository.ts` (4 trechos)
- `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationModule/hooks/useQuotationMutations.ts` (validação `customer_id`)
- 1 migração SQL (apenas se faltarem triggers `INSTEAD OF UPDATE/DELETE`)

### Não tocado

- `QuotationPDFGenerator` (layout)
- `WoodQuotationModule` (form de outros nichos)
- Logística, Dashboard, outros quotes
- Trigger INSERT da view (já existe)

