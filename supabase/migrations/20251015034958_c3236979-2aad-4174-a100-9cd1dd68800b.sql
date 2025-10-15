-- Permite order_id NULL em deliveries (necessário para ordens de produção sem pedido vinculado)
ALTER TABLE deliveries 
ALTER COLUMN order_id DROP NOT NULL;

-- Recria trigger corrigido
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
        'scheduled',
        'Endereço a ser definido',
        'Entrega criada após aprovação no controle de qualidade. Produto: ' || v_production_order.product_name || ' - Quantidade: ' || v_production_order.quantity || ' - ID OP: ' || NEW.production_order_id,
        CURRENT_DATE + INTERVAL '2 days'
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

-- Backfill: cria entregas para aprovações já existentes sem entrega
INSERT INTO deliveries (company_id, order_id, status, delivery_address, notes, scheduled_date)
SELECT 
  po.company_id,
  po.order_id,
  'scheduled',
  'Endereço a ser definido',
  'Entrega criada após aprovação no controle de qualidade. Produto: ' || po.product_name || ' - Quantidade: ' || po.quantity || ' - ID OP: ' || qc.production_order_id,
  CURRENT_DATE + INTERVAL '2 days'
FROM quality_control qc
JOIN production_orders po ON po.id = qc.production_order_id
WHERE qc.status = 'approved'
  AND NOT EXISTS (
    SELECT 1 FROM deliveries d
    WHERE d.company_id = po.company_id
      AND (
        (po.order_id IS NOT NULL AND d.order_id = po.order_id)
        OR (po.order_id IS NULL AND d.notes LIKE '%' || qc.production_order_id::text || '%')
      )
  );