-- Corrige trigger para criar entregas mesmo sem order_id
CREATE OR REPLACE FUNCTION public.create_delivery_after_quality_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_production_order production_orders%ROWTYPE;
BEGIN
  IF (NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved')) THEN
    -- Buscar informações da ordem de produção
    SELECT * INTO v_production_order
    FROM production_orders
    WHERE id = NEW.production_order_id;
    
    -- Verificar se já existe uma entrega para esta ordem de produção
    IF NOT EXISTS (
      SELECT 1 FROM deliveries 
      WHERE notes LIKE '%' || NEW.production_order_id::text || '%'
    ) THEN
      -- Criar entrega automaticamente (mesmo sem order_id)
      INSERT INTO deliveries (
        company_id,
        order_id,
        status,
        delivery_address,
        notes,
        scheduled_date
      ) VALUES (
        v_production_order.company_id,
        v_production_order.order_id, -- Pode ser NULL
        'scheduled',
        'Endereço a ser definido',
        'Entrega criada após aprovação no controle de qualidade.
Produto: ' || v_production_order.product_name || '
Quantidade: ' || v_production_order.quantity || '
ID Ordem Produção: ' || NEW.production_order_id,
        CURRENT_DATE + INTERVAL '2 days'
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;