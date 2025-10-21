-- Corrigir políticas RLS da tabela production_order_steps
-- O erro indica que a política WITH CHECK está falhando

DROP POLICY IF EXISTS "Users can access steps from their company" ON production_order_steps;

-- Criar políticas separadas para cada operação
CREATE POLICY "Users can view steps from their company"
  ON production_order_steps
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert steps for their company"
  ON production_order_steps
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update steps from their company"
  ON production_order_steps
  FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete steps from their company"
  ON production_order_steps
  FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE user_id = auth.uid()
    )
  );

-- Criar tabela de templates de etapas para reutilização
CREATE TABLE IF NOT EXISTS production_step_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  step_name TEXT NOT NULL,
  step_description TEXT,
  usage_count INTEGER DEFAULT 0,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(company_id, step_name)
);

-- Índice
CREATE INDEX idx_production_step_templates_company ON production_step_templates(company_id);

-- RLS para templates
ALTER TABLE production_step_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view step templates from their company"
  ON production_step_templates
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert step templates for their company"
  ON production_step_templates
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update step templates from their company"
  ON production_step_templates
  FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete step templates from their company"
  ON production_step_templates
  FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE user_id = auth.uid()
    )
  );

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_production_step_templates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER production_step_templates_updated_at
  BEFORE UPDATE ON production_step_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_production_step_templates_updated_at();

-- Inserir templates padrão para cada empresa
INSERT INTO production_step_templates (company_id, step_name, step_description, is_default)
SELECT DISTINCT 
  po.company_id,
  step.name,
  step.description,
  true
FROM production_orders po
CROSS JOIN (
  VALUES 
    ('Aparelhar', 'Aplainar e esquadrejar a madeira'),
    ('Bitolar', 'Cortar nas medidas especificadas'),
    ('Lixar', 'Lixamento fino e acabamento'),
    ('Bolear', 'Arredondar bordas e cantos'),
    ('Furar', 'Fazer furos conforme projeto'),
    ('Entalhar', 'Criar entalhes e encaixes'),
    ('Vernizar/Pintar', 'Acabamento final'),
    ('Montar', 'Montagem final do produto')
) AS step(name, description)
WHERE NOT EXISTS (
  SELECT 1 FROM production_step_templates 
  WHERE company_id = po.company_id AND step_name = step.name
)
ON CONFLICT (company_id, step_name) DO NOTHING;