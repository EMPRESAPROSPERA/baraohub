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
- `RPC_EXECUTION_DISABLED_UNTIL_QA_GO=true` no executor.
- Enquanto essa trava existir, `--execute` deve terminar em falha de seguranca antes de qualquer escrita.
- O caminho antigo sequencial via Supabase client nao e caminho operacional e deve permanecer desabilitado.
- O caminho futuro de escrita real deve chamar somente a RPC transacional `mod_stock.import_non_dof_pilot_item_controlled`.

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
- No estado atual, piloto real tambem esta bloqueado por `EXECUTION_DISABLED_UNTIL_TRANSACTIONAL_PATH` e `RPC_EXECUTION_DISABLED_UNTIL_QA_GO`.
- Dry-run de piloto gera relatorios separados com prefixo `madeiras_non_dof_pilot_*` e nao sobrescreve a evidencia do plano completo.

### RPC Transacional Versionada

Migration versionada: `supabase/migrations/20260614_import_non_dof_pilot_item_controlled_rpc.sql`.

Proposta de arquitetura superada/preservada para auditoria: `docs/imports/proposals/madeiras_non_dof_pilot_rpc_proposal.sql`.

Status:

- A migration existe para revisao, mas ainda nao foi aplicada.
- A RPC ainda nao foi criada no banco operacional por este gate.
- Nao executar a proposta diretamente no banco.
- Nao aplicar a migration sem gate separado, revisao Architect, revisao QA e GO explicito do Guto.

Nome:

```text
mod_stock.import_non_dof_pilot_item_controlled(p_payload jsonb)
```

Contrato do payload:

- `import_batch_id`: `BM-MADEIRAS-INITIAL-2026-06-PREVIEW-V1`.
- `hub_company_id`: `ca5a72d0-55af-4367-bb99-255b2c43c580`.
- `lot_code`: `LOTE-INICIAL-TESTE-MADEIRAS-2026-06`.
- `operator`: operador confirmado.
- `source_row` e `sku`: identificadores do unico item piloto.
- `catalog_item`: campos planejados para `mod_stock.catalog_items`.
- `category_link`: categoria `BRUTO` resolvida.
- `unit_link`: unidade `pc` ou `un`.
- `stock_movement`: movimento `entrada` com `quantity=10`, `dof_carga_id=null`, `order_reference=import_batch_id` e `reason` com `source_row` e `lot_code`.

Politica de permissoes:

- A funcao usa `SECURITY DEFINER` com `set search_path = pg_catalog`.
- Todas as tabelas usadas pela funcao devem estar qualificadas com schema.
- `EXECUTE` deve ser revogado de `public`, `anon` e `authenticated`.
- `EXECUTE` deve ser concedido somente a `service_role` ou role operacional minima aprovada.
- O executor operacional deve rodar somente em contexto server-side controlado, nunca em browser.

Regras da RPC versionada:

- A funcao deve validar novamente todos os guards dentro do banco.
- A funcao deve rejeitar payload nulo, payload que nao seja objeto JSON e payload com multiplos itens.
- A funcao deve exigir `operator`.
- A funcao deve validar `hub_company_id`, `import_batch_id`, `lot_code`, `source_row`, `sku`, SKU inexistente, categoria `BRUTO`, unidade `pc`/`un`, `dof_required=false`, `dof_carga_id=null`, `quantity=10`, `movement_type=entrada`, `order_reference=import_batch_id`, `reason`, tenant dos objetos e `sale_price=cost_price`.
- A funcao deve escrever exatamente em `catalog_items`, `catalog_item_categories`, `catalog_item_units` e `stock_movements`.
- A funcao nao deve escrever em DOF, Moveis, orcamento, pedidos, `product_dimension_balances` ou regras comerciais.
- A funcao deve retornar JSON com os IDs criados para compor `created_ids`.
- Qualquer falha deve levantar exception, revertendo toda a transacao.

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

Dry-run de piloto gera artefatos separados:

- `docs/imports/reports/madeiras_non_dof_pilot_import_preflight.json`
- `docs/imports/reports/madeiras_non_dof_pilot_import_plan.json`
- `docs/imports/reports/madeiras_non_dof_pilot_rpc_payload.json`
- `docs/imports/reports/madeiras_non_dof_pilot_import_created_ids.json`
- `docs/imports/reports/madeiras_non_dof_pilot_import_summary.md`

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
- O rollback real do piloto tambem permanece bloqueado ate mapear vendas, orcamentos, pedidos e vinculos externos.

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
7. Revisar a proposta de RPC transacional.
8. Revisar a migration versionada da RPC, sem aplicar.
9. Confirmar que o executor usa apenas o caminho futuro `executePilotRpc` e que o caminho sequencial segue desabilitado.
10. Architect revisa este gate.
11. QA revisa este gate.
12. Em gate separado, aplicar a migration controladamente, se aprovado.
13. Rodar dry-run vivo do piloto e validar payload da RPC contra a funcao aplicada.
14. Mapear dependencias externas para rollback real, incluindo vendas, orcamentos, pedidos e vinculos externos.
15. Guto autoriza explicitamente, se aplicavel.
16. Remover travas somente em PR/gate aprovado.
17. Executar piloto real de 1 item somente apos remover as travas com aprovacao.
18. Validar pos-carga.
19. Decidir continuidade ou rollback.

Ainda nao ha GO para piloto real.
Ainda nao ha GO para carga real.
