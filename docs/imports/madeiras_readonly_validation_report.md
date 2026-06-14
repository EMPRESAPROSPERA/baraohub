# Validacao Read-only Supabase - Barão das Madeiras

## Escopo

- Gerado em: 2026-06-14T21:53:03.198Z
- Empresa: Barão das Madeiras
- hub_company_id: `ca5a72d0-55af-4367-bb99-255b2c43c580`
- Import batch id: `BM-MADEIRAS-INITIAL-2026-06-PREVIEW-V1`
- Modo: read-only
- Conectou ao Supabase: sim
- non_dof_load_readiness: `GO_TECNICO_NON_DOF_LOAD`
- dof_readiness: `NO_GO_DOF_READINESS`
- composition_materials_readiness: `NO_GO_COMPOSITION_MATERIALS_READINESS`
- overall_readiness: `NO_GO_TECNICO_TOTAL`
- Confirmação: zero escrita em banco, zero importacao, zero cadastro, zero estoque, zero DOF.

## Totais

| Métrica | Total |
| --- | ---: |
| Itens no plano de catálogo | 284 |
| Itens no plano de estoque futuro | 151 |
| Itens de catálogo referenciados pelo estoque futuro | 151 |
| Itens DOF bloqueados | 124 |
| SKUs checados | 284 |
| Conflitos de SKU | 0 |
| Issues P0 | 4 |
| Issues P1 | 2 |
| Issues P2 | 0 |

## Decisões Técnicas

| Gate | Decisão | Bloqueadores |
| --- | --- | --- |
| non_dof_load_readiness | `GO_TECNICO_NON_DOF_LOAD` | 0 |
| dof_readiness | `NO_GO_DOF_READINESS` | 4 |
| composition_materials_readiness | `NO_GO_COMPOSITION_MATERIALS_READINESS` | 1 |
| overall_readiness | `NO_GO_TECNICO_TOTAL` | 6 |

### Bloqueadores NON_DOF

| Severidade | Código | Detalhe |
| --- | --- | --- |
| - | - | - |

### Bloqueadores DOF

| Severidade | Código | Detalhe |
| --- | --- | --- |
| P0 | SCHEMA_OBJECT_NOT_READABLE | vw_mod_stock_dof_lotes: permission denied for view vw_mod_stock_dof_lotes |
| P0 | SCHEMA_OBJECT_NOT_READABLE | vw_mod_stock_dof_items: permission denied for view vw_mod_stock_dof_items |
| P0 | SCHEMA_OBJECT_NOT_READABLE | vw_mod_stock_dof_files: permission denied for view vw_mod_stock_dof_files |
| P0 | SPECIES_NOT_RESOLVED | Cumaru: 0 resultado(s). |

### Bloqueadores Composition Materials

| Severidade | Código | Detalhe |
| --- | --- | --- |
| P1 | SCHEMA_OBJECT_NOT_READABLE | mod_stock.catalog_item_materials: unrecognized configuration parameter "app.current_company_id" |

## Conflitos De SKU

| SKU | Produto existente | ID |
| --- | --- | --- |
| - | - | - |

## Espécies

| Espécie | Status | IDs | Detalhe |
| --- | --- | --- | --- |
| Cambara Rosa | RESOLVED | 78e36618-8013-4b4b-bee4-1d9c193cc30d | CAMBARÁ ROSA |
| Garapeira | RESOLVED | bf5eb078-af4c-4aed-8b26-2ac43927ecc5 | GARAPEIRA |
| Cumaru | PENDING | - | 0 resultado(s). |
| Cedrinho | RESOLVED | 1a5fe2d9-19bd-4a58-bdc6-fe67229a4a00 | CEDRINHO |
| Angelim | RESOLVED | a86bdcc2-6049-41d5-90a9-ac0038edab15 | ANGELIM |
| Pinus | RESOLVED | 621e6b78-6803-4140-a8ed-64245e01bc1e | PINUS |
| Tratado | RESOLVED | 98df8188-63fa-4c49-871c-b118b144ab18 | EUCALIPTO |
| Eucalipto Tratado | RESOLVED | 98df8188-63fa-4c49-871c-b118b144ab18 | EUCALIPTO |

## Categoria

| Categoria | Status | IDs | Detalhe |
| --- | --- | --- | --- |
| BRUTO | RESOLVED | 53916276-2d68-48c3-b058-2936b92184a9 | BRUTO resolvido via vw_mod_stock_categories: 53916276-2d68-48c3-b058-2936b92184a9 |

## Unidades

| Unidade | Status | IDs | Detalhe |
| --- | --- | --- | --- |
| PC | RESOLVED | pc | alias PC normalizado para pc; Peça |
| UN | RESOLVED | un | alias UN normalizado para un; Unidade |

## Schema, Tabelas E Views

| Objeto | Status | Detalhe |
| --- | --- | --- |
| APPROVED_PREVIEW_HASH | PASS | e48266cb4c906f1f773b70a1a567476906d3876903ff99a341e7ee652bfd6779 |
| vw_mod_stock_catalog_items | PASS | Acessivel para leitura. |
| vw_mod_stock_species_catalog | PASS | Acessivel para leitura. |
| vw_mod_stock_categories | PASS | Acessivel para leitura. |
| vw_mod_stock_movements | PASS | Acessivel para leitura. |
| vw_mod_stock_dimension_balances | PASS | Acessivel para leitura. |
| vw_mod_stock_dof_lotes | FAIL | permission denied for view vw_mod_stock_dof_lotes |
| vw_mod_stock_dof_items | FAIL | permission denied for view vw_mod_stock_dof_items |
| vw_mod_stock_dof_files | FAIL | permission denied for view vw_mod_stock_dof_files |
| vw_core_units | PASS | Acessivel para leitura. |
| mod_stock.catalog_items | PASS | Acessivel para leitura. |
| mod_stock.catalog_item_categories | PASS | Acessivel para leitura. |
| mod_stock.catalog_item_units | PASS | Acessivel para leitura. |
| mod_stock.catalog_item_materials | FAIL | unrecognized configuration parameter "app.current_company_id" |
| mod_stock.categories | PASS | Acessivel para leitura. |
| mod_stock.materials | PASS | Acessivel para leitura. |
| mod_stock.species_catalog | PASS | Acessivel para leitura. |
| mod_stock.stock_movements | PASS | Acessivel para leitura. |
| mod_stock.product_dimension_balances | PASS | Acessivel para leitura. |
| mod_stock.product_variations | PASS | Acessivel para leitura. |
| mod_stock.product_variation_lengths | PASS | Acessivel para leitura. |
| mod_stock.dof_lotes | PASS | Acessivel para leitura. |
| mod_stock.dof_items | PASS | Acessivel para leitura. |
| mod_stock.dof_files | PASS | Acessivel para leitura. |
| mod_stock.product_variations | PASS | Acessivel para leitura. |
| mod_stock.product_variation_lengths | PASS | Acessivel para leitura. |

## Riscos

| Severidade | Código | Detalhe |
| --- | --- | --- |
| P0 | SCHEMA_OBJECT_NOT_READABLE | vw_mod_stock_dof_lotes: permission denied for view vw_mod_stock_dof_lotes |
| P0 | SCHEMA_OBJECT_NOT_READABLE | vw_mod_stock_dof_items: permission denied for view vw_mod_stock_dof_items |
| P0 | SCHEMA_OBJECT_NOT_READABLE | vw_mod_stock_dof_files: permission denied for view vw_mod_stock_dof_files |
| P1 | SCHEMA_OBJECT_NOT_READABLE | mod_stock.catalog_item_materials: unrecognized configuration parameter "app.current_company_id" |
| P0 | SPECIES_NOT_RESOLVED | Cumaru: 0 resultado(s). |
| P1 | RLS_TRIGGER_CONSTRAINTS_NEED_SQL_CATALOG_READ | RLS, triggers e constraints vivos exigem acesso read-only ao catalogo do Postgres para confirmacao completa. |

## Observações

- DOF_PLANNED permanece bloqueado até documentos reais.
- DIMENSION_PENDING permanece fora de estoque.
- REVIEW_REQUIRED permanece fora da carga automática.
- Plano dimensional continua 0 por regra conservadora.
- `Tratado` deve ser tratado operacionalmente como Eucalipto Tratado, conforme decisão do PO.
- `Cumaru` e `Angelim` ficam fora da primeira carga e devem ser tratados em fase DOF futura.
- Views DOF sem leitura bloqueiam `dof_readiness`, mas nao bloqueiam `non_dof_load_readiness` enquanto nenhum item DOF entrar no estoque.
- Unidades do plano sao resolvidas por alias canonico: `PC -> pc` e `UN -> un`.
- `catalog_item_materials` com dependencia de `app.current_company_id` compoe `composition_materials_readiness`; nao bloqueia `non_dof_load_readiness` porque nao participa da primeira carga sem DOF.
