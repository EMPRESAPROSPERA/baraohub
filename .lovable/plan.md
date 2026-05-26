## Schema confirmado e plano final

### Colunas confirmadas

**`mod_crm.mod_crm_orders`** — NOT NULL: `id` (default), `user_id` (uuid, sem default), `customer_name` (text), `total_amount` (numeric), `status` (text, default `'pending'`), `created_at`/`updated_at` (defaults).
Nullable: `customer_email`, `customer_phone`, `customer_address`, `delivery_date`, `notes`, `hub_company_id`, `hub_unit_id`.
**Não existe** coluna `customer_id` em `mod_crm.mod_crm_orders` → não passar.

**`mod_production.orders`** (OS alvo): existem `assigned_operator`, `customer_id`, `hub_company_id`, `hub_unit_id`, `crm_quote_id`, `order_id`, `status`. **Não existem** `total_amount`, `total_value`, `salesperson_end_user_id`, `created_by`. → não há valor monetário na OS para reaproveitar.

**Dados da OS `56a0e88f…`**:
- `assigned_operator = NULL`
- `customer_id = f80182c3-1e67-4f0e-b7fb-ea1be101e8db`
- `hub_company_id = f7e8d9c0-1234-5678-9abc-def012345678`
- `crm_quote_id = 521ab92b-c53c-4f93-84be-bd267142e6e3` (órfão)
- `order_id = NULL`, `status = quality_check`

**Usuário disponível no hub** (para satisfazer `user_id NOT NULL`): `9b805071-1a73-4f3e-82de-4cd1f2537e3f` (primeiro usuário vinculado em `core.core_user_companies` para o hub Móveis).

### Frente A — `WoodItemSelectionStep.tsx`

Edição cirúrgica única no arquivo, conforme já aprovado:
1. Callback do `CustomProductDialog` → trocar `onItemsChange([...currentItems, item])` por `setCurrentItem({ ...item })`.
2. `addItemManual`: guarda `!productName.trim() || Number(price) <= 0 || Number(quantity) <= 0` → return; preservar `is_custom_manual`; total = `quantity * price`.
3. Nada mais alterado. Madeiras (verde) continua usando o mesmo `setCurrentItem`.

### Frente B — SQL final (apenas colunas confirmadas)

Executado via `supabase--insert` (DML), em duas etapas:

```sql
-- 1) Criar pedido comercial mínimo
INSERT INTO mod_crm.mod_crm_orders (
  user_id,
  customer_name,
  total_amount,
  status,
  hub_company_id,
  notes
) VALUES (
  '9b805071-1a73-4f3e-82de-4cd1f2537e3f',
  '200',
  0,
  'pending',
  'f7e8d9c0-1234-5678-9abc-def012345678',
  'PEDIDO CRIADO POR CORREÇÃO OPERACIONAL. OS: 56a0e88f-1fb8-48d0-92c6-b13d61511ab9. CRM_QUOTE_ORFAO: 521ab92b-c53c-4f93-84be-bd267142e6e3. total_amount=0 pois OS não possui coluna de valor. Criado para desbloquear fluxo Qualidade → Logística.'
)
RETURNING id;
```

```sql
-- 2) Vincular order_id na OS (somente esta coluna)
UPDATE mod_production.orders
   SET order_id = '<id retornado acima>'
 WHERE id = '56a0e88f-1fb8-48d0-92c6-b13d61511ab9'
   AND order_id IS NULL;
```

Restrições mantidas: sem alterar status/itens/etapas/quality_control da OS; sem criar entrega; sem chamar `approve_moveis_quality`/`complete_moveis_order_step`/`generate_production_order_v2_from_quote`; sem tocar views/triggers/funções/logística/financeiro/Barão das Madeiras.

### Relatório de saída

**A. Produto Personalizado**: arquivo, staging sim/não, edição preço sim/não, + adiciona sim/não, total recalcula sim/não, Madeiras sem quebra sim/não.

**B. OS Qualidade**: OS encontrada, `order_id` antes/depois, novo `commercial_order_id`, linhas afetadas, entrega/approve/Madeiras intocados, erro sim/não.
