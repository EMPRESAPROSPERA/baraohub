-- ============================================================================
-- ADICIONAR CAMPO TIPO_ORIGEM E MOSTRAR_NO_DOF
-- Substitui is_nacional por tipo_origem (nativa/exotica) e adiciona controle DOF
-- ============================================================================

-- Adicionar campo mostrar_no_dof
ALTER TABLE public.mod_estoque_produto_madeira
  ADD COLUMN IF NOT EXISTS mostrar_no_dof BOOLEAN NOT NULL DEFAULT true;

-- Adicionar campo tipo_origem (vai substituir is_nacional)
ALTER TABLE public.mod_estoque_produto_madeira
  ADD COLUMN IF NOT EXISTS tipo_origem TEXT CHECK (tipo_origem IN ('nativa', 'exotica'));

-- Migrar dados: is_nacional = true -> tipo_origem = 'nativa', is_nacional = false -> tipo_origem = 'exotica'
UPDATE public.mod_estoque_produto_madeira
SET tipo_origem = CASE 
  WHEN is_nacional = true THEN 'nativa'
  WHEN is_nacional = false THEN 'exotica'
  ELSE 'nativa'
END
WHERE tipo_origem IS NULL;

-- Tornar tipo_origem obrigatório (após migração)
ALTER TABLE public.mod_estoque_produto_madeira
  ALTER COLUMN tipo_origem SET NOT NULL,
  ALTER COLUMN tipo_origem SET DEFAULT 'nativa';

-- Atualizar comentários
COMMENT ON COLUMN public.mod_estoque_produto_madeira.tipo_origem IS 'Tipo de origem da madeira: nativa (brasileira) ou exotica (importada)';
COMMENT ON COLUMN public.mod_estoque_produto_madeira.mostrar_no_dof IS 'Indica se a madeira deve aparecer nas opções de cadastro de DOF';

