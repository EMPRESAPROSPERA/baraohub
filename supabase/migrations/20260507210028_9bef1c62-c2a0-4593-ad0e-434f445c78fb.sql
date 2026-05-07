-- 1. Corrigir RPC de geração de OS para Móveis
CREATE OR REPLACE FUNCTION public.generate_production_order_v2_from_quote(p_quote_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'mod_crm', 'mod_production', 'mod_finance', 'mod_stock'
AS $function$
DECLARE
  v_quote RECORD;
  v_item RECORD;
  v_order_id uuid;
  v_expected_date date;
  v_new_item_id uuid;
  v_current_stock numeric;
  v_pending boolean;
BEGIN
  -- Buscar orçamento com schema explícito
  SELECT * INTO v_quote FROM mod_crm.mod_crm_quotes WHERE id = p_quote_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Orçamento % não encontrado', p_quote_id; END IF;

  -- Definir data prevista (15 dias de fallback)
  v_expected_date := COALESCE(v_quote.delivery_forecast, (v_quote.created_at::date + INTERVAL '15 days')::date);

  -- Verificar se já existe OS para este orçamento
  SELECT id INTO v_order_id FROM mod_production.orders WHERE crm_quote_id = p_quote_id LIMIT 1;

  IF v_order_id IS NOT NULL THEN
    -- Atualizar OS existente com dados normalizados
    UPDATE mod_production.orders
    SET customer_id = v_quote.customer_id,
        mod_customer_id = v_quote.customer_id,
        expected_finish_date = COALESCE(expected_finish_date, v_expected_date),
        payment_terms = COALESCE(v_quote.payment_terms, payment_terms),
        updated_at = now()
    WHERE id = v_order_id;
  ELSE
    -- Criar nova OS com nome limpo (sem UUID no título)
    INSERT INTO mod_production.orders (
      hub_company_id, 
      product_name, 
      quantity, 
      status,
      crm_quote_id, 
      customer_id, 
      mod_customer_id,
      expected_finish_date, 
      payment_terms, 
      created_at, 
      updated_at
    ) VALUES (
      v_quote.hub_company_id,
      COALESCE(v_quote.quote_number, 'Pedido ' || substring(p_quote_id::text from 1 for 8)),
      1, 
      'aguardando',
      p_quote_id, 
      v_quote.customer_id, 
      v_quote.customer_id,
      v_expected_date, 
      v_quote.payment_terms, 
      now(), 
      now()
    ) RETURNING id INTO v_order_id;

    -- Criar itens e etapas
    FOR v_item IN
      SELECT 
        COALESCE(NULLIF(product_name,''), product_sku, 'Item sem nome') AS p_name,
        product_sku, 
        product_id, 
        quantity, 
        unit_price, 
        description
      FROM mod_crm.mod_crm_quote_items 
      WHERE quote_id = p_quote_id
    LOOP
      v_pending := false;
      
      -- Lógica simples de estoque (opcional para móveis, mas mantida por segurança)
      IF v_item.product_id IS NOT NULL THEN
        SELECT stock_quantity INTO v_current_stock FROM mod_stock.catalog_items WHERE id = v_item.product_id;
        IF v_current_stock IS NULL OR v_current_stock < COALESCE(v_item.quantity,1) THEN
          v_pending := true;
        END IF;
      END IF;

      -- Inserir item da OS
      INSERT INTO mod_production.order_items (
        production_order_id, 
        hub_company_id, 
        product_name, 
        product_sku, 
        quantity, 
        unit_price, 
        description, 
        pending_purchase, 
        status
      ) VALUES (
        v_order_id, 
        v_quote.hub_company_id, 
        v_item.p_name, 
        v_item.product_sku, 
        COALESCE(v_item.quantity, 1), 
        v_item.unit_price, 
        v_item.description::text, 
        v_pending, 
        'aguardando'
      ) RETURNING id INTO v_new_item_id;

      -- Criar as 8 etapas padrão Barão dos Móveis
      INSERT INTO mod_production.order_steps (production_order_id, order_item_id, hub_company_id, step_name, step_order, is_completed) VALUES
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Conferência do pedido', 1, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Corte', 2, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Montagem', 3, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Lixamento', 4, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Acabamento', 5, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Pintura/Verniz', 6, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Revisão', 7, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Qualidade', 8, false);
    END LOOP;
  END IF;

  RETURN v_order_id;
END;
$function$;

-- 2. Recriar View vw_mod_production_orders_moveis
DROP VIEW IF EXISTS public.vw_mod_production_orders_moveis;
CREATE VIEW public.vw_mod_production_orders_moveis AS
WITH item_agg AS (
  SELECT 
    oi.production_order_id,
    (array_agg(oi.product_name ORDER BY oi.created_at))[1] AS item_name,
    SUM(oi.quantity) AS item_quantity,
    count(*) AS item_count
  FROM mod_production.order_items oi 
  GROUP BY oi.production_order_id
),
next_step AS (
  SELECT DISTINCT ON (production_order_id)
    production_order_id, 
    step_name AS current_step_name, 
    step_order AS current_step_order
  FROM mod_production.order_steps 
  WHERE is_completed = false
  ORDER BY production_order_id, step_order ASC
)
SELECT
  o.id, 
  o.hub_company_id, 
  o.status,
  o.crm_quote_id,
  o.expected_finish_date,
  o.payment_terms,
  o.created_at,
  COALESCE(q.quote_number, q.order_number, 'OS-' || substring(o.id::text from 1 for 8)) AS quote_number,
  COALESCE(c.name, 'Cliente não identificado') AS customer_name,
  COALESCE(c.phone, 'Não informado') AS customer_phone,
  COALESCE(c.full_address, 'Não informado') AS customer_full_address,
  ia.item_name AS item_principal,
  ia.item_quantity AS quantidade_total,
  ia.item_count,
  ns.current_step_name,
  ns.current_step_order
FROM mod_production.orders o
LEFT JOIN mod_crm.mod_crm_quotes q ON q.id = o.crm_quote_id
LEFT JOIN public.vw_mod_crm_customers c ON c.id = COALESCE(o.mod_customer_id, o.customer_id)
LEFT JOIN item_agg ia ON ia.production_order_id = o.id
LEFT JOIN next_step ns ON ns.production_order_id = o.id;

GRANT SELECT ON public.vw_mod_production_orders_moveis TO authenticated, anon;
