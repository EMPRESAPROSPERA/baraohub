-- ============================================================================
-- TRIGGER: Sincronizar company_id a partir de hub_company_id
-- Tabela: mod_estoque_produto_categoria
-- 
-- Objetivo: Preencher automaticamente company_id quando apenas hub_company_id
-- é fornecido, mantendo compatibilidade com código legado
-- ============================================================================

-- Função para sincronizar company_id com hub_company_id
CREATE OR REPLACE FUNCTION sync_company_id_from_hub_company_id_categoria()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Se hub_company_id foi fornecido mas company_id não foi, usar o mesmo valor
  IF NEW.hub_company_id IS NOT NULL AND NEW.company_id IS NULL THEN
    NEW.company_id := NEW.hub_company_id;
  END IF;
  
  -- Se hub_company_id foi atualizado, sincronizar company_id também
  IF TG_OP = 'UPDATE' AND NEW.hub_company_id IS NOT NULL AND 
     (OLD.hub_company_id IS DISTINCT FROM NEW.hub_company_id OR OLD.company_id IS NULL) THEN
    NEW.company_id := NEW.hub_company_id;
  END IF;
  
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION sync_company_id_from_hub_company_id_categoria IS 'Sincroniza company_id automaticamente a partir de hub_company_id na tabela mod_estoque_produto_categoria. Mantém compatibilidade com código legado que espera company_id, permitindo que código novo use apenas hub_company_id.';

-- Criar trigger BEFORE INSERT OR UPDATE
DROP TRIGGER IF EXISTS trigger_sync_company_id_categoria ON mod_estoque_produto_categoria;
CREATE TRIGGER trigger_sync_company_id_categoria
  BEFORE INSERT OR UPDATE ON mod_estoque_produto_categoria
  FOR EACH ROW
  EXECUTE FUNCTION sync_company_id_from_hub_company_id_categoria();

-- Verificar se o trigger foi criado
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'trigger_sync_company_id_categoria'
  ) THEN
    RAISE NOTICE '✅ Trigger criado com sucesso: trigger_sync_company_id_categoria';
  ELSE
    RAISE EXCEPTION '❌ Erro: Trigger não foi criado';
  END IF;
END $$;

