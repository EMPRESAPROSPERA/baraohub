-- ==========================================
-- CORREÇÃO: Fluxo Produção → Logística
-- Adiciona hub_company_id em deliveries e corrige trigger
-- Data: 2025-01-31
-- 
-- INSTRUÇÕES:
-- 1. Abra a ferramenta de Migrations do Lovable
-- 2. Cole este SQL completo na migration
-- 3. Execute a migration
-- ==========================================

-- 1. Adicionar coluna hub_company_id em deliveries
ALTER TABLE deliveries 
ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES companies(id);

-- 2. Popular hub_company_id com dados existentes (usar company_id como base)
UPDATE deliveries 
SET hub_company_id = company_id 
WHERE hub_company_id IS NULL;

-- 3. Criar índice para performance nas queries de Logística
CREATE INDEX IF NOT EXISTS idx_deliveries_hub_company_id 
ON deliveries(hub_company_id);

-- 4. Atualizar trigger para criar entregas com hub_company_id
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

    -- Validar se production_order existe
    IF v_production_order.id IS NULL THEN
      RAISE WARNING '⚠️ Ordem de produção não encontrada: %', NEW.production_order_id;
      RETURN NEW;
    END IF;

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
      
      -- Criar entrega com hub_company_id
      INSERT INTO deliveries (
        hub_company_id,  -- ✅ CAMPO PRINCIPAL PARA FILTRO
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
        v_production_order.hub_company_id,  -- ✅ USA hub_company_id DA ORDEM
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
      
      RAISE NOTICE '✅ Entrega criada para ordem de produção: % (hub_company_id: %)', 
        NEW.production_order_id, 
        v_production_order.hub_company_id;
    ELSE
      RAISE NOTICE '⚠️ Entrega já existe para ordem de produção: %', NEW.production_order_id;
    END IF;
    
  END IF;
  
  RETURN NEW;
END;
$function$;

-- 5. Garantir que o trigger existe e está ativo
DROP TRIGGER IF EXISTS quality_approval_delivery_trigger ON quality_control;
CREATE TRIGGER quality_approval_delivery_trigger
  AFTER INSERT OR UPDATE ON quality_control
  FOR EACH ROW
  EXECUTE FUNCTION create_delivery_after_quality_approval();

-- 6. Verificar/atualizar RLS policies de deliveries
-- Remover policy antiga que só usa company_id (se existir)
DROP POLICY IF EXISTS "Users can access data from their company" ON deliveries;

-- Criar policy que aceita filtro por hub_company_id
CREATE POLICY "Users can view deliveries from their company"
  ON deliveries
  FOR SELECT
  TO authenticated
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM core_user_companies 
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert deliveries for their company"
  ON deliveries
  FOR INSERT
  TO authenticated
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM core_user_companies 
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update deliveries from their company"
  ON deliveries
  FOR UPDATE
  TO authenticated
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM core_user_companies 
      WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM core_user_companies 
      WHERE user_id = auth.uid()
    )
  );

-- Comentários para documentação
COMMENT ON COLUMN deliveries.hub_company_id IS 'ID da empresa (chave principal para filtros de multi-empresa)';
COMMENT ON FUNCTION create_delivery_after_quality_approval IS 'Cria entrega automaticamente após aprovação no controle de qualidade, usando hub_company_id para consistência com frontend';

-- Log de sucesso
DO $$
BEGIN
  RAISE NOTICE '✅ Migration aplicada com sucesso: deliveries.hub_company_id criado e trigger atualizado';
END $$;
