-- Adiciona customer_id em production_orders, quality_control e deliveries para manter referência ao cliente
ALTER TABLE production_orders ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES customers(id);
ALTER TABLE quality_control ADD COLUMN IF NOT EXISTS customer_id UUID;
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES customers(id);

-- Adiciona payment_terms em production_orders e deliveries
ALTER TABLE production_orders ADD COLUMN IF NOT EXISTS payment_terms TEXT;
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS payment_terms TEXT;

-- Atualiza trigger para propagar customer_id e payment_terms
CREATE OR REPLACE FUNCTION public.create_delivery_after_quality_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_production_order production_orders%ROWTYPE;
  v_quote quotes%ROWTYPE;
BEGIN
  IF (NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved')) THEN
    SELECT * INTO v_production_order
    FROM production_orders
    WHERE id = NEW.production_order_id;

    -- Buscar dados do orçamento se existir
    IF v_production_order.quote_id IS NOT NULL THEN
      SELECT * INTO v_quote
      FROM quotes
      WHERE id = v_production_order.quote_id;
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM deliveries d
      WHERE (v_production_order.order_id IS NOT NULL AND d.order_id = v_production_order.order_id)
         OR (v_production_order.order_id IS NULL AND d.notes LIKE '%' || NEW.production_order_id::text || '%')
    ) THEN
      INSERT INTO deliveries (
        company_id,
        order_id,
        customer_id,
        payment_terms,
        status,
        delivery_address,
        customer_phone,
        notes,
        scheduled_date
      ) VALUES (
        v_production_order.company_id,
        v_production_order.order_id,
        v_production_order.customer_id,
        v_production_order.payment_terms,
        'pending',
        COALESCE(v_quote.customer_name, 'Endereço a ser definido'),
        v_quote.customer_phone,
        'Produto: ' || v_production_order.product_name || ' - Quantidade: ' || v_production_order.quantity || ' - ID OP: ' || NEW.production_order_id,
        NULL
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

COMMENT ON COLUMN production_orders.customer_id IS 'Referência ao cliente do orçamento';
COMMENT ON COLUMN production_orders.payment_terms IS 'Condições de pagamento definidas no orçamento';
COMMENT ON COLUMN deliveries.customer_id IS 'Referência ao cliente';
COMMENT ON COLUMN deliveries.payment_terms IS 'Condições de pagamento do orçamento';