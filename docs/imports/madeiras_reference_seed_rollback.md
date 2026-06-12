# Rollback Planejado - Referencias Minimas Barao Das Madeiras

Status: proposta tecnica, NAO EXECUTADA.

Este rollback so se aplica a referencias minimas criadas em fase futura para `Bruto`, `PC` e `UN`. Nao se aplica a produtos, estoque, DOF, lotes ou cargas reais, porque esses itens estao fora do escopo desta fase.

## Principios

- Nunca remover referencia com dependencia ativa.
- Nunca remover dados de Barão dos Móveis.
- Nunca executar rollback sem validacao antes/depois e aprovacao operacional.
- Preferir desativacao logica quando a tabela suportar status ativo e houver risco de historico.
- Remocao fisica somente quando dependencias forem zero e @architect/@qa aprovarem.

## Validacao Antes Do Rollback

Para cada referencia criada futuramente:

| Referencia | Checagem minima antes de remover |
| --- | --- |
| Categoria Bruto | Nenhum catalog item, variacao, regra de categoria, movimento ou saldo depende da categoria no `hub_company_id` da Barao das Madeiras. |
| Unidade PC | Nenhum catalog item, movimento, saldo, conversao ou regra ativa depende do codigo `PC`. |
| Unidade UN | Nenhum catalog item, movimento, saldo, conversao ou regra ativa depende do codigo `UN`. |

Tambem validar:

- O `hub_company_id` alvo e exatamente `ca5a72d0-55af-4367-bb99-255b2c43c580`.
- Consultas de dependencia nao retornam registros de Barão dos Móveis.
- O validador read-only foi executado antes para capturar o estado inicial.
- Nao existe carga real vinculada ao lote planejado `LOTE-INICIAL-TESTE-MADEIRAS-2026-06`.

## Procedimento De Rollback Futuro

1. Congelar qualquer tentativa de carga real.
2. Executar diagnostico read-only de dependencias.
3. Se dependencia for zero, preparar operacao reversa revisada para remover ou desativar apenas a referencia criada.
4. Executar a operacao reversa somente apos aprovacao explicita.
5. Rodar novamente o validador read-only.
6. Registrar resultado no relatorio de validacao.

## Validacao Depois Do Rollback

- `Bruto`, `PC` e `UN` devem voltar a aparecer como pendentes quando o rollback removeu/desativou as referencias.
- Nenhum produto, estoque, DOF, lote ou movimento deve ter sido criado ou removido.
- Nenhuma referencia de Barão dos Móveis deve aparecer no diff de diagnostico.
- `overall_readiness` deve permanecer coerente com os gates vigentes.

## Protecao Contra Impacto Em Barão Dos Móveis

- Toda operacao futura deve filtrar explicitamente por `hub_company_id` da Barao das Madeiras quando a tabela for multi-tenant.
- Para unidades globais, a decisao entre criar global ou reutilizar existente precisa de revisao arquitetural antes de qualquer escrita.
- Se uma unidade global ja existir e for compartilhada por Moveis, nao alterar atributos sem analise de impacto.
- Nao tocar em modulos, migrations ou tabelas especificas de Moveis nesta fase.

## Riscos Do Rollback

- Unidades podem ser globais; remover `PC` ou `UN` sem entender compartilhamento pode afetar outros nichos.
- Categoria `Bruto` pode ter dependencias indiretas em regras de categoria/unidade.
- Se uma carga real for executada antes do rollback, a remocao fisica deve ser bloqueada e substituida por plano de reversao especifico.
