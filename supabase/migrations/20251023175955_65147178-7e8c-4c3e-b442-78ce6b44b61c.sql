-- Tabela de estoque por tamanho para produtos de madeira
CREATE TABLE wood_stock_by_length (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES companies(id),
  length NUMERIC(3,1) NOT NULL, -- 1.0 a 9.0
  quantity INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(product_id, length)
);

-- Índices para performance
CREATE INDEX idx_wood_stock_product ON wood_stock_by_length(product_id);
CREATE INDEX idx_wood_stock_company ON wood_stock_by_length(company_id);

-- RLS Policies
ALTER TABLE wood_stock_by_length ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can access wood_stock from their company"
  ON wood_stock_by_length
  FOR ALL
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can access all wood_stock"
  ON wood_stock_by_length
  FOR ALL
  USING (is_admin_user());

-- Trigger para atualizar updated_at
CREATE TRIGGER update_wood_stock_by_length_updated_at
  BEFORE UPDATE ON wood_stock_by_length
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();