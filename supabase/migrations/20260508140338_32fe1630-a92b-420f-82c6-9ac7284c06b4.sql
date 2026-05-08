CREATE OR REPLACE VIEW public.vw_mod_production_orders_moveis AS 
 WITH item_agg AS (
         SELECT oi.production_order_id,
            (array_agg(oi.product_name ORDER BY oi.created_at))[1] AS item_name,
            sum(oi.quantity) AS item_quantity,
            count(*) AS item_count
           FROM mod_production.order_items oi
          GROUP BY oi.production_order_id
        ), next_step AS (
         SELECT DISTINCT ON (order_steps.production_order_id) order_steps.production_order_id,
            order_steps.step_name AS current_step_name,
            order_steps.step_order AS current_step_order
           FROM mod_production.order_steps
          WHERE order_steps.is_completed = false
          ORDER BY order_steps.production_order_id, order_steps.step_order
        )
 SELECT o.id,
    o.hub_company_id,
    o.status,
    o.crm_quote_id,
    o.expected_finish_date,
    o.payment_terms,
    o.created_at,
    COALESCE(q.quote_number, q.order_number, 'OS-'::text || SUBSTRING(o.id::text FROM 1 FOR 8)) AS quote_number,
    COALESCE(c.name, 'Cliente não identificado'::text) AS customer_name,
    COALESCE(c.phone, 'Não informado'::text) AS customer_phone,
    COALESCE(c.full_address, 'Não informado'::text) AS customer_full_address,
    ia.item_name AS item_principal,
    ia.item_quantity AS quantidade_total,
    ia.item_count,
    ns.current_step_name,
    ns.current_step_order
   FROM mod_production.orders o
     LEFT JOIN mod_crm.mod_crm_quotes q ON q.id = o.crm_quote_id
     LEFT JOIN vw_mod_crm_customers c ON c.id = COALESCE(o.mod_customer_id, o.customer_id)
     LEFT JOIN item_agg ia ON ia.production_order_id = o.id
     LEFT JOIN next_step ns ON ns.production_order_id = o.id
   WHERE o.is_archived = false OR o.is_archived IS NULL;