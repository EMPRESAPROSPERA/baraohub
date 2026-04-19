

## Escopo aprovado com ajustes

### 1. Banco — Remover trigger duplicado/legado
- DROP TRIGGER `tr_vw_mod_crm_quote_items_insert` ON `mod_crm.vw_mod_crm_quote_items`
- DROP FUNCTION `fn_tr_vw_mod_crm_quote_items_insert`
- Mantém apenas `vw_mod_crm_quote_items_insert_trg` (lógica nova com roteamento correto)

### 2. Frontend — Propagar erro de itens
**Arquivo:** `SalesRepository.ts` (linhas 287 e 342)
- Trocar `console.error('...', itemsError)` por `throw itemsError`
- Resultado: orçamento sem itens não é mais "criado com sucesso" silenciosamente; UI mostra toast de erro real

### 3. Frontend — Botão "Converter em Pedido" (regra ajustada)
**Arquivo:** `QuotationModule.tsx` linha ~989

Regra anterior (rejeitada): `status === 'approved'`  
Nova regra aprovada:
```ts
showInBar:
  quotation.status === 'approved'
  || (quotation.status === 'won' && !hasLinkedProductionOrder(quotation.id))
```

Implementação de `hasLinkedProductionOrder`:
- Query leve em `mod_production.orders` filtrando `quote_id = quotation.id`
- Resultado booleano cacheado por React Query (`['has-os', quoteId]`)
- Critério de verdade: existência real de OS, não `order_number`

### 4. Recuperação do `ORC-2026-MO62ZNMV` — reverter para `draft` com limpeza completa

Operação atômica:
```sql
UPDATE mod_crm.mod_crm_quotes
   SET status = 'draft',
       order_number = NULL,
       converted_at = NULL,         -- se a coluna existir
       approved_at = NULL,           -- se a coluna existir
       approved_by = NULL            -- se a coluna existir
 WHERE id = '12203393-...';
```

**Pré-checagem segura:** antes de aplicar, verifico via `information_schema.columns` quais dessas colunas opcionais existem em `mod_crm_quotes`. Só limpo as que existem. Se alguma limpeza não puder ser feita com segurança (ex.: trigger que reaprovaria automaticamente), aviso e partimos para "criar novo + manter atual como histórico".

Também removo qualquer linha órfã em:
- `mod_production.orders WHERE quote_id = '12203393-...'` (se houver tentativa parcial)
- `mod_logistics.deliveries WHERE quote_id = '12203393-...'` (se houver)

### 5. Validação E2E após correção

Sequência que executo via SQL/RPC reproduzindo o caminho real da UI:

| Passo | Verificação |
|---|---|
| Criar orçamento via SalesRepository (simulado) | Linha em `mod_crm_quotes` |
| Inserir item | Linha em `mod_crm_quote_items` (sem erro de FK) |
| Tentar criar orçamento SEM item + aprovar | Erro propagado, status não avança |
| Aprovar orçamento COM item | RPC `generate_production_orders_from_quote` cria OS |
| Conferir botão | Some apenas quando `mod_production.orders` tem linha vinculada |

Devolvo IDs reais (orçamento, item, OS) para você fazer o smoke test final na UI clicando "Converter em Pedido" no `ORC-2026-MO62ZNMV` recuperado.

## Restrições respeitadas

- Sem refactor amplo
- Sem mexer em dashboard
- Sem mexer em logística além de limpar órfãos do quote alvo
- `WoodQuotationModule` intocado (caminho novo MOVEIS já OK)
- Apenas 2 arquivos frontend tocados: `SalesRepository.ts` e `QuotationModule.tsx`
- 1 migração SQL (drop trigger legado) + 1 operação de dados (recovery do quote)

## Entrega após validação

Fechamento separado em **Bloqueante real / Importante 1ª semana / Pós go-live**, sem novas frentes.

