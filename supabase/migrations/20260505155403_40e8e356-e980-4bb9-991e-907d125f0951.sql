UPDATE mod_crm.mod_crm_quote_items
SET product_name = COALESCE(NULLIF(product_sku, ''), 'Produto sem nome')
WHERE COALESCE(product_name, '') = '';