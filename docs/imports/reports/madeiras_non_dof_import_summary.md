# Importacao Controlada NON_DOF - Barão das Madeiras

mode: `dry-run`
import_batch_id: `BM-MADEIRAS-INITIAL-2026-06-PREVIEW-V1`
hub_company_id: `ca5a72d0-55af-4367-bb99-255b2c43c580`
lot_code: `LOTE-INICIAL-TESTE-MADEIRAS-2026-06`

## Resultado

- Checks: 45
- Falhas: 0
- catalog_items criados: 0
- catalog_item_categories criados: 0
- catalog_item_units criados: 0
- stock_movements criados: 0

## Segurança

- Dry-run e o modo padrao.
- Execucao real exige `--execute`, `CONFIRM_IMPORT_BATCH`, `CONFIRM_COMPANY_ID`, `CONFIRM_OPERATOR` e caminho transacional aprovado.
- No estado atual, `--execute` esta bloqueado por `EXECUTION_DISABLED_UNTIL_TRANSACTIONAL_PATH` e `RPC_EXECUTION_DISABLED_UNTIL_QA_GO`.
- Dry-run nao sobrescreve `created_ids` principal se ele ja contiver IDs reais.
- Piloto dry-run usa relatorios separados e inclui preview de payload para `mod_stock.import_non_dof_pilot_item_controlled`.
- Nenhum DOF, lote DOF, product_dimension_balances, Moveis, orcamento, Aparelhado ou Deck madeira/beneficiado faz parte deste plano.
- Acessorios Deck, como Presilha Deck, so podem entrar como produto_comum_insumo NON_DOF.
