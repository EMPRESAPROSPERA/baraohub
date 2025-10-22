-- Corrigir função que cria entrega após aprovação no controle de qualidade
-- Problema: quando production_order não tem quote_id, v_quote fica NULL
-- e v_quote.customer_name retorna NULL ao invés de usar o COALESCE

CREATE OR REPLACE FUNCTION public.create_delivery_after_quality_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_production_order production_orders%ROWTYPE;
  v_quote quotes%ROWTYPE;
  v_customer customers%ROWTYPE;
  v_delivery_address TEXT;
  v_customer_phone TEXT;
BEGIN
  -- Só criar entrega quando aprovar (não quando atualizar aprovação existente)
  IF (NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved')) THEN
    
    -- Buscar dados da ordem de produção
    SELECT * INTO v_production_order
    FROM production_orders
    WHERE id = NEW.production_order_id;

    -- Buscar dados do orçamento se existir
    IF v_production_order.quote_id IS NOT NULL THEN
      SELECT * INTO v_quote
      FROM quotes
      WHERE id = v_production_order.quote_id;
    END IF;

    -- Buscar dados do cliente se existir
    IF v_production_order.customer_id IS NOT NULL THEN
      SELECT * INTO v_customer
      FROM customers
      WHERE id = v_production_order.customer_id;
    END IF;

    -- Determinar endereço de entrega (prioridade: cliente > orçamento > padrão)
    IF v_customer.address IS NOT NULL AND v_customer.address != '' THEN
      v_delivery_address := v_customer.address;
    ELSIF v_quote.customer_name IS NOT NULL AND v_quote.customer_name != '' THEN
      v_delivery_address := v_quote.customer_name;
    ELSE
      v_delivery_address := 'Endereço a ser definido';
    END IF;

    -- Determinar telefone (prioridade: cliente > orçamento > vazio)
    IF v_customer.phone IS NOT NULL AND v_customer.phone != '' THEN
      v_customer_phone := v_customer.phone;
    ELSIF v_quote.customer_phone IS NOT NULL AND v_quote.customer_phone != '' THEN
      v_customer_phone := v_quote.customer_phone;
    ELSE
      v_customer_phone := '';
    END IF;

    -- Verificar se já existe entrega para evitar duplicatas
    IF NOT EXISTS (
      SELECT 1 FROM deliveries d
      WHERE (v_production_order.order_id IS NOT NULL AND d.order_id = v_production_order.order_id)
         OR (v_production_order.order_id IS NULL AND d.notes LIKE '%' || NEW.production_order_id::text || '%')
    ) THEN
      
      -- Criar entrega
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
        v_delivery_address,
        v_customer_phone,
        'Produto: ' || v_production_order.product_name || ' - Quantidade: ' || v_production_order.quantity || ' - ID OP: ' || NEW.production_order_id,
        NULL
      );
      
      RAISE NOTICE '✅ Entrega criada para ordem de produção: %', NEW.production_order_id;
    ELSE
      RAISE NOTICE '⚠️ Entrega já existe para ordem de produção: %', NEW.production_order_id;
    END IF;
    
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Garantir que a trigger existe e está ativa
DROP TRIGGER IF EXISTS quality_approval_delivery_trigger ON quality_control;
CREATE TRIGGER quality_approval_delivery_trigger
  AFTER INSERT OR UPDATE ON quality_control
  FOR EACH ROW
  EXECUTE FUNCTION create_delivery_after_quality_approval();

-- Corrigir políticas RLS da tabela quality_control para permitir inserção via trigger
-- A trigger roda como SECURITY DEFINER, então precisa de uma política que permita
ALTER TABLE quality_control ENABLE ROW LEVEL SECURITY;

-- Política para permitir que a trigger (rodando como definer) insira/atualize
CREATE POLICY "Allow trigger operations on quality_control"
  ON quality_control
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);