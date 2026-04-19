-- P1: Produção MOVEIS → Logística (cirúrgico, idempotente, escopo MOVEIS apenas)

CREATE OR REPLACE FUNCTION mod_production.create_delivery_after_order_completion()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_production, mod_logistics, mod_crm
AS $$
DECLARE
  v_moveis_company_id uuid := 'f7e8d9c0-1234-5678-9abc-def012345678';
  v_delivery_address text;
  v_customer_phone text;
  v_customer_id uuid;
BEGIN
  -- Escopo cirúrgico: somente MOVEIS
  IF NEW.hub_company_id IS DISTINCT FROM v_moveis_company_id THEN
    RETURN NEW;
  END IF;

  -- Disparar somente na transição para 'finalizado'
  IF NEW.status <> 'finalizado' THEN
    RETURN NEW;
  END IF;
  IF OLD.status IS NOT NULL AND OLD.status = 'finalizado' THEN
    RETURN NEW;
  END IF;

  -- Idempotência: evitar duplicidade por order_id
  IF NEW.order_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM mod_logistics.deliveries d WHERE d.order_id = NEW.order_id
  ) THEN
    RAISE NOTICE 'P1: delivery já existe para order_id=%, skipping', NEW.order_id;
    RETURN NEW;
  END IF;

  -- Resolver cliente: prioriza mod_customer_id, fallback customer_id
  v_customer_id := COALESCE(NEW.mod_customer_id, NEW.customer_id);

  -- Buscar endereço/telefone via mod_crm.customers (best effort)
  BEGIN
    SELECT
      COALESCE(NULLIF(c.address, ''), 'Endereço a ser definido'),
      COALESCE(NULLIF(c.phone, ''), '')
    INTO v_delivery_address, v_customer_phone
    FROM mod_crm.customers c
    WHERE c.id = v_customer_id
    LIMIT 1;
  EXCEPTION WHEN OTHERS THEN
    v_delivery_address := NULL;
    v_customer_phone := NULL;
  END;

  v_delivery_address := COALESCE(v_delivery_address, 'Endereço a ser definido');
  v_customer_phone := COALESCE(v_customer_phone, '');

  -- INSERT cirúrgico no delivery
  BEGIN
    INSERT INTO mod_logistics.deliveries (
      hub_company_id,
      hub_unit_id,
      order_id,
      customer_id,
      mod_customer_id,
      payment_terms,
      delivery_address,
      customer_phone,
      status,
      notes
    ) VALUES (
      NEW.hub_company_id,
      NEW.hub_unit_id,
      NEW.order_id,
      NEW.customer_id,
      NEW.mod_customer_id,
      NEW.payment_terms,
      v_delivery_address,
      v_customer_phone,
      'scheduled',
      'Auto-gerado da OS ' || NEW.id::text || ' - Produto: ' || COALESCE(NEW.product_name, 'N/A') || ' - Qtd: ' || COALESCE(NEW.quantity::text, '0')
    );
    RAISE NOTICE 'P1: delivery criado para OS % (MOVEIS)', NEW.id;
  EXCEPTION
    WHEN unique_violation THEN
      RAISE NOTICE 'P1: delivery duplicado ignorado para OS %', NEW.id;
    WHEN OTHERS THEN
      RAISE WARNING 'P1: falha ao criar delivery para OS %: % (SQLSTATE %)', NEW.id, SQLERRM, SQLSTATE;
      -- best effort: não bloqueia a transição da OS
  END;

  RETURN NEW;
END;
$$;

-- Trigger
DROP TRIGGER IF EXISTS production_completion_delivery_trigger ON mod_production.orders;
CREATE TRIGGER production_completion_delivery_trigger
  AFTER UPDATE OF status ON mod_production.orders
  FOR EACH ROW
  EXECUTE FUNCTION mod_production.create_delivery_after_order_completion();

COMMENT ON FUNCTION mod_production.create_delivery_after_order_completion IS
  'P1 MOVEIS: cria delivery automaticamente quando OS transita para finalizado. Escopo restrito a hub_company_id MOVEIS. Idempotente.';