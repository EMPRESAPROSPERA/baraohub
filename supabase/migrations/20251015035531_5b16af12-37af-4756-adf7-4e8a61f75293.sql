-- Atualiza trigger para criar entregas com status "pending" ao invés de "scheduled"
CREATE OR REPLACE FUNCTION public.create_delivery_after_quality_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_production_order production_orders%ROWTYPE;
BEGIN
  IF (NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved')) THEN
    SELECT * INTO v_production_order
    FROM production_orders
    WHERE id = NEW.production_order_id;

    IF NOT EXISTS (
      SELECT 1 FROM deliveries d
      WHERE (v_production_order.order_id IS NOT NULL AND d.order_id = v_production_order.order_id)
         OR (v_production_order.order_id IS NULL AND d.notes LIKE '%' || NEW.production_order_id::text || '%')
    ) THEN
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
        'pending',
        'Endereço a ser definido',
        'Produto: ' || v_production_order.product_name || ' - Quantidade: ' || v_production_order.quantity || ' - ID OP: ' || NEW.production_order_id,
        NULL
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;