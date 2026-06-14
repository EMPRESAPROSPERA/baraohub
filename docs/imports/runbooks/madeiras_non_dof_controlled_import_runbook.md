# Runbook - Importacao Controlada NON_DOF Barao Das Madeiras

Este runbook prepara a execucao futura dos 151 itens NON_DOF da Barao das Madeiras. Ele nao autoriza carga real.

## Escopo

- Empresa: Barao das Madeiras.
- `hub_company_id`: `ca5a72d0-55af-4367-bb99-255b2c43c580`.
- `import_batch_id`: `BM-MADEIRAS-INITIAL-2026-06-PREVIEW-V1`.
- `lot_code`: `LOTE-INICIAL-TESTE-MADEIRAS-2026-06`.
- Categoria operacional: `BRUTO`.
- Unidades canonicas: `pc` e `un`.
- Estoque inicial planejado: 10 pecas por item.

## Fora Do Escopo

- DOF, lotes DOF, itens DOF e arquivos DOF.
- Cumaru e Angelim.
- Deck madeira/beneficiado.
- Beneficiados.
- `DIMENSION_PENDING` e `REVIEW_REQUIRED`.
- `product_dimension_balances`.
- Producao dimensional e logistica dimensional.
- Barao dos Moveis.
- Orcamento, Aparelhado e `planing_surcharge_percent`.

## Executor

Arquivo: `scripts/madeiras/execute-stock-import-controlled.ts`.

O modo padrao e dry-run. A execucao real permanece bloqueada ate existir caminho transacional aprovado.

Trava vigente:

- `EXECUTION_DISABLED_UNTIL_TRANSACTIONAL_PATH=true` no executor.
- Enquanto essa trava existir, `--execute` deve terminar em falha de seguranca antes de qualquer escrita.

Quando houver caminho transacional aprovado, a execucao real ainda exigira:

```bash
CONFIRM_IMPORT_BATCH=BM-MADEIRAS-INITIAL-2026-06-PREVIEW-V1 \
CONFIRM_COMPANY_ID=ca5a72d0-55af-4367-bb99-255b2c43c580 \
CONFIRM_OPERATOR=<operador> \
node <runner-ts> scripts/madeiras/execute-stock-import-controlled.ts --execute
```

Substituir `<runner-ts>` pelo runner TypeScript aprovado no ambiente operacional. Nao executar `--execute` sem GO explicito do Guto.

### Piloto De 1 Item

Antes dos 151 itens, e obrigatorio rodar piloto de exatamente 1 item.

Opcoes suportadas pelo executor:

```bash
node <runner-ts> scripts/madeiras/execute-stock-import-controlled.ts --pilot-source-row <source_row>
node <runner-ts> scripts/madeiras/execute-stock-import-controlled.ts --pilot-sku <sku>
```

Regras:

- Sem `--execute`, o piloto roda somente dry-run.
- O filtro de piloto deve retornar exatamente 1 item; 0 ou mais de 1 aborta.
- Mesmo no futuro, piloto real deve manter `--execute`, `CONFIRM_IMPORT_BATCH`, `CONFIRM_COMPANY_ID` e `CONFIRM_OPERATOR`.
- No estado atual, piloto real tambem esta bloqueado por ausencia de caminho transacional.

## Preflights Obrigatorios

- `GO_TECNICO_NON_DOF_LOAD` vigente no relatorio read-only.
- Hash aprovado do preview.
- 151 linhas de stock plan para o batch.
- Tenant fixo em todas as linhas.
- Zero duplicidade de SKU no plano.
- Zero SKU existente no banco.
- Ausencia de DOF, Cumaru, Angelim, Deck madeira/beneficiado, `DIMENSION_PENDING` e `REVIEW_REQUIRED`.
- Acessorios Deck podem entrar somente como `produto_comum_insumo`, `dof_required=false`, `is_wood=false`, unidade `un` e sem status bloqueado.
- `BRUTO` resolvido no tenant.
- `pc` e `un` resolvidos em `core.units`.
- `information_schema` lido para `catalog_items`, `catalog_item_categories`, `catalog_item_units`, `stock_movements` e `categories`.
- Contrato vivo das colunas compativel com o plano.

## Tabelas Futuras

O executor futuro pode escrever somente:

- `mod_stock.catalog_items`
- `mod_stock.catalog_item_categories`
- `mod_stock.catalog_item_units`
- `mod_stock.stock_movements`

Nao deve escrever em `product_dimension_balances`, tabelas DOF, Moveis, orcamento ou regras comerciais.

## Relatorios

O dry-run gera:

- `docs/imports/reports/madeiras_non_dof_import_preflight.json`
- `docs/imports/reports/madeiras_non_dof_import_plan.json`
- `docs/imports/reports/madeiras_non_dof_import_created_ids.json`
- `docs/imports/reports/madeiras_non_dof_import_summary.md`

Em dry-run, `created_ids` fica vazio. Em execucao real futura, `created_ids` deve ser o artefato obrigatorio para rollback.

Protecao de `created_ids`:

- Dry-run nunca pode sobrescrever `madeiras_non_dof_import_created_ids.json` se ele ja contiver IDs reais.
- Se o arquivo principal ja contiver IDs, dry-run escreve em `madeiras_non_dof_import_created_ids.dry-run.json`.
- Em falha parcial futura durante execucao real, IDs ja capturados devem ser preservados em `madeiras_non_dof_import_created_ids.partial-failure.json`.
- Nunca recriar `created_ids` vazio depois de falha parcial.

## Rollback

Arquivo: `scripts/madeiras/rollback-stock-import-controlled.ts`.

O rollback tambem e dry-run por padrao. Rollback real permanece bloqueado ate venda/orcamento/vinculos externos estarem mapeados e validados.

Trava vigente:

- `ROLLBACK_EXECUTION_DISABLED_UNTIL_EXTERNAL_DEPENDENCIES_MAPPED=true` no rollback.
- Enquanto essa trava existir, rollback com `--execute` deve terminar em falha de seguranca antes de qualquer delete.

Quando houver mapa externo aprovado, rollback real ainda exigira `--execute` e as mesmas variaveis de confirmacao.

Ordem de reversao:

1. `stock_movements`
2. `catalog_item_units`
3. `catalog_item_categories`
4. `catalog_items`

O rollback deve usar somente IDs registrados em `madeiras_non_dof_import_created_ids.json`.

Abortar rollback se houver:

- `created_ids` ausente ou vazio;
- movimento posterior nao registrado em `created_ids`;
- vinculo em `catalog_item_categories` alem dos criados;
- vinculo em `catalog_item_units` alem dos criados;
- uso em venda/orcamento;
- vinculo externo nao previsto;
- divergencia de tenant;
- ausencia de mapa seguro para venda/orcamento.

Nunca remover `BRUTO`, `pc`, `un`, DOF, Moveis, orcamento, Aparelhado ou Deck madeira/beneficiado.

## Sequencia Recomendada

1. Rodar validador read-only vivo.
2. Rodar executor em dry-run.
3. Revisar preflight, plano, summary e created_ids vazio.
4. QA revisa os artefatos.
5. QA valida que `--execute` esta bloqueado enquanto nao houver caminho transacional.
6. Rodar piloto de 1 item em dry-run com `--pilot-source-row` ou `--pilot-sku`.
7. Definir caminho transacional aprovado: SQL transacional revisavel, RPC transacional ou equivalente.
8. Mapear dependencias externas para rollback real, incluindo venda/orcamento.
9. Guto autoriza explicitamente, se aplicavel.
10. Executar piloto real de 1 item somente apos remover as travas com aprovacao.
11. Validar pos-carga.
12. Decidir continuidade ou rollback.

Ainda nao ha GO para carga real.
