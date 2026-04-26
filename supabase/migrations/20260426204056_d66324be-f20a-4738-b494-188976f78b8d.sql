-- Fix DOF lote deletion: convert legacy NO ACTION FKs to CASCADE/SET NULL
-- so deleting mod_erp_stock_dof_lotes propagates cleanup to legacy children.

-- 1. legacy_mod_erp_stock_dof_cargas -> CASCADE
ALTER TABLE public.legacy_mod_erp_stock_dof_cargas
  DROP CONSTRAINT IF EXISTS mod_erp_stock_dof_cargas_dof_lote_id_fkey;

ALTER TABLE public.legacy_mod_erp_stock_dof_cargas
  ADD CONSTRAINT mod_erp_stock_dof_cargas_dof_lote_id_fkey
  FOREIGN KEY (dof_lote_id)
  REFERENCES public.mod_erp_stock_dof_lotes(id)
  ON DELETE CASCADE;

-- 2. mod_erp_stock_dof_files -> CASCADE
ALTER TABLE public.mod_erp_stock_dof_files
  DROP CONSTRAINT IF EXISTS mod_erp_stock_dof_files_dof_lote_id_fkey;

ALTER TABLE public.mod_erp_stock_dof_files
  ADD CONSTRAINT mod_erp_stock_dof_files_dof_lote_id_fkey
  FOREIGN KEY (dof_lote_id)
  REFERENCES public.mod_erp_stock_dof_lotes(id)
  ON DELETE CASCADE;

-- 3. mod_erp_stock_dof_saidas.dof_carga_id -> SET NULL (preserva histórico)
ALTER TABLE public.mod_erp_stock_dof_saidas
  DROP CONSTRAINT IF EXISTS mod_erp_stock_dof_saidas_dof_carga_id_fkey;

ALTER TABLE public.mod_erp_stock_dof_saidas
  ADD CONSTRAINT mod_erp_stock_dof_saidas_dof_carga_id_fkey
  FOREIGN KEY (dof_carga_id)
  REFERENCES public.legacy_mod_erp_stock_dof_cargas(id)
  ON DELETE SET NULL;