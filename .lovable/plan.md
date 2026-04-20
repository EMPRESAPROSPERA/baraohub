

## Plano P0 — Visão Geral + Eliminar Race

Apenas 2 arquivos. Sem mexer em trigger, persistência, PDF generator ou logística.

### 1. `QuotationModule.tsx` — Eliminar race no `openQuotationDetails` e ampliar fontes de itens

**1a. `normalizeQuotation` (linhas 250-254)** — incluir mais fontes de itens, espelhando o que o `buildPDFPayload` faz:

```ts
const rawItems = Array.isArray(raw.quote_items)
  ? raw.quote_items
  : Array.isArray(raw.mod_crm_quote_items)
    ? raw.mod_crm_quote_items
    : Array.isArray(raw.mod_comercial_orcamentos_itens)
      ? raw.mod_comercial_orcamentos_itens
      : Array.isArray(raw.items)
        ? raw.items
        : [];
```

**1b. `openQuotationDetails` (linhas 437-467)** — não setar `selectedQuotation` antes do hydrate. Abrir o dialog em estado de loading; setar o quotation **somente** após `getById` resolver:

```ts
const openQuotationDetails = async (quotation: Quotation) => {
  setSelectedQuotation(null);          // limpa estado anterior
  setViewDialogOpen(true);
  setIsOpeningQuotation(true);

  const normalizedQuotation = normalizeQuotation(quotation);

  if (!shouldHydrateQuotation(normalizedQuotation)) {
    setSelectedQuotation(normalizedQuotation);
    setIsOpeningQuotation(false);
    return;
  }

  try {
    const fullQuotation = await SalesRepository.getById(quotation.id, userCompany || undefined);
    const hydrated = normalizeQuotation(fullQuotation);
    if ((!hydrated.quote_items || hydrated.quote_items.length === 0) && normalizedQuotation.quote_items?.length) {
      hydrated.quote_items = normalizedQuotation.quote_items;
    }
    setSelectedQuotation(hydrated);
  } catch (error) {
    console.error('[QuotationModule] Erro ao carregar detalhes:', error);
    setSelectedQuotation(normalizedQuotation); // fallback
    toast({ title: 'Aviso ao abrir orçamento', description: 'Alguns detalhes não puderam ser carregados.', variant: 'destructive' });
  } finally {
    setIsOpeningQuotation(false);
  }
};
```

E passar `isOpeningQuotation` ao dialog (prop nova `isLoading`) — linha 1129.

### 2. `QuotationViewDialog.tsx` — Normalizar itens da Visão Geral igual ao PDF

**2a.** Substituir `quoteItems` (linha 124) por uma normalização idêntica à do `buildPDFPayload`, lendo todas as origens e mapeando `product_code/product_sku/code`, `unit_price/price`, `unit/uom`, `total_price/total`:

```ts
const rawItems =
  (quotation as any).quote_items
  || (quotation as any).mod_crm_quote_items
  || (quotation as any).mod_comercial_orcamentos_itens
  || (quotation as any).items
  || [];

const quoteItems = (Array.isArray(rawItems) ? rawItems : []).map((it: any) => {
  const quantity = Number(it.quantity) || 0;
  const unit_price = Number(it.unit_price ?? it.price) || 0;
  const total_price = Number(it.total_price ?? it.total) || quantity * unit_price;
  return {
    id: it.id,
    product_code: it.product_code || it.code || it.product_sku || '',
    product_name: it.product_name || it.name || it.description || 'Item',
    description: it.description || '',
    measurement: it.measurement || it.dimensions || '',
    unit: it.unit || it.uom || 'un',
    quantity,
    unit_price,
    total_price,
    image_url: it.image_url,
  };
});
```

**2b.** Adicionar prop opcional `isLoading?: boolean` e exibir um skeleton/spinner na aba "Visão Geral" enquanto `isLoading && quoteItems.length === 0`, evitando o flash de "0 ITENS CADASTRADOS".

### Fora de escopo
- Trigger / banco / persistência
- `useQuotationPDF.ts` e edge function (P1, fica para depois)
- Refactor amplo / unificação de módulos
- Logística / dashboard

### Validação obrigatória
1. Reabrir `ea15d5fd-fbae-4adc-a67f-d9d0f3767c4b` → 2 itens visíveis na Visão Geral.
2. Trocar para aba "Visualização PDF" → mesmos 2 itens no template oficial (bordô + coluna MEDIDA).
3. Criar orçamento novo, salvar com 1 item, reabrir → item aparece imediatamente sem flash vazio.

