
## Causa-raiz (auditada)

Ao excluir um lote em `mod_erp_stock_dof_lotes`, o Postgres bloqueia com `23503` por causa de FKs legadas com `ON DELETE NO ACTION`:

1. `public.legacy_mod_erp_stock_dof_cargas.dof_lote_id` → `mod_erp_stock_dof_lotes(id)` (NO ACTION) — esta é a que aparece no erro. A tabela ainda guarda os 4 registros de carga dos DOFs ativos (DOF-Teste, 99876, 2911, 564738).
2. `public.mod_erp_stock_dof_files.dof_lote_id` → `mod_erp_stock_dof_lotes(id)` (NO ACTION) — 12 arquivos vinculados.
3. `public.mod_erp_stock_dof_saidas.dof_carga_id` → `legacy_mod_erp_stock_dof_cargas(id)` (NO ACTION) — bloqueia exclusão da carga legada se houver saída.

A view `vw_mod_stock_dof_items` (usada pelo hook como `TABLES.DOF_CARGAS_ERP`) lê do legado, mas é uma view simples sem `INSTEAD OF DELETE`, então `.delete()` no frontend nunca remove as linhas legadas. Por isso a tentativa anterior de “reverter estoque” no hook não resolve o erro: o lote continua tendo filhos legados.

A nova tabela canônica `mod_stock.dof_items` está vazia, e o cadastro novo (`useCreateDofLote`) também grava em `legacy_mod_erp_stock_dof_cargas` via a mesma view, então o legado continuará recebendo dados.

## Correção (escopo: apenas Madeiras / DOF)

Migração SQL única que torna o `DELETE` do lote propagar limpeza pelas tabelas dependentes legadas, sem afetar nada do nicho Móveis.

```sql
-- 1. legacy_mod_erp_stock_dof_cargas: trocar FK para CASCADE
ALTER TABLE public.legacy_mod_erp_stock_dof_cargas
  DROP CONSTRAINT IF EXISTS mod_erp_stock_dof_cargas_dof_lote_id_fkey;

ALTER TABLE public.legacy_mod_erp_stock_dof_cargas
  ADD CONSTRAINT mod_erp_stock_dof_cargas_dof_lote_id_fkey
  FOREIGN KEY (dof_lote_id)
  REFERENCES public.mod_erp_stock_dof_lotes(id)
  ON DELETE CASCADE;

-- 2. mod_erp_stock_dof_files: idem (CASCADE)
ALTER TABLE public.mod_erp_stock_dof_files
  DROP CONSTRAINT IF EXISTS mod_erp_stock_dof_files_dof_lote_id_fkey;

ALTER TABLE public.mod_erp_stock_dof_files
  ADD CONSTRAINT mod_erp_stock_dof_files_dof_lote_id_fkey
  FOREIGN KEY (dof_lote_id)
  REFERENCES public.mod_erp_stock_dof_lotes(id)
  ON DELETE CASCADE;

-- 3. mod_erp_stock_dof_saidas: SET NULL (preserva histórico de saída)
ALTER TABLE public.mod_erp_stock_dof_saidas
  DROP CONSTRAINT IF EXISTS mod_erp_stock_dof_saidas_dof_carga_id_fkey;

ALTER TABLE public.mod_erp_stock_dof_saidas
  ADD CONSTRAINT mod_erp_stock_dof_saidas_dof_carga_id_fkey
  FOREIGN KEY (dof_carga_id)
  REFERENCES public.legacy_mod_erp_stock_dof_cargas(id)
  ON DELETE SET NULL;
```

As FKs já existentes em CASCADE/SET NULL (mod_crm_quote_items, mod_logistics.deliveries, mod_production.orders, mod_stock.stock_movements) continuam funcionando como hoje.

## Ajuste no frontend

`src/modules/operacional/estoque/nicho/madereira/hooks/useDeleteDofLote.ts`:
- Manter a reversão de saldo de estoque atual (passos 1 e 2 do hook continuam úteis para repor `stock_quantity` e `product_dimension_balances`).
- Após esses passos, deixar o `DELETE` no `TABLES.DOF_LOTES` rodar — agora a CASCADE limpa cargas e arquivos legados automaticamente.
- Remover o comentário antigo que afirmava que cargas/arquivos eram apagados em CASCADE “de antes” e atualizar para refletir as novas constraints.

Nenhuma alteração nos hooks de listagem (`useDofLotes`, `useDofLote`) — eles já estão funcionando após o fix anterior.

## Verificação pós-deploy

1. Tentar excluir o DOF "DOF-Teste" na tela `/produtos/estoque/dof`.
2. Conferir no banco que o lote, suas cargas em `legacy_mod_erp_stock_dof_cargas` e os arquivos em `mod_erp_stock_dof_files` foram removidos.
3. Verificar que `mod_crm_quote_items.dof_lote_id` ficou `NULL` (se houver vínculo) e que `mod_stock.stock_movements` mantém histórico com `dof_carga_id = NULL`.

## Risco / impacto

- Escopo cirúrgico no nicho Madeiras (DOF). Não toca em código, dados ou tabelas de Móveis.
- Operação é reversível (basta recriar as constraints como `NO ACTION`).
- Não há triggers nas tabelas afetadas que precisem ser recriados.
