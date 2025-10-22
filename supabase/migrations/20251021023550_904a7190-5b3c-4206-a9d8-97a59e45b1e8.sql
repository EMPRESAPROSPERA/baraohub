-- Criar tabela de histórico de ações da ordem de serviço
CREATE TABLE IF NOT EXISTS production_order_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  production_order_id UUID NOT NULL REFERENCES production_orders(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES companies(id),
  action_type TEXT NOT NULL,
  action_description TEXT NOT NULL,
  action_details JSONB,
  performed_by UUID REFERENCES auth.users(id),
  performed_by_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Índices para performance
CREATE INDEX idx_production_order_history_order ON production_order_history(production_order_id);
CREATE INDEX idx_production_order_history_company ON production_order_history(company_id);
CREATE INDEX idx_production_order_history_created ON production_order_history(created_at DESC);

-- RLS
ALTER TABLE production_order_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view history from their company"
  ON production_order_history
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert history for their company"
  ON production_order_history
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE user_id = auth.uid()
    )
  );

-- Função para registrar ação no histórico
CREATE OR REPLACE FUNCTION log_production_order_action(
  p_production_order_id UUID,
  p_action_type TEXT,
  p_action_description TEXT,
  p_action_details JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_company_id UUID;
  v_user_name TEXT;
  v_history_id UUID;
BEGIN
  -- Buscar company_id da ordem
  SELECT company_id INTO v_company_id
  FROM production_orders
  WHERE id = p_production_order_id;

  -- Buscar nome do usuário
  SELECT name INTO v_user_name
  FROM profiles
  WHERE user_id = auth.uid()
  LIMIT 1;

  -- Inserir registro de histórico
  INSERT INTO production_order_history (
    production_order_id,
    company_id,
    action_type,
    action_description,
    action_details,
    performed_by,
    performed_by_name
  ) VALUES (
    p_production_order_id,
    v_company_id,
    p_action_type,
    p_action_description,
    p_action_details,
    auth.uid(),
    COALESCE(v_user_name, 'Sistema')
  )
  RETURNING id INTO v_history_id;

  RETURN v_history_id;
END;
$$;

-- Trigger para registrar mudanças de status
CREATE OR REPLACE FUNCTION log_production_status_change_to_history()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_action_desc TEXT;
  v_details JSONB;
BEGIN
  -- Detectar tipo de mudança
  IF (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status) THEN
    v_action_desc := 'Status alterado de "' || OLD.status || '" para "' || NEW.status || '"';
    v_details := jsonb_build_object(
      'old_status', OLD.status,
      'new_status', NEW.status
    );
    
    PERFORM log_production_order_action(
      NEW.id,
      'status_change',
      v_action_desc,
      v_details
    );
  END IF;

  -- Detectar início de produção
  IF (TG_OP = 'UPDATE' AND OLD.production_started_at IS NULL AND NEW.production_started_at IS NOT NULL) THEN
    PERFORM log_production_order_action(
      NEW.id,
      'production_started',
      'Produção iniciada',
      jsonb_build_object('started_at', NEW.production_started_at)
    );
  END IF;

  -- Detectar pausa de produção
  IF (TG_OP = 'UPDATE' AND OLD.production_paused_at IS NULL AND NEW.production_paused_at IS NOT NULL) THEN
    PERFORM log_production_order_action(
      NEW.id,
      'production_paused',
      'Produção pausada',
      jsonb_build_object('paused_at', NEW.production_paused_at)
    );
  END IF;

  -- Detectar retomada de produção
  IF (TG_OP = 'UPDATE' AND OLD.production_paused_at IS NOT NULL AND NEW.production_paused_at IS NULL 
      AND NEW.production_finished_at IS NULL) THEN
    PERFORM log_production_order_action(
      NEW.id,
      'production_resumed',
      'Produção retomada',
      jsonb_build_object('resumed_at', now())
    );
  END IF;

  -- Detectar finalização de produção
  IF (TG_OP = 'UPDATE' AND OLD.production_finished_at IS NULL AND NEW.production_finished_at IS NOT NULL) THEN
    PERFORM log_production_order_action(
      NEW.id,
      'production_finished',
      'Produção finalizada',
      jsonb_build_object('finished_at', NEW.production_finished_at)
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Criar trigger para mudanças na ordem de produção
DROP TRIGGER IF EXISTS production_order_history_trigger ON production_orders;
CREATE TRIGGER production_order_history_trigger
  AFTER UPDATE ON production_orders
  FOR EACH ROW
  EXECUTE FUNCTION log_production_status_change_to_history();

-- Trigger para registrar conclusão de etapas
CREATE OR REPLACE FUNCTION log_step_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Registrar conclusão de etapa
  IF (TG_OP = 'UPDATE' AND OLD.is_completed = false AND NEW.is_completed = true) THEN
    PERFORM log_production_order_action(
      NEW.production_order_id,
      'step_completed',
      'Etapa "' || NEW.step_name || '" concluída',
      jsonb_build_object(
        'step_id', NEW.id,
        'step_name', NEW.step_name,
        'completed_at', NEW.completed_at
      )
    );
  END IF;

  -- Registrar reabertura de etapa
  IF (TG_OP = 'UPDATE' AND OLD.is_completed = true AND NEW.is_completed = false) THEN
    PERFORM log_production_order_action(
      NEW.production_order_id,
      'step_reopened',
      'Etapa "' || NEW.step_name || '" reaberta',
      jsonb_build_object(
        'step_id', NEW.id,
        'step_name', NEW.step_name
      )
    );
  END IF;

  -- Registrar adição de observação do vendedor
  IF (TG_OP = 'UPDATE' AND (OLD.vendor_observation IS NULL OR OLD.vendor_observation = '') 
      AND NEW.vendor_observation IS NOT NULL AND NEW.vendor_observation != '') THEN
    PERFORM log_production_order_action(
      NEW.production_order_id,
      'vendor_observation_added',
      'Observação do vendedor adicionada na etapa "' || NEW.step_name || '"',
      jsonb_build_object(
        'step_name', NEW.step_name,
        'observation', NEW.vendor_observation
      )
    );
  END IF;

  -- Registrar adição de observação do executor
  IF (TG_OP = 'UPDATE' AND (OLD.executor_observation IS NULL OR OLD.executor_observation = '') 
      AND NEW.executor_observation IS NOT NULL AND NEW.executor_observation != '') THEN
    PERFORM log_production_order_action(
      NEW.production_order_id,
      'executor_observation_added',
      'Observação do executor adicionada na etapa "' || NEW.step_name || '"',
      jsonb_build_object(
        'step_name', NEW.step_name,
        'observation', NEW.executor_observation
      )
    );
  END IF;

  -- Registrar criação de nova etapa
  IF (TG_OP = 'INSERT') THEN
    PERFORM log_production_order_action(
      NEW.production_order_id,
      'step_created',
      'Nova etapa "' || NEW.step_name || '" criada',
      jsonb_build_object(
        'step_name', NEW.step_name,
        'step_description', NEW.step_description
      )
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Criar trigger para etapas
DROP TRIGGER IF EXISTS production_step_history_trigger ON production_order_steps;
CREATE TRIGGER production_step_history_trigger
  AFTER INSERT OR UPDATE ON production_order_steps
  FOR EACH ROW
  EXECUTE FUNCTION log_step_completion();

-- Trigger para registrar pausas com motivo
CREATE OR REPLACE FUNCTION log_production_pause_reason()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    PERFORM log_production_order_action(
      NEW.production_order_id,
      'production_paused_reason',
      'Produção pausada - Motivo: ' || NEW.pause_reason,
      jsonb_build_object(
        'pause_reason', NEW.pause_reason,
        'paused_at', NEW.paused_at
      )
    );
  END IF;

  -- Registrar retomada com duração
  IF (TG_OP = 'UPDATE' AND OLD.resumed_at IS NULL AND NEW.resumed_at IS NOT NULL) THEN
    PERFORM log_production_order_action(
      NEW.production_order_id,
      'production_resumed_detail',
      'Produção retomada após ' || NEW.pause_duration_minutes || ' minutos',
      jsonb_build_object(
        'pause_reason', NEW.pause_reason,
        'duration_minutes', NEW.pause_duration_minutes,
        'paused_at', NEW.paused_at,
        'resumed_at', NEW.resumed_at
      )
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Criar trigger para pausas
DROP TRIGGER IF EXISTS production_pause_history_trigger ON production_pauses;
CREATE TRIGGER production_pause_history_trigger
  AFTER INSERT OR UPDATE ON production_pauses
  FOR EACH ROW
  EXECUTE FUNCTION log_production_pause_reason();