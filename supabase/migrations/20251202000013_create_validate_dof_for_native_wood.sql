-- ============================================================================
-- CRIAR VALIDAÇÃO DOF OBRIGATÓRIO PARA MADEIRAS NATIVAS
-- Produtos de madeira nativa (tipo_origem = 'nativa') requerem DOF
-- ============================================================================

BEGIN;

-- ============================================================================
-- FUNÇÃO: validate_dof_for_native_wood
-- ============================================================================

CREATE OR REPLACE FUNCTION validate_dof_for_native_wood()
RETURNS TRIGGER 
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_tipo_origem TEXT;
BEGIN
  -- Verificar apenas se madeira_id está presente
  IF NEW.madeira_id IS NOT NULL THEN
    -- Buscar tipo_origem da madeira
    SELECT tipo_origem INTO v_tipo_origem
    FROM mod_estoque_produto_madeira
    WHERE id = NEW.madeira_id;
    
    -- Se for madeira nativa e não tem DOF, bloquear
    -- Nota: Esta validação só será aplicada em INSERT/UPDATE
    -- Para permitir criação de produtos sem DOF inicialmente,
    -- apenas alertar ao invés de bloquear
    IF v_tipo_origem = 'nativa' AND NEW.dof_lote_id IS NULL THEN
      -- Comentar linha abaixo para apenas alertar (RAISE NOTICE)
      -- ou manter para bloquear (RAISE EXCEPTION)
      RAISE WARNING 'Produto de madeira nativa (%) deveria ter DOF vinculado.', NEW.name
        USING HINT = 'Vincule um DOF ao produto através do campo dof_lote_id';
      
      -- Para bloquear, usar EXCEPTION:
      -- RAISE EXCEPTION 'Produtos de madeira nativa (tipo_origem=nativa) requerem vinculação com DOF (dof_lote_id)'
      --   USING HINT = 'Vincule um DOF ao cadastrar este produto ou atualize o campo dof_lote_id';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- ============================================================================
-- TRIGGER: trg_validate_dof_native_wood
-- ============================================================================

DROP TRIGGER IF EXISTS trg_validate_dof_native_wood ON public.mod_estoque_produto;

CREATE TRIGGER trg_validate_dof_native_wood
  BEFORE INSERT OR UPDATE ON public.mod_estoque_produto
  FOR EACH ROW
  EXECUTE FUNCTION validate_dof_for_native_wood();

-- ============================================================================
-- COMENTÁRIOS
-- ============================================================================

COMMENT ON FUNCTION validate_dof_for_native_wood() IS 
  'Valida que produtos de madeira nativa tenham DOF vinculado.
   Atualmente configurado para apenas alertar (WARNING).
   Para bloquear criação/atualização, modificar RAISE WARNING para RAISE EXCEPTION.';

COMMIT;


