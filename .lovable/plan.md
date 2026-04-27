# Plano — Mapeamento robusto do payload no gerador local de PDF

## Objetivo

Tornar `generatePreviewQuotePDF` (em `WoodQuotationN8NService.ts`) tolerante a múltiplos formatos de entrada vindos do `GenericReviewStep` e de futuros chamadores, garantindo que o PDF saia consistente independentemente de o payload usar `items` ou `quote_items`, valores numéricos ou strings formatadas pt-BR, e nomes de campo em inglês ou português.

## Problemas identificados no payload real

Inspecionei `GenericReviewStep.tsx` (linhas 30-54) e o normalizador `quoteItemNormalizer.ts`. O payload chega com:

1. **`total_amount`, `total`, `discount_amount`** como **strings pt-BR** (`"1.234,56"`) — `Number()` puro retorna `NaN` ⇒ totais zerados no PDF.
2. **`item.unit_price` e `item.total_price`** também como **strings pt-BR**.
3. **`item.volume_m3`** como string `.toFixed(3)`.
4. **`created_at`** já formatado como `dd/MM/yyyy` — `new Date("27/04/2026")` retorna *Invalid Date*.
5. Campos numéricos originais de medidas podem vir em **PT** (`largura`, `altura`, `comprimento`) vindos de produtos importados.
6. Código do produto pode vir como `product_sku`, `product_code`, `code` ou `sku` (vide normalizer).
7. Essência pode vir como `essence`, `wood_essence`, `material` ou `essencia`.
8. `payment.terms` / `payment.method` / `payment.notes` ficam aninhados em `data.payment`.

## Mudanças (somente em `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationN8NService.ts`)

Reescrever o corpo de `generatePreviewQuotePDF` (linhas 233-298) com:

### 1. Parser numérico resiliente

```ts
const toNum = (v) => {
  if (typeof v === 'number') return v;
  let s = String(v).trim().replace(/[R$\s]/g, '');
  if (s.includes(',') && s.includes('.')) s = s.replace(/\./g,'').replace(',','.'); // pt-BR
  else if (s.includes(',')) s = s.replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
};
```

### 2. Helper `pick(obj, [keys])`

Retorna o primeiro valor não-nulo/não-vazio entre múltiplos aliases.

### 3. Normalizador de data pt-BR → ISO

`"dd/MM/yyyy"` ⇒ `"yyyy-MM-dd"`.

### 4. Aliases cobertos

| Campo template | Aliases aceitos |
|---|---|
| quantity | quantity, qty, qtd, quantidade |
| unit_price | unit_price, price, preco_unitario, valor_unitario |
| total_price | total_price, total, valor_total, subtotal |
| length | length, comprimento, C |
| width | width, largura, L |
| height | height, altura, espessura, A |
| volume_m3 | volume_m3, volume, m3 |
| code | code, product_code, product_sku, sku, codigo |
| material | material, essence, wood_essence, essencia |
| dof_number | dof_number, dof, numero_dof |
| unit | unit, unidade, un |
| customer.* | name/nome, phone/telefone/celular/whatsapp, email, address/endereco, neighborhood/bairro, zip_code/cep, city/cidade, document/cpf_cnpj |
| total geral | total, total_amount, valor_total, grand_total |
| desconto | discount, discount_amount, desconto, payment.discount |
| payment_terms | payment_terms, payment_conditions, payment_method, payment.terms, payment.method |
| observations | observations, notes, observacoes, obs, payment.notes |
| number | quote_number, order_number, number, budget_number, numero |

### 5. Fallbacks de coerência

- `total` final = `pick(...)` ou soma de `total_price` dos itens.
- `seller_name` default `"Barão das Madeiras"` (alinha com payload do GenericReviewStep).
- Medidas `0` viram `undefined` para o template renderizar `"-"`.

## Restrições mantidas

- Não toca em `generateRemoteQuotePDF` (PDF final via N8N preservado).
- Sem alterações em RLS, RPC, edge functions, banco, Móveis, ou na assinatura pública da função.
- Sem mudanças no `GenericReviewStep.tsx` — toda a robustez fica do lado do serviço.

## Validação pós-mudança

1. Preview gera com itens pt-BR (strings formatadas) ⇒ totais corretos.
2. Preview gera com itens em formato cru (números) ⇒ idem.
3. Datas pt-BR exibidas corretamente no PDF.
4. Códigos `product_sku` aparecem na coluna CÓDIGO.
5. Itens sem medidas mostram `"-"` (sem `0`).
6. User comum, manager, admin e superadmin todos geram preview sem rede.

Aprove para sair do plan mode e aplicar a alteração no único arquivo `WoodQuotationN8NService.ts`.
