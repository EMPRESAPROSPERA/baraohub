## Correção cirúrgica — PDF do Orçamento (Madeiras)

Escopo limitado a **3 arquivos**, apenas camada de apresentação. Nenhuma mudança em totais, criação, aprovação, estoque, DOF, financeiro ou banco.

---

### Diagnóstico (revisado, com cadastro inocentado)

Após inspecionar `WoodQuotationCustomerStep.tsx` (linha 116) confirmei que o select do cliente já traz **todos** os campos: `street_type, street_name, number, complement, neighborhood, city, state, zip_code, block, lot, condominium, km, reference, phone_secondary, address, full_address`. O `WoodCustomerStepAdapter` repassa o objeto inteiro para `data.customer`. **Portanto o cadastro está OK e o endereço/CEP existem no payload** — o que falha é o consumo.

| Sintoma no PDF | Causa real | Onde corrigir |
|---|---|---|
| ENDEREÇO vazio | `pick(customer, ['address','endereco','logradouro'])` ignora `street_name + number + complement` e `full_address` | `WoodQuotationN8NService.generatePreviewQuotePDF` |
| CEP vazio | `zip_code` chega como `"18110-000"` ou `null`; `pick` cobre, mas `GenericReviewStep` não passa nada se `data.customer` cair no spread bruto sem objeto `customer` aninhado | idem + ler também `cep` |
| BAIRRO/CIDADE às vezes vazios | mesmo padrão acima | idem |
| CÓDIGO `TABUA--UN` / `VIGA--UN` | SKU auto-gerado `<categoria>--<unidade>`; o gerador imprime `it.code` cru | `WoodQuotationPDFGenerator` (sanitização de exibição) |
| C / L / A / M³ / DOF com `-` | item de estoque sem dimensões/lote vinculados — fallback `-` está correto, **manter** | nenhum |
| QUANT. = 1 | valor real digitado (1 m³) — **manter** | nenhum |
| TOTAL R$ 262,57 | correto, recalculado pelo serviço | **NÃO TOCAR** |

---

### Mudanças propostas (3 arquivos)

#### 1. `src/modules/comercial/vendas/_base/components/steps/GenericReviewStep.tsx`

Garantir que o objeto `customer` seja **sempre repassado como objeto aninhado** com todos os aliases, em vez de espalhar o data e perder estrutura.

Trocar a montagem do `payload` (linhas 32–54) para:

- Construir `customer` explicitamente a partir de `data.customer`, montando `address` por fallback em cascata:
  `data.customer.full_address` → composição `street_type + street_name, number - complement` → `data.customer.address` → `''`.
- Repassar `zip_code`, `cep`, `neighborhood`, `bairro`, `city`, `cidade`, `state`, `reference`, `referencia`, `document`, `phone`, `email` como estão (sem reformatar).
- Manter o restante da função idêntico (totais, items, datas).

**Não alterar** o cálculo de `total_amount` / `total` (somatório `item.total`).

#### 2. `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationN8NService.ts`

Função `generatePreviewQuotePDF` (linhas 233–350):

- **Endereço**: ampliar o `pick` do `customer_address` para tentar, em ordem:
  `full_address` → `address` → `endereco` → `logradouro` → composição `street_name + number + complement`.
- **CEP**: incluir aliases `cep_postal` e normalizar removendo apenas espaços extras (manter o hífen).
- **Bairro**: já cobre `neighborhood`/`bairro` — manter.
- **Cidade**: incluir aliases `municipio_nome`.
- Não tocar em `quote_items`, `total`, `discount`, datas — já estão corretos.

#### 3. `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationPDFGenerator.tsx`

Apenas a função `getColumns()` (linha 133–147), coluna **CÓDIGO** (linha 135):

- Criar helper local `cleanProductCode(code)` que:
  - Remove sufixos `--UN`, `--KG`, `--PC`, `--M`, `--M2`, `--M3`, `--CX`, `--PCT`, `--BAR` (case-insensitive) e qualquer `--<sufixo curto>` no fim.
  - Remove duplos hífens órfãos no fim (`PONTALETE-` → `PONTALETE`).
  - Se o resultado ficar vazio, retorna `'-'`.
- Trocar `getValue: (it) => it.code || '-'` por `getValue: (it) => cleanProductCode(it.code)`.

**Não alterar nenhuma outra coluna** — `MATERIAL`, `C/L/A`, `M³`, `DOF`, `QUANT.`, `TOTAL`, `UNID.` permanecem com a lógica atual (o fallback `-` está correto quando o produto realmente não tem o dado).

---

### Pseudocódigo das mudanças

```ts
// 1) GenericReviewStep — montagem explícita do customer
const c = data.customer || {};
const composedAddress =
  c.full_address ||
  [c.street_type, c.street_name].filter(Boolean).join(' ') +
    (c.number ? `, ${c.number}` : '') +
    (c.complement ? ` - ${c.complement}` : '') ||
  c.address || '';

const payload = {
  ...data,
  customer: {
    ...c,
    address: composedAddress,
    zip_code: c.zip_code || c.cep || '',
    neighborhood: c.neighborhood || c.bairro || '',
    city: c.city || c.cidade || '',
    reference: c.reference || c.referencia || '',
  },
  // ...resto inalterado (totais, items, datas)
};

// 2) WoodQuotationN8NService — só ampliar aliases
customer_address: pick(customer, [
  'full_address','address','endereco','logradouro'
]) as string | undefined,
customer_cep: pick(customer, [
  'zip_code','cep','postal_code','cep_postal'
]) as string | undefined,

// 3) WoodQuotationPDFGenerator — sanitização do código
const cleanProductCode = (code?: string): string => {
  if (!code) return '-';
  const cleaned = code
    .replace(/--(UN|KG|PC|M|M2|M3|CX|PCT|BAR)\s*$/i, '')
    .replace(/-+\s*$/,'')
    .trim();
  return cleaned || '-';
};
// ...
{ header: 'CÓDIGO', width: 55, align: 'center',
  getValue: (it) => cleanProductCode(it.code) },
```

---

### Validações pós-correção

1. **Build**: `npm run lint && npm run typecheck` passam.
2. **Preview com cliente que tem CEP/endereço completos**: PDF mostra `Av. ..., 2240` e `CEP 18000-000`.
3. **Preview com cliente legado** (só `address` cru preenchido): continua mostrando o que existe, sem regressão.
4. **CÓDIGO**: `TABUA--UN` → `TABUA`, `VIGA--UN` → `VIGA`, `PONTALETE--UN` → `PONTALETE`.
5. **Total**: o R$ 262,57 do PDF anexo continua idêntico (soma 32,48 + 76,56 + 153,53).
6. **Campos sem dado** (C/L/A/M³/DOF de produto sem dimensões cadastradas): continuam com `-`. Para preencher é necessário cadastrar dimensões e lote DOF no estoque — fora do escopo desta correção.
7. **Roles**: testes existentes em `__tests__/WoodQuotationPreview.test.ts` continuam verdes (sem chamadas externas para `user`, `manager`, `admin`, `superadmin`).

### O que NÃO será tocado

- `WoodQuotationN8NService.generateRemoteQuotePDF` (webhook N8N).
- Cálculo de totais / desconto.
- Persistência, aprovação, estoque, DOF, financeiro.
- Banco / RLS / RPC.
- `ApprovedQuotationPDF.tsx` (PDF pós-aprovação).
- `useQuotationPDF.ts` (hook de outro fluxo).
- Qualquer arquivo de Móveis (módulo congelado).

Aguardando aprovação para sair do plan mode e aplicar as 3 edições.