-- Criar tabela de histórico de funcionários
CREATE TABLE IF NOT EXISTS hr_employee_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES hr_employees(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES core_hub_companies(id),
  
  -- Tipo de entrada no histórico
  entry_type TEXT NOT NULL CHECK (entry_type IN (
    'advertencia', 
    'atraso', 
    'falta', 
    'premiacao', 
    'promocao', 
    'ferias', 
    'afastamento', 
    'treinamento', 
    'avaliacao', 
    'observacao'
  )),
  
  -- Dados da entrada
  title TEXT NOT NULL,
  description TEXT,
  severity TEXT CHECK (severity IN ('baixa', 'media', 'alta', 'critica')),
  
  -- Datas
  event_date DATE NOT NULL DEFAULT CURRENT_DATE,
  
  -- Anexos e evidências
  attachments JSONB DEFAULT '[]'::jsonb,
  
  -- Metadados
  metadata JSONB DEFAULT '{}'::jsonb,
  
  -- Rastreamento
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_hr_employee_history_employee_id ON hr_employee_history(employee_id);
CREATE INDEX IF NOT EXISTS idx_hr_employee_history_company_id ON hr_employee_history(company_id);
CREATE INDEX IF NOT EXISTS idx_hr_employee_history_entry_type ON hr_employee_history(entry_type);
CREATE INDEX IF NOT EXISTS idx_hr_employee_history_event_date ON hr_employee_history(event_date);

-- RLS Policies
ALTER TABLE hr_employee_history ENABLE ROW LEVEL SECURITY;

-- Usuários podem ver histórico de funcionários da sua empresa
CREATE POLICY "Users can view employee history from their company"
  ON hr_employee_history FOR SELECT
  USING (
    company_id IN (
      SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
    )
  );

-- Gerentes e admins podem inserir histórico
CREATE POLICY "Managers can insert employee history"
  ON hr_employee_history FOR INSERT
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
    )
    AND (
      core_is_superadmin() 
      OR is_admin()
      OR is_manager_user()
    )
  );

-- Gerentes e admins podem atualizar histórico
CREATE POLICY "Managers can update employee history"
  ON hr_employee_history FOR UPDATE
  USING (
    company_id IN (
      SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
    )
    AND (
      core_is_superadmin() 
      OR is_admin()
      OR is_manager_user()
    )
  );

-- Apenas admins e superadmins podem deletar histórico
CREATE POLICY "Admins can delete employee history"
  ON hr_employee_history FOR DELETE
  USING (
    company_id IN (
      SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
    )
    AND (
      core_is_superadmin() 
      OR is_admin()
    )
  );

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_hr_employee_history_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_hr_employee_history_updated_at
  BEFORE UPDATE ON hr_employee_history
  FOR EACH ROW
  EXECUTE FUNCTION update_hr_employee_history_updated_at();

-- Comentários
COMMENT ON TABLE hr_employee_history IS 'Histórico completo de eventos e ocorrências de funcionários';
COMMENT ON COLUMN hr_employee_history.entry_type IS 'Tipo de entrada: advertencia, atraso, falta, premiacao, promocao, ferias, afastamento, treinamento, avaliacao, observacao';
COMMENT ON COLUMN hr_employee_history.severity IS 'Gravidade do evento: baixa, media, alta, critica';
COMMENT ON COLUMN hr_employee_history.attachments IS 'Array de URLs de anexos e documentos';