-- ============================================================================
-- AUDITORIA E PADRONIZAÇÃO DE TODAS AS TABELAS DE ESTOQUE E DOF
-- Garantir que todas as tabelas sigam o padrão modular
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. AUDITAR E PADRONIZAR mod_estoque_produto
-- ============================================================================

-- Garantir que hub_company_id existe e é NOT NULL
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_estoque_produto' 
    AND column_name = 'hub_company_id'
  ) THEN
    ALTER TABLE public.mod_estoque_produto ADD COLUMN hub_company_id UUID;
  END IF;
END $$;

-- Garantir created_at e updated_at
ALTER TABLE public.mod_estoque_produto 
  ALTER COLUMN created_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET DEFAULT now();

-- Garantir que o trigger de updated_at existe
DROP TRIGGER IF EXISTS update_mod_estoque_produto_updated_at ON public.mod_estoque_produto;
CREATE TRIGGER update_mod_estoque_produto_updated_at
  BEFORE UPDATE ON public.mod_estoque_produto
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 2. AUDITAR E PADRONIZAR mod_estoque_produto_movimentacoes
-- ============================================================================

-- Garantir created_at e updated_at
ALTER TABLE public.mod_estoque_produto_movimentacoes 
  ALTER COLUMN created_at SET DEFAULT now();

ALTER TABLE public.mod_estoque_produto_movimentacoes 
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- Garantir que o trigger de updated_at existe
DROP TRIGGER IF EXISTS update_mod_estoque_produto_movimentacoes_updated_at 
  ON public.mod_estoque_produto_movimentacoes;

CREATE TRIGGER update_mod_estoque_produto_movimentacoes_updated_at
  BEFORE UPDATE ON public.mod_estoque_produto_movimentacoes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 3. AUDITAR E PADRONIZAR mod_estoque_produto_madeira
-- ============================================================================

-- Garantir created_at e updated_at
ALTER TABLE public.mod_estoque_produto_madeira 
  ALTER COLUMN created_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET DEFAULT now();

-- Trigger já existe, apenas garantir
DROP TRIGGER IF EXISTS trg_mod_estoque_produto_madeira_updated_at 
  ON public.mod_estoque_produto_madeira;

CREATE TRIGGER trg_mod_estoque_produto_madeira_updated_at
  BEFORE UPDATE ON public.mod_estoque_produto_madeira
  FOR EACH ROW
  EXECUTE FUNCTION public.update_mod_estoque_produto_madeira_updated_at();

-- ============================================================================
-- 4. AUDITAR E PADRONIZAR mod_estoque_produto_comprimento
-- ============================================================================

-- Garantir created_at e updated_at (já devem existir após renomeação)
ALTER TABLE public.mod_estoque_produto_comprimento 
  ALTER COLUMN created_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET DEFAULT now();

-- Trigger já foi criado na migration de renomeação

-- ============================================================================
-- 5. AUDITAR E PADRONIZAR mod_estoque_especies_catalogo
-- ============================================================================

-- Garantir created_at e updated_at
ALTER TABLE public.mod_estoque_especies_catalogo 
  ALTER COLUMN created_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET DEFAULT now();

-- Trigger já foi criado na migration de renomeação

-- ============================================================================
-- 6. AUDITAR E PADRONIZAR mod_erp_stock_dof_lotes
-- ============================================================================

-- Garantir created_at e updated_at
ALTER TABLE public.mod_erp_stock_dof_lotes 
  ALTER COLUMN created_at SET DEFAULT now();

ALTER TABLE public.mod_erp_stock_dof_lotes 
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- Criar trigger de updated_at
DROP TRIGGER IF EXISTS update_mod_erp_stock_dof_lotes_updated_at 
  ON public.mod_erp_stock_dof_lotes;

CREATE TRIGGER update_mod_erp_stock_dof_lotes_updated_at
  BEFORE UPDATE ON public.mod_erp_stock_dof_lotes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Garantir que created_by existe
ALTER TABLE public.mod_erp_stock_dof_lotes 
  ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id);

-- ============================================================================
-- 7. AUDITAR E PADRONIZAR mod_erp_stock_dof_files
-- ============================================================================

-- Adicionar created_at se não existir
ALTER TABLE public.mod_erp_stock_dof_files 
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();

-- Renomear uploaded_at para compatibilidade (manter ambos por enquanto)
ALTER TABLE public.mod_erp_stock_dof_files 
  ALTER COLUMN uploaded_at SET DEFAULT now();

-- Adicionar updated_at
ALTER TABLE public.mod_erp_stock_dof_files 
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- Criar trigger de updated_at
DROP TRIGGER IF EXISTS update_mod_erp_stock_dof_files_updated_at 
  ON public.mod_erp_stock_dof_files;

CREATE TRIGGER update_mod_erp_stock_dof_files_updated_at
  BEFORE UPDATE ON public.mod_erp_stock_dof_files
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 8. VERIFICAR RLS HABILITADO EM TODAS AS TABELAS
-- ============================================================================

ALTER TABLE public.mod_estoque_produto ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mod_estoque_produto_movimentacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mod_estoque_produto_madeira ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mod_estoque_produto_comprimento ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mod_estoque_especies_catalogo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mod_erp_stock_dof_lotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mod_erp_stock_dof_files ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 9. ADICIONAR COMENTÁRIOS DE DOCUMENTAÇÃO FALTANTES
-- ============================================================================

COMMENT ON TABLE public.mod_estoque_produto IS 
  'Módulo Estoque > Produto - Cadastro de produtos com controle de estoque';

COMMENT ON TABLE public.mod_estoque_produto_movimentacoes IS 
  'Módulo Estoque > Produto Movimentações - Histórico de entradas, saídas e ajustes de estoque';

COMMENT ON TABLE public.mod_estoque_produto_madeira IS 
  'Módulo Estoque > Produto Madeira - Cadastro de madeiras com identificação de origem';

COMMENT ON TABLE public.mod_erp_stock_dof_lotes IS 
  'Módulo ERP Stock > DOF Lotes - Cadastro de lotes DOF (Documento de Origem Florestal)';

COMMENT ON TABLE public.mod_erp_stock_dof_files IS 
  'Módulo ERP Stock > DOF Files - Arquivos anexados aos lotes DOF (DOF, Nota Fiscal, Romaneio)';

-- Comentários de colunas importantes
COMMENT ON COLUMN public.mod_estoque_produto.hub_company_id IS 
  'ID da empresa (hub) no sistema multi-tenant';

COMMENT ON COLUMN public.mod_estoque_produto_movimentacoes.hub_company_id IS 
  'ID da empresa (hub) no sistema multi-tenant';

COMMENT ON COLUMN public.mod_estoque_produto_madeira.tipo_origem IS 
  'Tipo de origem da madeira: nativa (brasileira) ou exotica (importada)';

COMMENT ON COLUMN public.mod_estoque_produto_madeira.mostrar_no_dof IS 
  'Indica se a madeira deve aparecer nas opções de cadastro de DOF';

COMMENT ON COLUMN public.mod_erp_stock_dof_lotes.dof_number IS 
  'Número único do DOF (Documento de Origem Florestal)';

COMMENT ON COLUMN public.mod_erp_stock_dof_lotes.color_tag IS 
  'Cor de identificação da carga (Vermelho, Azul, Amarelo, Verde, Laranja)';

COMMENT ON COLUMN public.mod_erp_stock_dof_lotes.status IS 
  'Status do lote: ativo, encerrado ou bloqueado';

-- ============================================================================
-- 10. CRIAR ÍNDICES DE PERFORMANCE FALTANTES
-- ============================================================================

-- Índices para mod_estoque_produto
CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_hub_company_active 
  ON public.mod_estoque_produto(hub_company_id, is_active) 
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_madeira 
  ON public.mod_estoque_produto(madeira_id) 
  WHERE madeira_id IS NOT NULL;

-- Índices para mod_estoque_produto_movimentacoes
CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_movimentacoes_product_date 
  ON public.mod_estoque_produto_movimentacoes(product_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_mod_estoque_produto_movimentacoes_type 
  ON public.mod_estoque_produto_movimentacoes(movement_type);

-- Índices para mod_erp_stock_dof_lotes
CREATE INDEX IF NOT EXISTS idx_mod_erp_stock_dof_lotes_entry_date 
  ON public.mod_erp_stock_dof_lotes(entry_date DESC);

CREATE INDEX IF NOT EXISTS idx_mod_erp_stock_dof_lotes_supplier 
  ON public.mod_erp_stock_dof_lotes(supplier_id) 
  WHERE supplier_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mod_erp_stock_dof_lotes_species 
  ON public.mod_erp_stock_dof_lotes(species_id) 
  WHERE species_id IS NOT NULL;

COMMIT;


