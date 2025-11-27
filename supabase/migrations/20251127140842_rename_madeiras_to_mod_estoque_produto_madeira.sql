-- ============================================================================
-- RENOMEAÇÃO DA TABELA madeiras PARA mod_estoque_produto_madeira
-- Padronização do nome da tabela seguindo o padrão do módulo de estoque
-- ============================================================================

-- Renomear a tabela
ALTER TABLE public.madeiras RENAME TO mod_estoque_produto_madeira;

-- Renomear índices
ALTER INDEX IF EXISTS idx_madeiras_company RENAME TO idx_mod_estoque_produto_madeira_company;
ALTER INDEX IF EXISTS idx_madeiras_nome_popular RENAME TO idx_mod_estoque_produto_madeira_nome_popular;
ALTER INDEX IF EXISTS idx_madeiras_is_nacional RENAME TO idx_mod_estoque_produto_madeira_is_nacional;

-- Renomear constraint única
ALTER TABLE public.mod_estoque_produto_madeira 
  RENAME CONSTRAINT madeiras_unique_per_company TO mod_estoque_produto_madeira_unique_per_company;

-- Renomear foreign key constraint
ALTER TABLE public.mod_estoque_produto_madeira
  RENAME CONSTRAINT madeiras_hub_company_id_fkey TO mod_estoque_produto_madeira_hub_company_id_fkey;

-- Renomear função do trigger
ALTER FUNCTION public.update_madeiras_updated_at() RENAME TO update_mod_estoque_produto_madeira_updated_at;

-- Remover e recriar trigger com novo nome
DROP TRIGGER IF EXISTS trg_madeiras_updated_at ON public.mod_estoque_produto_madeira;
DROP TRIGGER IF EXISTS trg_mod_estoque_produto_madeira_updated_at ON public.mod_estoque_produto_madeira;

CREATE TRIGGER trg_mod_estoque_produto_madeira_updated_at
  BEFORE UPDATE ON public.mod_estoque_produto_madeira
  FOR EACH ROW
  EXECUTE FUNCTION public.update_mod_estoque_produto_madeira_updated_at();

-- Renomear políticas RLS
ALTER POLICY IF EXISTS "madeiras_select_own_company" ON public.mod_estoque_produto_madeira 
  RENAME TO "mod_estoque_produto_madeira_select_own_company";

ALTER POLICY IF EXISTS "madeiras_manage_own_company" ON public.mod_estoque_produto_madeira 
  RENAME TO "mod_estoque_produto_madeira_manage_own_company";

-- Atualizar comentários
COMMENT ON TABLE public.mod_estoque_produto_madeira IS 'Módulo Estoque > Produto Madeira - Cadastro de madeiras com identificação de origem nacional';
COMMENT ON COLUMN public.mod_estoque_produto_madeira.nome_popular IS 'Nome popular da madeira (ex: Cumaru, Cedrinho, Eucalipto)';
COMMENT ON COLUMN public.mod_estoque_produto_madeira.nome_cientifico IS 'Nome científico da espécie de madeira';
COMMENT ON COLUMN public.mod_estoque_produto_madeira.is_nacional IS 'Indica se a madeira é nacional (true) ou importada (false)';

