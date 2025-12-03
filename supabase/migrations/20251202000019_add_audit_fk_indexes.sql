-- ============================================================================
-- MIGRATION: Adicionar Índices em Foreign Keys de Auditoria (Opcional)
-- Problema: FKs created_by/uploaded_by sem índice
-- Impacto: BAIXO - Raramente usados em JOINs
-- Decisão: Adicionar para completude, mas não crítico
-- ============================================================================

BEGIN;

-- ============================================================================
-- Índices em created_by/uploaded_by do Sistema DOF
-- ============================================================================

-- mod_erp_stock_dof_cargas.created_by
CREATE INDEX IF NOT EXISTS idx_dof_cargas_created_by 
  ON public.mod_erp_stock_dof_cargas(created_by)
  WHERE created_by IS NOT NULL;

-- mod_erp_stock_dof_files.uploaded_by
CREATE INDEX IF NOT EXISTS idx_dof_files_uploaded_by 
  ON public.mod_erp_stock_dof_files(uploaded_by)
  WHERE uploaded_by IS NOT NULL;

-- mod_erp_stock_dof_lotes.created_by
CREATE INDEX IF NOT EXISTS idx_dof_lotes_created_by 
  ON public.mod_erp_stock_dof_lotes(created_by)
  WHERE created_by IS NOT NULL;

-- mod_erp_stock_dof_saidas.created_by
CREATE INDEX IF NOT EXISTS idx_dof_saidas_created_by 
  ON public.mod_erp_stock_dof_saidas(created_by)
  WHERE created_by IS NOT NULL;

-- ============================================================================
-- Comentários
-- ============================================================================

COMMENT ON INDEX public.idx_dof_cargas_created_by IS 
  'Índice parcial em created_by para queries de auditoria (ex: buscar cargas criadas por usuário específico)';

COMMENT ON INDEX public.idx_dof_files_uploaded_by IS 
  'Índice parcial em uploaded_by para queries de auditoria';

COMMENT ON INDEX public.idx_dof_lotes_created_by IS 
  'Índice parcial em created_by para queries de auditoria';

COMMENT ON INDEX public.idx_dof_saidas_created_by IS 
  'Índice parcial em created_by para queries de auditoria';

COMMIT;

-- ============================================================================
-- RESULTADO:
-- - 4 índices parciais criados (apenas WHERE created_by IS NOT NULL)
-- - Impacto em disco: MÍNIMO (índices parciais)
-- - Performance: Melhoria em queries de auditoria
-- ============================================================================


