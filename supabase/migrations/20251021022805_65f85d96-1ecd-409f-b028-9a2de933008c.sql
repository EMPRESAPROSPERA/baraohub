-- Adicionar campos de controle de tempo na tabela production_orders
ALTER TABLE production_orders 
ADD COLUMN IF NOT EXISTS production_started_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS production_paused_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS production_finished_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS total_pause_time_minutes INTEGER DEFAULT 0;

-- Criar tabela para motivos de pausa
CREATE TABLE IF NOT EXISTS production_pause_reasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  reason_text TEXT NOT NULL,
  is_default BOOLEAN DEFAULT false,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(company_id, reason_text)
);

-- Índice para performance
CREATE INDEX idx_production_pause_reasons_company ON production_pause_reasons(company_id);

-- RLS
ALTER TABLE production_pause_reasons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can access pause reasons from their company"
  ON production_pause_reasons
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

-- Criar tabela para histórico de pausas
CREATE TABLE IF NOT EXISTS production_pauses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  production_order_id UUID NOT NULL REFERENCES production_orders(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES companies(id),
  paused_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  resumed_at TIMESTAMP WITH TIME ZONE,
  pause_duration_minutes INTEGER,
  pause_reason TEXT NOT NULL,
  paused_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Índices
CREATE INDEX idx_production_pauses_order ON production_pauses(production_order_id);
CREATE INDEX idx_production_pauses_company ON production_pauses(company_id);

-- RLS
ALTER TABLE production_pauses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can access pauses from their company"
  ON production_pauses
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

-- Inserir motivos de pausa padrão para cada empresa
INSERT INTO production_pause_reasons (company_id, reason_text, is_default)
SELECT DISTINCT 
  po.company_id,
  reason.text,
  true
FROM production_orders po
CROSS JOIN (
  VALUES 
    ('Antecipação de outro pedido'),
    ('Falta de material'),
    ('Manutenção de equipamento'),
    ('Falta de energia'),
    ('Pausa para refeição'),
    ('Reunião'),
    ('Ajuste de projeto')
) AS reason(text)
WHERE NOT EXISTS (
  SELECT 1 FROM production_pause_reasons 
  WHERE company_id = po.company_id AND reason_text = reason.text
)
ON CONFLICT (company_id, reason_text) DO NOTHING;