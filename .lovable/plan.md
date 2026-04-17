

## Auditoria — Orçamento Móveis (Template + Coluna MEDIDA)

### O que está certo
- `QuotationPDFGenerator.tsx` JÁ desenha a coluna `MEDIDA` no header (linha 305) e JÁ tenta ler `item.measurement` no `extractMeasurement` (linha 114-127).
- `SalesRepository.buildItemInsertPayload` JÁ persiste `measurement`, `width`, `height`, `length` dentro do JSON `description`.
- `SalesQuotationDialog` (linha 245-275) JÁ reidrata `measurement`, `width`, `height`, `length` ao reabrir.
- `QuotationModule.handleGeneratePDF` (linha 818) JÁ envia `measurement: it.measurement` para o gerador.
- `normalizeQuoteItem` (linha 229) JÁ chama `composeMeasurement` que tenta ler do JSON salvo.

### O que está QUEBRANDO a coluna MEDIDA (causas reais)

**Causa 1 — `SalesQuotationDialog.updateQuoteMutation` NÃO usa o `buildItemInsertPayload` do repositório.**
Linhas 112-133 do `SalesQuotationDialog.tsx` montam `mappedItems` por conta própria e enviam `description: JSON.stringify({ essence, category, description_manual })` SEM `measurement`, sem `width`, sem `height`, sem `length`, sem `furniture_dimensions`. Ou seja: na hora de SALVAR pelo dialog, todo o trabalho do repositório é ignorado porque o dialog já entrega o `description` pré-serializado e mutilado. O repositório recebe esse JSON e segue em frente — então o banco fica sem `measurement`.

**Causa 2 — Composição da medida no dialog perde os campos físicos.**
Mesmo que `width/height/length` venham preenchidos no item, o dialog os manda como colunas top-level (`width: item.width`) que o `mod_crm_quote_items` NÃO possui. Esses campos são silenciosamente descartados no insert. Como `measurement` também não foi colocado dentro do `description`, nada chega ao banco.

**Causa 3 — Reidratação parcial em edição.**
No `initialData` (linha 266-273), o dialog tenta ler `it.width ?? parsed.width ?? dim.width`. Funciona PARA orçamentos novos salvos via repositório, mas NÃO funciona para os atuais, pois o dialog estava salvando sem nenhum desses campos. Ou seja: orçamentos antigos vão continuar sem MEDIDA mesmo após o fix — só os novos terão.

**Causa 4 (cosmética) — `normalizeQuoteItem` calcula `measurement` apenas se houver `width/height/length` ou um JSON `furniture_dimensions`.** Se o usuário digitou "1,80 x 0,90 x 0,75" como texto livre, é preciso garantir que esse texto também seja persistido como `measurement`.

### O que NÃO precisa mudar
- O template `QuotationPDFGenerator.tsx` permanece intacto (header bordô arredondado + coluna MEDIDA + zebra creme). É o correto e bate com a imagem de referência.
- O design dos cantos arredondados e a estrutura visual já estão aprovados.

---

## Plano de Correção (Cirúrgico)

### 1. `SalesQuotationDialog.tsx` — usar a mesma lógica do repositório
- Remover a serialização manual de `description` no `updateQuoteMutation` (linhas 121-133).
- Em vez disso, repassar os campos crus (`width`, `height`, `length`, `essence`, `caliber`, `categoryName`, `description_manual`, `measurement`, `dof_lote_id`, `unit`, `product_code`) diretamente ao `SalesRepository.update`. O repositório já tem `buildItemInsertPayload` que serializa tudo dentro de `description` corretamente.
- Garantir que `measurement` (texto livre digitado pelo usuário no wizard) seja propagado.

### 2. `SalesRepository.buildItemInsertPayload` — pequeno reforço
- Garantir que `measurement` digitado direto (texto livre) seja preservado mesmo sem `width/height/length`.
- Já está quase pronto (linha 53-63). Apenas confirmar fallback final: `measurement = explicitMeasure || composedMeasure || baseDescription.measurement`.

### 3. `QuotationModule.normalizeQuoteItem` — fallback final para o PDF
- No `composeMeasurement`, adicionar leitura direta de `parsed.measurement` (o JSON salvo agora conterá a chave `measurement`). Hoje só busca em `furniture_dimensions` ou `width/height/length`.
- Sem isso, mesmo com o banco salvando certo, o normalizador pode devolver `undefined` ao gerador.

### 4. `QuotationModule.handleGeneratePDF` — sem mudança estrutural
- Já envia `measurement` corretamente. Apenas validar que após o fix #3 ele não chega `undefined`.

### Arquivos afetados (apenas 3, todos do nicho Móveis)
- `src/modules/comercial/vendas/nicho/madereira/components/SalesQuotationDialog.tsx`
- `src/modules/comercial/vendas/shared/repositories/SalesRepository.ts`
- `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx`

### Escopo preservado
- Template PDF NÃO é alterado.
- Madeiras (verde) NÃO é tocado.
- Nenhuma mudança de schema no banco.
- Nenhuma refatoração global.

### Aviso sobre orçamentos antigos
Os 4 itens do orçamento que você mostrou foram salvos pelo fluxo defeituoso, então o banco realmente NÃO tem `measurement` deles. Após o fix:
- Orçamentos novos: MEDIDA aparece automática.
- Orçamentos antigos: só aparecem se você reabrir, reeditar e salvar de novo (o que vai forçar re-persistência via novo caminho).

### Validação após implementação
1. Criar novo orçamento com 2 itens contendo medida (texto e dimensões).
2. Salvar e reabrir → confirmar itens + medida no formulário.
3. Gerar PDF → conferir coluna MEDIDA preenchida.
4. Reeditar um orçamento antigo, salvar, regerar PDF → MEDIDA preenchida.
5. Confirmar que Madeiras continua intacto.

