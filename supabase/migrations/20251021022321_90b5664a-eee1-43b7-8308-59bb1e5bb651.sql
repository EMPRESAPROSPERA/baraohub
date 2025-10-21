-- Criar tabela para etapas de execução da OS
CREATE TABLE IF NOT EXISTS production_order_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  production_order_id UUID NOT NULL REFERENCES production_orders(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES companies(id),
  step_name TEXT NOT NULL,
  step_description TEXT,
  vendor_observation TEXT,
  executor_observation TEXT,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  completed_by UUID REFERENCES auth.users(id),
  step_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Índices para performance
CREATE INDEX idx_production_order_steps_order ON production_order_steps(production_order_id);
CREATE INDEX idx_production_order_steps_company ON production_order_steps(company_id);

-- RLS
ALTER TABLE production_order_steps ENABLE ROW LEVEL SECURITY;

-- Política: usuários podem acessar etapas da sua empresa
CREATE POLICY "Users can access steps from their company"
  ON production_order_steps
  FOR ALL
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

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_production_order_steps_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER production_order_steps_updated_at
  BEFORE UPDATE ON production_order_steps
  FOR EACH ROW
  EXECUTE FUNCTION update_production_order_steps_updated_at();

-- Inserir etapas padrão para ordens existentes
INSERT INTO production_order_steps (production_order_id, company_id, step_name, step_description, step_order)
SELECT 
  po.id,
  po.company_id,
  step.name,
  step.description,
  step.order_num
FROM production_orders po
CROSS JOIN (
  VALUES 
    ('Aparelhar', 'Aplainar e esquadrejar a madeira', 1),
    ('Bitolar', 'Cortar nas medidas especificadas', 2),
    ('Lixar', 'Lixamento fino e acabamento', 3),
    ('Bolear', 'Arredondar bordas e cantos', 4),
    ('Furar', 'Fazer furos conforme projeto', 5),
    ('Entalhar', 'Criar entalhes e encaixes', 6),
    ('Vernizar/Pintar', 'Acabamento final', 7),
    ('Montar', 'Montagem final do produto', 8)
) AS step(name, description, order_num)
WHERE NOT EXISTS (
  SELECT 1 FROM production_order_steps 
  WHERE production_order_id = po.id
);