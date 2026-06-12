# Plano De Referencias Minimas - Barao Das Madeiras

Status: proposta tecnica, NAO EXECUTADA.

Este documento prepara a fase seguinte sem realizar carga real, sem cadastrar produtos, sem criar estoque, sem criar DOF e sem alterar banco nesta etapa.

## Escopo

Referencias minimas propostas para desbloquear o gate `non_dof_load_readiness`, depois de revisao por @architect e @qa:

| Referencia | Tipo | Empresa alvo | Motivo |
| --- | --- | --- | --- |
| Bruto | Categoria/condicao operacional de estoque tenant-scoped | Barao das Madeiras (`ca5a72d0-55af-4367-bb99-255b2c43c580`) | Categoria operacional informada no preview para os itens da primeira carga sem DOF. |
| PC -> pc | Alias de unidade | Global existente em `core.units` | `PC` do plano deve resolver para codigo canonico existente `pc` (`Peça`). |
| UN -> un | Alias de unidade | Global existente em `core.units` | `UN` do plano deve resolver para codigo canonico existente `un` (`Unidade`). |

Decisao arquitetural:

- Manter `Bruto` como categoria/condicao operacional de estoque da Barao das Madeiras.
- Criar somente a referencia de categoria `Bruto` para a Barao das Madeiras, se ainda ausente e se aprovado.
- `Bruto` sozinho nao define que o item e madeira; `is_wood`, `dof_required`, especie, unidade e dimensoes continuam vindo do preview aprovado.
- `Aparelhado` continua sendo regra comercial/orcamentaria existente, aplicada por acrescimo percentual no orcamento.
- Nao mapear `Bruto` para `planing_surcharge_percent`.
- Nao mapear `Bruto` como `Aparelhado`.
- Nao alterar a logica comercial existente de `Aparelhado`, `is_planed`, `base_price` ou `planing_surcharge_percent`.
- Nao mapear `Bruto` para `MADEIRAS`, `MADEIRAS MACICAS` ou `MADEIRA PROCESSADA`, pois nao sao categorias equivalentes.
- Nao criar novas unidades `PC` ou `UN`; o correto e normalizar aliases para `pc` e `un`.
- `mod_stock.catalog_item_materials` nao participa da primeira carga NON_DOF e deve ser acompanhado por `composition_materials_readiness`.

Fora de escopo nesta fase:

- Cumaru.
- Angelim.
- Deck e demais itens beneficiados/prontos para venda.
- Views DOF.
- Lotes DOF.
- Produtos de catalogo.
- Movimentos de estoque.
- Importador executavel.
- `catalog_item_materials` e qualquer remediacao de composicao/materials.
- Logica comercial/orcamentaria de `Aparelhado`.
- Campo `planing_surcharge_percent`.
- Qualquer ajuste em modulos de Moveis.

## Requisitos Da Proposta

- Idempotente: rodar mais de uma vez nao pode duplicar `Bruto`.
- Reversivel: cada referencia criada deve ter criterio claro para remocao se nao houver dependencia.
- Isolada: `Bruto` deve mirar somente o `hub_company_id` da Barao das Madeiras.
- Sem carga real: a proposta cria somente referencia minima, nunca catalogo, estoque, DOF, lote, movimentacao ou regra comercial.
- Auditavel: deve registrar nome, status ativo e origem da decisao.
- Revisao obrigatoria: qualquer migration SQL futura precisa de aprovacao explicita de @architect e @qa antes de uso.
- Nao executavel por acidente: a proposta SQL deve ficar fora de `supabase/migrations`, em `docs/imports/proposals/`.

## Desenho Idempotente Proposto

1. Validar antes:
   - Categoria `Bruto` visivel para `hub_company_id = ca5a72d0-55af-4367-bb99-255b2c43c580`.
   - Unidade `pc` visivel nas unidades usadas pelo estoque.
   - Unidade `un` visivel nas unidades usadas pelo estoque.
   - Ausencia de duplicidade de `Bruto` por nome no mesmo `hub_company_id`.

2. Criar somente se ausente:
   - `Bruto` na tabela/camada oficial de categorias de estoque.
   - Nenhuma unidade deve ser criada.
   - Nenhum campo comercial de orcamento deve ser criado ou alterado.

3. Validar depois:
   - `scripts/madeiras/validate-stock-import-readonly.ts` retorna `GO_TECNICO_NON_DOF_LOAD` apenas se nao restarem bloqueios NON_DOF.
   - O relatorio mostra `PC -> pc` e `UN -> un` como aliases normalizados.
   - `composition_materials_readiness` pode continuar `NO_GO_COMPOSITION_MATERIALS_READINESS` sem bloquear NON_DOF.
   - `overall_readiness` pode continuar `NO_GO_TECNICO_TOTAL` enquanto DOF nao estiver pronto.

## Criterios De Aceite Para Uma Migration Futura

- Arquivo claramente nomeado como proposta ou revisado antes de execucao.
- Arquivo armazenado fora de `supabase/migrations`: `docs/imports/proposals/20260612123000_seed_madeiras_bruto_category.sql`.
- Comentario inicial: `NAO EXECUTAR SEM APROVACAO DE @architect E @qa`.
- Sem referencia a Barão dos Móveis ou qualquer outro `hub_company_id`.
- Sem criacao de produtos, estoque, DOF, lotes ou movimentos.
- Sem alteracao de `planing_surcharge_percent` ou de qualquer regra de `Aparelhado`.
- Sem inclusao de Deck/beneficiados na primeira carga automatica.
- Sem dependencia de carga CSV.
- Com verificacao de existencia antes da criacao.
- Com rollback documentado em `docs/imports/madeiras_reference_seed_rollback.md`.
- Sem criacao ou alteracao de `core.units`.
- Sem alteracao de RLS/policies de `mod_stock.catalog_item_materials`.

## Observacao Sobre composition_materials_readiness

`catalog_item_materials` possui dependencia de `app.current_company_id` via RLS/policy e nao participa da primeira carga dos 151 itens sem DOF. Por decisao arquitetural, este objeto nao bloqueia `non_dof_load_readiness`; ele deve ser acompanhado por gate separado `composition_materials_readiness` e corrigido em fase futura, sem alterar policy nesta etapa.
