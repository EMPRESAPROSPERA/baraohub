-- Adicionar campos de DOF na tabela products
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS dof_number TEXT,
ADD COLUMN IF NOT EXISTS dof_color_tag TEXT;

-- Criar índice para buscas por DOF
CREATE INDEX IF NOT EXISTS idx_products_dof ON products(dof_number, dof_color_tag);

-- Adicionar comentários
COMMENT ON COLUMN products.dof_number IS 'Número do DOF de origem da peça';
COMMENT ON COLUMN products.dof_color_tag IS 'Cor da etiqueta do DOF de origem';