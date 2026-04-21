

## Hotfix de sanitização — 3 campos derivados vazando no save

### Diagnóstico final

Os campos derivados injetados pelo adapter de leitura (`useCatalogItems`) viajam dentro do `formData` quando o usuário clica em **Editar** e tentam ser persistidos em `mod_stock.catalog_items`, que não tem essas colunas.

### Cobertura atual da blacklist `CATALOG_VIRTUAL_FIELDS`

Verificado em `src/modules/operacional/catalogo/comum/constants/virtualFields.ts`:

| Campo derivado | Já coberto? |
|---|---|
| `sellPrice` | ✅ sim (linha de aliases camelCase) |
| `costPrice` | ✅ sim (linha de aliases camelCase) |
| `current_quantity` | ✅ sim (bloco "Estoque derivado") |
| `category_name` | ❌ **faltando** |
| `unit_of_measure` | ❌ **faltando** |
| `essence_name` | ❌ **faltando** |

Os aliases `sellPrice`/`costPrice` adicionalmente têm conversão para `sale_price`/`cost_price` no `ALIAS_MAP` do `useProductMutation` — isso continua correto e não é tocado.

### Correção (1 arquivo, 3 linhas)

Em `src/modules/operacional/catalogo/comum/constants/virtualFields.ts`, adicionar bloco novo:

```ts
// Lookups derivados injetados pelo adapter em useCatalogItems
// (display-only — NÃO são colunas físicas em mod_stock.catalog_items)
'category_name',
'unit_of_measure',
'essence_name',
```

Posicionar logo após o bloco "Identificadores derivados" para manter a organização semântica do arquivo.

### Por que isto é hotfix, não solução final

A causa estrutural é o adapter de leitura misturar shape de exibição com shape de domínio. A solução definitiva (futura, fora deste escopo) seria um dos dois:
- Adapter retornar 2 objetos: `raw` (para save) + `display` (para grid).
- Sanitização explícita no momento que `Catalogo.tsx` passa o item para o wizard de edição.

Por enquanto, sanitizar via `VIRTUAL_FIELDS` é coerente com o padrão já estabelecido (`sellPrice`, `costPrice`, `current_quantity` já são tratados assim) e tem risco zero.

### Arquivo tocado

| Arquivo | Mudança |
|---|---|
| `src/modules/operacional/catalogo/comum/constants/virtualFields.ts` | +3 entradas: `category_name`, `unit_of_measure`, `essence_name` |

**Não tocar:** adapter, wizard, mutation, repository, view, RLS.

### Riscos

- **MOVEIS:** corrige PGRST204 no save de produto editado.
- **MADEIRAS:** zero — campos também não existem fisicamente lá; remoção é segura nos dois nichos.
- **Performance:** nenhuma mudança.

### Validação obrigatória

1. **MOVEIS** — editar **ADEGA PATINADA**, trocar venda para `1500`, salvar:
   - Sem erro `category_name` / PGRST204.
   - Grade reflete `1500` sem F5.
   - Reabrir: categoria **MÓVEIS**, material e preço pré-preenchidos.
2. **MOVEIS** — criar produto novo com categoria + material + custo + venda → salva e aparece na listagem com colunas preenchidas.
3. **MADEIRAS** — editar produto de madeira (ex.: tábua IPÊ), alterar preço, salvar → sem regressão; essência/dimensões preservadas.

### Entrega ao final

- Diff do único arquivo.
- Relato das 3 validações.
- Confirmação de não-regressão MADEIRAS.

