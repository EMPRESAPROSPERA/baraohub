-- Adicionar novos status e campos às production_orders
ALTER TABLE production_orders 
ADD COLUMN IF NOT EXISTS quote_id uuid REFERENCES quotes(id),
ADD COLUMN IF NOT EXISTS issue_notes text,
ADD COLUMN IF NOT EXISTS assigned_operator uuid REFERENCES core_profiles(user_id);

-- Criar tabela de histórico de produção
CREATE TABLE IF NOT EXISTS production_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  production_order_id uuid NOT NULL REFERENCES production_orders(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id),
  previous_status text,
  new_status text NOT NULL,
  changed_by uuid REFERENCES core_profiles(user_id),
  notes text,
  created_at timestamp with time zone DEFAULT now()
);

-- Criar tabela de controle de qualidade
CREATE TABLE IF NOT EXISTS quality_control (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  production_order_id uuid NOT NULL REFERENCES production_orders(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id),
  inspector_id uuid REFERENCES core_profiles(user_id),
  status text NOT NULL DEFAULT 'pending', -- pending, approved, rejected
  inspection_notes text,
  issues_found text,
  resolution_notes text,
  inspected_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE production_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE quality_control ENABLE ROW LEVEL SECURITY;

-- RLS Policies for production_history
CREATE POLICY "Users can view production_history from their company"
  ON production_history FOR SELECT
  USING (company_id IN (
    SELECT company_id FROM profiles WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert production_history for their company"
  ON production_history FOR INSERT
  WITH CHECK (company_id IN (
    SELECT company_id FROM profiles WHERE user_id = auth.uid()
  ));

-- RLS Policies for quality_control
CREATE POLICY "Users can access quality_control from their company"
  ON quality_control FOR ALL
  USING (company_id IN (
    SELECT company_id FROM profiles WHERE user_id = auth.uid()
  ));

-- Trigger para registrar histórico automaticamente
CREATE OR REPLACE FUNCTION log_production_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status) THEN
    INSERT INTO production_history (
      production_order_id,
      company_id,
      previous_status,
      new_status,
      changed_by
    ) VALUES (
      NEW.id,
      NEW.company_id,
      OLD.status,
      NEW.status,
      auth.uid()
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER production_status_history_trigger
  AFTER UPDATE ON production_orders
  FOR EACH ROW
  EXECUTE FUNCTION log_production_status_change();

-- Trigger para criar entrega automaticamente quando aprovado em qualidade
CREATE OR REPLACE FUNCTION create_delivery_after_quality_approval()
RETURNS TRIGGER AS $$
DECLARE
  v_production_order production_orders%ROWTYPE;
  v_order orders%ROWTYPE;
BEGIN
  IF (NEW.status = 'approved' AND OLD.status != 'approved') THEN
    -- Buscar informações da ordem de produção
    SELECT * INTO v_production_order
    FROM production_orders
    WHERE id = NEW.production_order_id;
    
    -- Buscar informações do pedido se existir
    IF v_production_order.order_id IS NOT NULL THEN
      SELECT * INTO v_order
      FROM orders
      WHERE id = v_production_order.order_id;
      
      -- Criar entrega automaticamente
      INSERT INTO deliveries (
        company_id,
        order_id,
        status,
        delivery_address,
        notes,
        scheduled_date
      ) VALUES (
        v_production_order.company_id,
        v_production_order.order_id,
        'scheduled',
        COALESCE(v_order.delivery_address, 'Endereço não informado'),
        'Entrega criada automaticamente após aprovação no controle de qualidade. Produto: ' || v_production_order.product_name || ' - Quantidade: ' || v_production_order.quantity,
        CURRENT_DATE + INTERVAL '2 days'
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER quality_approval_delivery_trigger
  AFTER UPDATE ON quality_control
  FOR EACH ROW
  EXECUTE FUNCTION create_delivery_after_quality_approval();