

## Hotfix focado — Persistir measurements multi-papel + estabilidade do SAVE

### Escopo (confirmado pelo usuário)
✅ Persistir `measurements[]` (STOCK / PRICING / LOGISTICS) em `mod_stock.catalog_item_measurements`
✅ Estabilidade do save: garantir que campos sem coluna física (`furniture_type, finish, dimensions, doors, accessories`, etc.) não quebrem o insert/update mas também não vazem
❌ **NÃO** criar colunas para atributos MOVEIS — fica em rodada futura
❌ **NÃO** mexer em tags N:N agora
❌ **NÃO** mexer em materiais N:N por papel
❌ **NÃO** mexer em leitura/PDF/orçamento/logística

---

### Schema confirmado de `mod_stock.catalog_item_measurements`

| Coluna | Tipo | Constraint |
|---|---|---|
| `id` | uuid PK | default gen_random_uuid() |
| `hub_company_id` | uuid NOT NULL | — |
| `catalog_item_id` | uuid NOT NULL | FK → catalog_items(id) ON DELETE CASCADE |
| `role` | enum `MeasurementRole` NOT NULL | `STOCK`, `PRICING`, `LOGISTICS` |
| `metric` | enum `MeasurementMetric` NOT NULL | `DEFAULT`, `WEIGHT`, `VOLUME`, `OTHER` |
| `schema_id` | uuid NULL | FK → catalog_dimension_schemas(id) |
| `uom_code` | text NOT NULL | — |
| `dim_1`, `dim_2`, `dim_3` | numeric NULL | — |

Shape do front (`MeasurementItem` em `MeasurementManager`):
```ts
{ role: 'STOCK'|'PRICING'|'LOGISTICS', metric: 'DEFAULT'|'WEIGHT'|'VOLUME'|'OTHER', schemaId?: uuid|'general', uomCode: string, dim_1?, dim_2?, dim_3? }
```

---

### Mudanças (1 arquivo principal + 1 ajuste defensivo)

#### 1) `StockRepository.ts` — `upsertProduct` passa a sincronizar `catalog_item_measurements`

Após o sync de categorias (que já existe), adicionar bloco análogo:

```ts
// Sync N:N em mod_stock.catalog_item_measurements
const rawMeasurements = (payload as Record<string, unknown>).measurements;
const measurements = Array.isArray(rawMeasurements) ? rawMeasurements : [];

if (itemId) {
  // delete-then-insert (mesmo padrão das categorias) — atômico o suficiente para o caso de uso
  const { error: delMErr } = await supabase
    .schema('mod_stock')
    .from('catalog_item_measurements')
    .delete()
    .eq('catalog_item_id', itemId);
  if (delMErr) throw new Error(`[StockRepository:DELETE measurements] ${delMErr.message}`);

  const validRows = measurements
    .map((m: any) => {
      if (!m || !m.role || !m.uomCode || String(m.uomCode).trim() === '') return null;
      const role = String(m.role).toUpperCase();
      const metric = String(m.metric || 'DEFAULT').toUpperCase();
      if (!['STOCK','PRICING','LOGISTICS'].includes(role)) return null;
      if (!['DEFAULT','WEIGHT','VOLUME','OTHER'].includes(metric)) return null;

      const isUuid = (v: unknown) =>
        typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

      return {
        hub_company_id: companyId,
        catalog_item_id: itemId,
        role,
        metric,
        schema_id: isUuid(m.schemaId) ? m.schemaId : null,  // 'general' vira NULL
        uom_code: String(m.uomCode).trim(),
        dim_1: m.dim_1 != null ? Number(m.dim_1) : null,
        dim_2: m.dim_2 != null ? Number(m.dim_2) : null,
        dim_3: m.dim_3 != null ? Number(m.dim_3) : null,
      };
    })
    .filter(Boolean);

  if (validRows.length > 0) {
    const { error: insMErr } = await supabase
      .schema('mod_stock')
      .from('catalog_item_measurements')
      .insert(validRows as any);
    if (insMErr) throw new Error(`[StockRepository:INSERT measurements] ${insMErr.message}`);
  }
}
```

`measurements` **continua** em `CATALOG_VIRTUAL_FIELDS` → continua sendo removido do `catalogPayload` antes do insert em `catalog_items` (correto, sem regressão). O sync acima usa `payload.measurements` ANTES da remoção.

**Ajuste cirúrgico**: hoje `for (const field of CATALOG_VIRTUAL_FIELDS) delete catalogPayload[field]` roda DEPOIS de extrair `rawCategories`. Vou extrair `rawMeasurements` no mesmo ponto, ANTES da limpeza.

#### 2) `StockRepository.ts` — `getProductById` hidrata measurements de verdade

Trocar o `measurements: []` hardcoded por:
```ts
const { data: measRows } = await supabase
  .schema('mod_stock')
  .from('catalog_item_measurements')
  .select('role, metric, schema_id, uom_code, dim_1, dim_2, dim_3')
  .eq('catalog_item_id', productId);

const measurements = (measRows || []).map((r: any) => ({
  role: r.role,
  metric: r.metric,
  schemaId: r.schema_id ?? 'general',
  uomCode: r.uom_code,
  dim_1: r.dim_1, dim_2: r.dim_2, dim_3: r.dim_3,
}));
```

Sem isso, o usuário salva, reabre, e vê vazio (mesmo bug atual) — quebrando a validação proposta pelo usuário ("confirmar que os campos vieram porque foram salvos, e não por adaptação artificial").

#### 3) Estabilidade — defesa em profundidade contra colunas inexistentes

Hoje `furniture_type, finish, dimensions, doors, accessories` estão em `CATALOG_VIRTUAL_FIELDS` (linhas 60-72 do arquivo) → já são removidos antes do insert. **Verificado: estão lá.** Logo o save de MOVEIS não quebra mais por causa deles. Eles só não persistem em lugar nenhum (decisão consciente do usuário para esta rodada).

Vou apenas adicionar um log de diagnóstico no `useProductMutation` listando os campos ignorados, para que o próximo ciclo (atributos MOVEIS) tenha visibilidade clara do que precisa de coluna.

---

### Arquivos tocados

| Arquivo | Mudança | Linhas estimadas |
|---|---|---|
| `src/modules/operacional/estoque/nicho/madereira/repositories/StockRepository.ts` | Sync `catalog_item_measurements` no `upsertProduct` + hidratação real no `getProductById` | +50 / -1 |
| `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts` | Log diagnóstico dos campos descartados (1 console.warn condicional) | +6 |

**Não tocar:** wizard, steps, adapter `useCatalogItems`, view SQL, RLS, `virtualFields.ts`, qualquer outra tabela.

---

### Por que isso resolve a causa raiz declarada pelo usuário

| Problema reportado | Como o fix resolve |
|---|---|
| "dados não estão sendo persistidos" | `measurements` agora vai para tabela física dedicada, não mais descartado |
| "não adianta corrigir só o getProductById" | Estamos corrigindo o **save** primeiro; a hidratação só passa a refletir o que de fato persistiu |
| "não quero adaptação artificial" | Hidratação lê `catalog_item_measurements` direto — sem inferência |
| Estabilidade do save | Atributos MOVEIS continuam barrados pelo `VIRTUAL_FIELDS` (não quebram); decisão de persistir fica para depois |

---

### Validação obrigatória (executada pelo usuário após apply)

1. **MADEIRAS — não-regressão**
   - Editar tábua IPÊ → preço → salvar.
   - Conferir no banco: `SELECT * FROM mod_stock.catalog_item_measurements WHERE catalog_item_id = '<id>'` — deve listar STOCK/PRICING/LOGISTICS conforme o schema.
2. **MOVEIS — caso principal**
   - Editar ADEGA PATINADA → mudar venda para 1500 → salvar.
   - Conferir `mod_stock.catalog_items.sale_price = 1500`.
   - Conferir `mod_stock.catalog_item_measurements` populado com `STOCK/PRICING` em `un` (ou o que vier do schema da categoria MÓVEIS).
   - Reabrir o produto: as medidas devem aparecer porque foram salvas (não por adaptação).
3. **MOVEIS — produto novo**
   - Criar novo móvel com nome+categoria+venda → salvar → reabrir → confere medidas vindas do banco.

### Entrega ao final

- Diff dos 2 arquivos.
- 3 queries SQL para o usuário rodar e validar persistência real.
- Confirmação explícita do que **continua não sendo salvo** (atributos MOVEIS) e por que (escopo desta rodada).

