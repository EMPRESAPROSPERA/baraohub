# Rollback Planejado - Referencias Minimas Barao Das Madeiras

Status: proposta tecnica, NAO EXECUTADA.

Este rollback so se aplica a referencia minima `Bruto`, caso ela seja criada em fase futura para a Barao das Madeiras. `Bruto` e categoria/condicao operacional de estoque, nao regra comercial de orcamento. `PC` e `UN` nao sao criados por esta remediacao; eles sao apenas aliases normalizados para unidades globais existentes (`pc` e `un`). Nao se aplica a produtos, estoque, DOF, lotes, cargas reais, Deck/beneficiados ou regras de Aparelhado, porque esses itens estao fora do escopo desta fase.

## Principios

- Nunca remover referencia com dependencia ativa.
- Nunca remover dados de Barão dos Móveis.
- Nunca alterar logica comercial/orcamentaria de Aparelhado.
- Nunca alterar `planing_surcharge_percent`, `is_planed` ou snapshots de orcamento.
- Nunca executar rollback sem validacao antes/depois e aprovacao operacional.
- Preferir desativacao logica quando a tabela suportar status ativo e houver risco de historico.
- Remocao fisica somente quando dependencias forem zero e @architect/@qa aprovarem.

## Validacao Antes Do Rollback

Para cada referencia criada futuramente:

| Referencia | Checagem minima antes de remover |
| --- | --- |
| Categoria Bruto | Nenhum catalog item, variacao, regra operacional de categoria, movimento ou saldo depende da categoria no `hub_company_id` da Barao das Madeiras. Nao checar nem alterar regras comerciais de Aparelhado. |
| Unidade PC | Nao aplicavel: `PC` nao deve ser criado; validar apenas se o alias segue resolvendo para `pc`. |
| Unidade UN | Nao aplicavel: `UN` nao deve ser criado; validar apenas se o alias segue resolvendo para `un`. |

Tambem validar:

- O `hub_company_id` alvo e exatamente `ca5a72d0-55af-4367-bb99-255b2c43c580`.
- Consultas de dependencia nao retornam registros de Barão dos Móveis.
- O validador read-only foi executado antes para capturar o estado inicial.
- Nao existe carga real vinculada ao lote planejado `LOTE-INICIAL-TESTE-MADEIRAS-2026-06`.
- Deck e itens beneficiados/prontos continuam fora da primeira carga automatica.
- `REVIEW_REQUIRED`, `DIMENSION_PENDING`, Cumaru, Angelim e itens DOF continuam fora da primeira carga.

## Procedimento De Rollback Futuro Para Bruto

1. Congelar qualquer tentativa de carga real.
2. Executar diagnostico read-only de dependencias.
3. Se dependencia for zero, preparar operacao reversa revisada para remover ou desativar apenas a categoria `Bruto` criada para `hub_company_id = ca5a72d0-55af-4367-bb99-255b2c43c580`.
4. Executar a operacao reversa somente apos aprovacao explicita.
5. Rodar novamente o validador read-only.
6. Registrar resultado no relatorio de validacao.

## Validacao Depois Do Rollback

- `Bruto` deve voltar a aparecer como pendente quando o rollback removeu/desativou a categoria.
- `PC` e `UN` devem continuar resolvendo por alias para `pc` e `un`; rollback de `Bruto` nao deve alterar unidades.
- Nenhum produto, estoque, DOF, lote ou movimento deve ter sido criado ou removido.
- Nenhuma regra comercial de Aparelhado, `planing_surcharge_percent`, snapshot de orcamento ou regra de Deck deve ser alterada.
- Nenhuma referencia de Barão dos Móveis deve aparecer no diff de diagnostico.
- `overall_readiness` deve permanecer coerente com os gates vigentes.

## Protecao Contra Impacto Em Barão Dos Móveis

- Toda operacao futura deve filtrar explicitamente por `hub_company_id` da Barao das Madeiras quando a tabela for multi-tenant.
- Unidades globais `pc` e `un` ja existem e nao devem ser criadas, removidas ou alteradas por este rollback.
- Se uma unidade global for compartilhada por outro nicho, nao alterar atributos sem analise de impacto.
- Nao tocar em modulos, migrations ou tabelas especificas de Moveis nesta fase.
- Nao tocar em fluxos comerciais compartilhados, incluindo orcamento, PDF, snapshots e calculos de acrescimo.

## Riscos Do Rollback

- Unidades sao globais; por isso `PC` e `UN` ficam fora do rollback e devem permanecer como normalizacao de alias.
- Categoria `Bruto` pode ter dependencias indiretas em regras de categoria/unidade.
- Confundir `Bruto` com `Aparelhado` alteraria precificacao comercial; qualquer rollback deve manter essa separacao.
- Se uma carga real for executada antes do rollback, a remocao fisica deve ser bloqueada e substituida por plano de reversao especifico.
