# Validacao Read-only Supabase - Barão das Madeiras

## Escopo

- Gerado em: 2026-06-11T18:45:03.053Z
- Empresa: Barão das Madeiras
- hub_company_id: `ca5a72d0-55af-4367-bb99-255b2c43c580`
- Import batch id: `BM-MADEIRAS-INITIAL-2026-06-PREVIEW-V1`
- Modo: read-only
- Conectou ao Supabase: nao
- Decisao tecnica: `NO_GO_TECNICO`
- Confirmação: zero escrita em banco, zero importacao, zero cadastro, zero estoque, zero DOF.

## Totais

| Métrica | Total |
| --- | ---: |
| Itens no plano de catálogo | 284 |
| Itens no plano de estoque futuro | 151 |
| Itens DOF bloqueados | 124 |
| SKUs checados | 284 |
| Conflitos de SKU | 0 |
| Issues P0 | 1 |
| Issues P1 | 0 |
| Issues P2 | 0 |

## Conflitos De SKU

| SKU | Produto existente | ID |
| --- | --- | --- |
| - | - | - |

## Espécies

| Espécie | Status | IDs | Detalhe |
| --- | --- | --- | --- |
| Cambara Rosa | PENDING | - | Supabase nao configurado. |
| Garapeira | PENDING | - | Supabase nao configurado. |
| Cumaru | PENDING | - | Supabase nao configurado. |
| Cedrinho | PENDING | - | Supabase nao configurado. |
| Angelim | PENDING | - | Supabase nao configurado. |
| Pinus | PENDING | - | Supabase nao configurado. |
| Tratado | PENDING | - | Supabase nao configurado. |
| Eucalipto Tratado | PENDING | - | Supabase nao configurado. |

## Categoria

| Categoria | Status | IDs | Detalhe |
| --- | --- | --- | --- |
| Bruto | PENDING | - | Supabase nao configurado. |

## Unidades

| Unidade | Status | IDs | Detalhe |
| --- | --- | --- | --- |
| PC | PENDING | - | Supabase nao configurado. |
| UN | PENDING | - | Supabase nao configurado. |

## Schema, Tabelas E Views

| Objeto | Status | Detalhe |
| --- | --- | --- |
| APPROVED_PREVIEW_HASH | PASS | e48266cb4c906f1f773b70a1a567476906d3876903ff99a341e7ee652bfd6779 |

## Riscos

| Severidade | Código | Detalhe |
| --- | --- | --- |
| P0 | SUPABASE_ENV_MISSING | SUPABASE_URL e SUPABASE_ANON_KEY, ou equivalentes VITE_, nao configurados. |

## Observações

- DOF_PLANNED permanece bloqueado até documentos reais.
- DIMENSION_PENDING permanece fora de estoque.
- REVIEW_REQUIRED permanece fora da carga automática.
- Plano dimensional continua 0 por regra conservadora.
- `Tratado` deve ser tratado operacionalmente como Eucalipto Tratado, conforme decisão do PO.
- `Angelim` fica fora da primeira carga até resolução de espécie/DOF.
