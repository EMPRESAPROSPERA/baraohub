

## Plano aprovado — execução em 2 frentes

### Frente 1 — Banco (investigação antes de força)

**Passo 1.1 — Listar triggers ativos**
```sql
SELECT trigger_name, event_manipulation, action_timing, action_statement
  FROM information_schema.triggers
 WHERE event_object_schema = 'mod_crm'
   AND event_object_table = 'mod_crm_quotes';
```

**Passo 1.2 — Reset normal (tentativa limpa)**
```sql
BEGIN;
UPDATE mod_crm.mod_crm_quotes
   SET status = 'draft',
       order_number = NULL,
       converted_at = NULL
 WHERE id = '12203393-4fff-4337-af73-c8aa631b12ea';

SELECT id, quote_number, status, order_number, converted_at
  FROM mod_crm.mod_crm_quotes
 WHERE id = '12203393-4fff-4337-af73-c8aa631b12ea';
COMMIT;
```

**Passo 1.3 — Se status voltou para `won`** (trigger reaplicou):
- Identifico o trigger culpado pela inspeção do passo 1.1
- Faço reset forçado **apenas neste registro**, em transação:
```sql
BEGIN;
ALTER TABLE mod_crm.mod_crm_quotes DISABLE TRIGGER <nome_trigger_culpado>;
UPDATE mod_crm.mod_crm_quotes SET ... WHERE id = '12203393-...';
ALTER TABLE mod_crm.mod_crm_quotes ENABLE TRIGGER <nome_trigger_culpado>;
COMMIT;
```
- Sem `DISABLE TRIGGER ALL`, sem afetar outros quotes.

**Critério de sucesso:** SELECT final mostra `status='draft'`, `order_number=NULL`, `converted_at=NULL`.

---

### Frente 2 — Frontend (`QuotationViewDialog.tsx`)

**Criar função local `buildPDFPayload(quotation)`** que normaliza:
```ts
const buildPDFPayload = (quotation: any) => ({
  ...quotation,
  quote_items: (quotation.quote_items || quotation.mod_crm_quote_items || []).map((it: any) => ({
    ...it,
    code: it.product_code || it.code || '',
    description: it.description || it.product_name || '',
    measurement: it.measurement || it.dimensions || '',
    unit: it.unit || 'un',
    quantity: Number(it.quantity) || 0,
    unit_price: Number(it.unit_price) || 0,
    total_price: Number(it.total_price) || (Number(it.quantity) * Number(it.unit_price)) || 0,
  })),
});
```

**Reutilizar em:**
- `handleGeneratePreview`
- `handleDownload`
- `handlePrint`

Substituir `quotation as unknown` cru por `buildPDFPayload(quotation)` nos 3 handlers.

---

### Validação final (entrego para você testar)

1. SQL confirmando `ORC-2026-MO62ZNMV` em `draft`
2. Você abre na UI → adiciona itens → gera PDF
3. Confere CÓDIGO, DESCRIÇÃO, MEDIDA preenchidos
4. Aprova → OS gerada → botão "Converter em Pedido" some

### Arquivos tocados

- 1 migração SQL (investigação + reset cirúrgico do quote alvo)
- 1 arquivo frontend: `QuotationViewDialog.tsx`

### Não tocado

- Layout `QuotationPDFGenerator`
- `WoodQuotationModule`
- Logística, dashboard, outros quotes

