

## Auditoria Produtos — matriz única origem→destino e correção mínima

### Matriz canônica (1 produto editado, do click até reabrir)

Legenda: ✅ persiste · ❌ descartado · 🟡 derivado da view

| Campo UI / formData | Em VIRTUAL_FIELDS? | Vai p/ payload? | Coluna física `catalog_items` | Relido em `getProductById` | Wizard espera como |
|---|---|---|---|---|---|
| `name` | não | ✅ | `name` | view → `name` | `name` |
| `description` | não | ✅ | `description` | view → `description` | `description` |
| `sku` | não | ✅ | `sku` | view → `sku` | `sku` |
| `cost_price` (ou alias `costPrice`) | só alias | ✅ | `cost_price` | view → `cost_price` | `cost_price` |
| `sale_price` (ou alias `sellPrice`) | só alias | ✅ | `sale_price` | view → `sale_price` | `sale_price` |
| `min_stock` (ou alias `minStock`) | só alias | ✅ | `min_stock` | view → `min_stock` | `min_stock` |
| `uom_code` | não | ✅ (default `un`) | `uom_code` | view → `uom_code` | `uom_code` |
| `is_active` | não | ✅ | `is_active` | view → `is_active` | `is_active` |
| `is_wood` | não | ✅ | `is_wood` | view → `is_wood` | `is_wood` |
| `species_id` | não | ✅ | `species_id` | view → `species_id` | `species_id` |
| `ncm` | não | ✅ | `ncm` | view → `ncm` | `ncm` |
| `dof_required` | não | ✅ | `dof_required` | view → `dof_required` | `dof_required` |
| `planing_surcharge_percent` | não | ✅ | `planing_surcharge_percent` | view → idem | idem |
| `height` / `width` / `length` | não | ✅ | `height/width/length` | view → idem | idem |
| `supplier_code` | não | ✅ | `supplier_code` | view → idem | idem |
| `categoryIds` / `categories` | sim (categoryIds) | extraído antes, vira N:N | tabela `catalog_item_categories` (par `catalog_item_id, category_id`) | hidratado: `categoryIds` + `categories` | `categoryIds` ✅ |
| `measurements[]` | sim | extraído antes, vira N:N | tabela `catalog_item_measurements` | hidratado real | `measurements` ✅ |
| **`status`** | não | ✅ wizard envia `'draft'`/`'published'` | **`status` EXISTE** | view **NÃO retorna** `status` | wizard reabre sem status |
| **`thickness`** | **❌ blacklist** | descartado | **`thickness` EXISTE** | view → `thickness` | reabre vazio se mudou |
| **`uom`** | **❌ blacklist** | descartado | **`uom` EXISTE** | view → `uom` | reabre vazio |
| **`material`** | **❌ blacklist** | descartado | **`material` EXISTE** | tabela tem; view tem `base_material_id` | reabre vazio |
| **`weight_kg`** | **❌ blacklist** | descartado | **`weight_kg` EXISTE** na tabela base; view não traz | nunca volta | reabre vazio |
| **`volume_l`** | **❌ blacklist** | descartado | **`volume_l` EXISTE** na tabela base; view não traz | nunca volta | reabre vazio |
| **`sales_unit_id`** | **❌ blacklist** | descartado | **EXISTE** na tabela base; view não traz | nunca volta | reabre vazio |
| **`stock_unit_id`** | **❌ blacklist** | descartado | **EXISTE** na tabela base; view não traz | nunca volta | reabre vazio |
| **`is_finished_product`** | **❌ blacklist** | descartado | **EXISTE** | view → idem | reabre stale |
| **`inventory_type`** | **❌ blacklist** + delete extra no repo (l.130) | descartado 2× | **EXISTE** | view → idem | reabre stale |
| `furniture_type / finish / dimensions / doors / accessories` | sim | descartado | **NÃO existe** (decisão consciente) | — | não esperado nesta rodada |
| `category_id` (singular) / `category_name` / `unit_of_measure` / `essence_name` / `sku_readable` / `effective_*` / `current_quantity` etc. | sim | descartado | derivados/relacionais | view computa | display only |
| `tags` | não está em VIRTUAL_FIELDS | **vai pro payload** ⚠️ | **NÃO existe na `catalog_items`** | hidratado como `[]` | risco PGRST204 se preenchido |

### Diagnóstico bruto

| Categoria | Achado |
|---|---|
| **Filtragem indevida (causa raiz do "não persistiu")** | 7 campos físicos estão na blacklist e somem antes do INSERT/UPDATE: `thickness`, `uom`, `material`, `weight_kg`, `volume_l`, `sales_unit_id`, `stock_unit_id`. Também `is_finished_product` e `inventory_type` (este último é deletado 2 vezes). Resultado: usuário preenche, salva sem erro, reabre vazio → percepção de "save quebrado". |
| **Relido com shape errado** | `getProductById` lê de `vw_mod_stock_catalog_items`, que **não expõe**: `status`, `material` (texto), `weight_kg`, `volume_l`, `sales_unit_id`, `stock_unit_id`. Mesmo que persistíssemos, o reabrir não traria. |
| **Risco de PGRST204** | `tags` viaja no payload sem coluna física. Hoje só não quebra porque o wizard envia `[]`. Qualquer tag preenchida estoura. |
| **Salvo corretamente (não mexer)** | name, description, sku, cost_price, sale_price, min_stock, uom_code, is_active, is_wood, species_id, ncm, dof_required, planing_surcharge_percent, height, width, length, supplier_code, categoryIds (N:N), measurements (N:N). |
| **Atributos MOVEIS** | `furniture_type / finish / dimensions / doors / accessories` continuam fora — decisão sua de adiar. Permanecem na blacklist. |

### Correção mínima (escopo travado a Produtos)

**Único arquivo de código:** `src/modules/operacional/catalogo/comum/constants/virtualFields.ts`
Remover da blacklist os 9 campos que **são colunas físicas** de `mod_stock.catalog_items`:
- `uom`, `thickness`, `material`, `weight_kg`, `volume_l`, `sales_unit_id`, `stock_unit_id`, `is_finished_product`, `inventory_type`

Adicionar à blacklist (faltava): `tags` (sem coluna física — evita PGRST204 futuro).

**Único arquivo do repositório:** `StockRepository.ts`
- Remover linha 130 `if ('inventory_type' in payload) delete payload.inventory_type;` (redundante e contraditório com o fix acima).
- Em `getProductById`, complementar o retorno com SELECT direto na tabela base apenas dos 6 campos que a view não expõe (`status, material, weight_kg, volume_l, sales_unit_id, stock_unit_id`) e fazer merge no objeto. Sem mexer em nada além desses campos.

**Migration:** nenhuma. Tudo já existe fisicamente. Não tocar em view, RLS, trigger, função.

### Bloqueado nesta rodada
❌ Não tocar em wizard, steps, hooks de leitura, adapter, PDF, orçamento, logística, dashboard, rotas.
❌ Não criar colunas para atributos MOVEIS.
❌ Não alterar a view `vw_mod_stock_catalog_items`.

### Validação obrigatória (você executa)

1. **Editar produto MADEIRAS**
   - Abrir tábua IPÊ → mudar nome, preço de venda, e adicionar `thickness=2.5` e `uom='m³'` → Salvar.
   - SQL: `SELECT name, sale_price, thickness, uom, status FROM mod_stock.catalog_items WHERE id='<id>';` → tudo presente.
   - Reabrir → todos os campos vêm do banco.
2. **Editar produto MOVEIS**
   - ADEGA PATINADA → mudar venda para 1500, `material='MDF'`, `weight_kg=42`, `is_finished_product=true` → Salvar.
   - SQL: `SELECT sale_price, material, weight_kg, is_finished_product FROM mod_stock.catalog_items WHERE id='<id>';` → 1500/MDF/42/true.
   - Reabrir → confirma que veio do banco (não default).
3. **Criar novo produto**
   - Nome+categoria+venda+custo → Salvar → reabrir → tudo persistido.
4. **Não-regressão N:N**
   - Categorias e measurements continuam funcionando (não foram tocados).

### Entrega ao final

- Diff de 2 arquivos (`virtualFields.ts` + `StockRepository.ts`).
- 3 queries SQL para prova de persistência real.
- Confirmação explícita: nada fora de Produtos foi tocado.

