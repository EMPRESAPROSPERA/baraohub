# Dry-run Importacao Estoque Madeireira

## Escopo

- Empresa: Barao das Madeiras
- hub_company_id: `ca5a72d0-55af-4367-bb99-255b2c43c580`
- Import batch id: `BM-MADEIRAS-INITIAL-2026-06-PREVIEW-V1`
- Lot code: `LOTE-INICIAL-TESTE-MADEIRAS-2026-06`
- Fonte: `docs/imports/preview_estoque_madereira.csv`
- Preview hash SHA-256: `e48266cb4c906f1f773b70a1a567476906d3876903ff99a341e7ee652bfd6779`
- Dry-run: true
- Executable: false
- Nenhum banco, SQL, migration, importacao, produto, estoque ou DOF foi executado.

## Totais

| Metrica | Total |
| --- | ---: |
| Linhas lidas | 338 |
| Plano catalogo | 284 |
| Plano stock_movements | 151 |
| Plano saldo dimensional | 0 |
| DOF bloqueado | 124 |
| Erros P0 | 0 |
| REVIEW_REQUIRED bloqueados | 54 |
| DIMENSION_PENDING catalogo apenas | 133 |

## Por Review Status

| Review Status | Total |
| --- | ---: |
| APPROVED_FOR_INITIAL_LOAD | 151 |
| DIMENSION_PENDING | 133 |
| REVIEW_REQUIRED | 54 |

## Por Classification

| Classification | Total |
| --- | ---: |
| madeira_sem_dof | 141 |
| madeira_com_dof_provavel | 124 |
| revisao_manual | 54 |
| produto_comum_insumo | 19 |

## Regras Aplicadas

- REVIEW_REQUIRED ficou fora de todos os planos executaveis.
- DIMENSION_PENDING gerou apenas catalogo comercial, sem estoque e sem saldo dimensional.
- Produtos comuns/insumos nao geraram DOF nem saldo dimensional.
- Itens DOF_PLANNED foram enviados para plano bloqueado com `NOT_EXECUTABLE_UNTIL_REAL_DOCUMENTS`.
- Todos os planos estao marcados como `dry_run=true` e `executable=false`.

## Riscos Remanescentes

- P0: execucao real ainda exige validacao read-only de SKU existente, species_id, categorias e unidades no banco alvo.
- P0: itens DOF_PLANNED continuam bloqueados ate documentos reais e decisao operacional formal.
- P1: sale_price segue provisorio igual ao custo.
- P1: DIMENSION_PENDING nao atende producao/logistica dimensional ate definir comprimento.
