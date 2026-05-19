CREATE OR REPLACE VIEW public.vw_mod_production_orders_moveis AS
WITH item_agg AS (
    SELECT 
        oi.production_order_id,
        (array_agg(oi.product_name ORDER BY oi.created_at))[1] AS item_name,
        sum(oi.quantity) AS item_quantity,
        count(*) AS item_count
    FROM mod_production.order_items oi
    GROUP BY oi.production_order_id
),
next_step AS (
    SELECT DISTINCT ON (os.production_order_id)
        os.production_order_id,
        os.step_name AS current_step_name,
        os.step_order AS current_step_order
    FROM mod_production.order_steps os
    WHERE os.is_completed = false
    ORDER BY os.production_order_id, os.step_order ASC
)
SELECT 
    o.id,
    o.hub_company_id,
    o.status,
    o.crm_quote_id,
    o.expected_finish_date,
    COALESCE(o.payment_terms, q.payment_terms) AS payment_terms,
    o.created_at,
    COALESCE(q.quote_number, 'OS-' || SUBSTRING(o.id::text FROM 1 FOR 8)) AS quote_number,
    COALESCE(c.name, 'Cliente não identificado') AS customer_name,
    COALESCE(c.phone, 'Não informado') AS customer_phone,
    COALESCE(c.full_address, 'Não informado') AS customer_full_address,
    ia.item_name AS item_principal,
    ia.item_quantity AS quantidade_total,
    ia.item_count,
    ns.current_step_name,
    ns.current_step_order,
    NULLIF(TRIM(CONCAT_WS(' ', p.first_name, p.last_name)), '') AS salesperson_name
FROM 
    mod_production.orders o
LEFT JOIN 
    mod_crm.mod_crm_quotes q ON q.id = o.crm_quote_id
LEFT JOIN 
    vw_mod_crm_customers c ON c.id = COALESCE(o.mod_customer_id, o.customer_id)
LEFT JOIN 
    item_agg ia ON ia.production_order_id = o.id
LEFT JOIN 
    next_step ns ON ns.production_order_id = o.id
LEFT JOIN 
    public.vw_core_profiles p ON p.user_id = COALESCE(o.salesperson_end_user_id, q.salesperson_end_user_id)
WHERE 
    o.is_archived = false OR o.is_archived IS NULL;