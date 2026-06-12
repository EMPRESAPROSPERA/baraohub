# Plano De Referencias Minimas - Barao Das Madeiras

Status: proposta tecnica, NAO EXECUTADA.

Este documento prepara a fase seguinte sem realizar carga real, sem cadastrar produtos, sem criar estoque, sem criar DOF e sem alterar banco nesta etapa.

## Escopo

Referencias minimas propostas para desbloquear o gate `non_dof_load_readiness`, depois de revisao por @architect e @qa:

| Referencia | Tipo | Empresa alvo | Motivo |
| --- | --- | --- | --- |
| Bruto | Categoria | Barao das Madeiras | Categoria exigida pelos itens da primeira carga sem DOF. |
| PC | Unidade | Global ou escopo aprovado de unidades | Unidade comercial exigida pelo plano. |
| UN | Unidade | Global ou escopo aprovado de unidades | Unidade comercial exigida pelo plano. |

Fora de escopo nesta fase:

- Cumaru.
- Angelim.
- Views DOF.
- Lotes DOF.
- Produtos de catalogo.
- Movimentos de estoque.
- Importador executavel.
- Qualquer ajuste em modulos de Moveis.

## Requisitos Da Proposta

- Idempotente: rodar mais de uma vez nao pode duplicar `Bruto`, `PC` ou `UN`.
- Reversivel: cada referencia criada deve ter criterio claro para remocao se nao houver dependencia.
- Isolada: `Bruto` deve mirar somente o `hub_company_id` da Barao das Madeiras, salvo decisao arquitetural diferente.
- Sem carga real: a proposta cria somente referencias minimas, nunca catalogo, estoque, DOF, lote ou movimentacao.
- Auditavel: deve registrar nome, codigo/slug quando aplicavel, status ativo e origem da decisao.
- Revisao obrigatoria: qualquer migration SQL futura precisa de aprovacao explicita de @architect e @qa antes de uso.

## Desenho Idempotente Proposto

1. Validar antes:
   - Categoria `Bruto` visivel para `hub_company_id = ca5a72d0-55af-4367-bb99-255b2c43c580`.
   - Unidade `PC` visivel nas unidades usadas pelo estoque.
   - Unidade `UN` visivel nas unidades usadas pelo estoque.
   - Ausencia de duplicidade por nome/codigo no mesmo escopo.

2. Criar somente se ausente:
   - `Bruto` na tabela/camada oficial de categorias de estoque.
   - `PC` e `UN` na tabela/camada oficial de unidades.

3. Validar depois:
   - `scripts/madeiras/validate-stock-import-readonly.ts` retorna `GO_TECNICO_NON_DOF_LOAD` apenas se nao restarem bloqueios NON_DOF.
   - `overall_readiness` pode continuar `NO_GO_TECNICO_TOTAL` enquanto DOF nao estiver pronto.

## Criterios De Aceite Para Uma Migration Futura

- Arquivo claramente nomeado como proposta ou revisado antes de execucao.
- Comentario inicial: `NAO EXECUTAR SEM APROVACAO DE @architect E @qa`.
- Sem referencia a Barão dos Móveis ou qualquer outro `hub_company_id`.
- Sem criacao de produtos, estoque, DOF, lotes ou movimentos.
- Sem dependencia de carga CSV.
- Com verificacao de existencia antes da criacao.
- Com rollback documentado em `docs/imports/madeiras_reference_seed_rollback.md`.

## Observacao Sobre catalog_item_materials

Mesmo com `Bruto`, `PC` e `UN` resolvidos, `catalog_item_materials` continua bloqueando `non_dof_load_readiness` enquanto a dependencia de `app.current_company_id` nao for diagnosticada como fora do fluxo da primeira carga ou corrigida tecnicamente.
