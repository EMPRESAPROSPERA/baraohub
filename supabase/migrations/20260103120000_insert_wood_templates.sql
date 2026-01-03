-- Migration to insert default Wood templates
-- Company ID: f7e8d9c0-1234-5678-9abc-def012345678

INSERT INTO mod_comercial_pdf_templates (hub_company_id, name, description, content, is_active)
VALUES 
(
    'f7e8d9c0-1234-5678-9abc-def012345678',
    'Pedido Padrão - Madeireira',
    'Template padrão para Pedidos de Venda (Estilo Tabela Clássico)',
    '{
    "name": "Pedido Padrão - Madeireira",
    "unit": "mm",
    "pageSize": "a4",
    "pages": [{
        "pageSize": "a4",
        "elements": [
            {
                "id": "header_box",
                "type": "rect",
                "x": 10,
                "y": 10,
                "width": 190,
                "height": 35,
                "stroke": "#000000",
                "strokeWidth": 0.5
            },
            {
                "id": "logo_section",
                "type": "image",
                "x": 12,
                "y": 12,
                "width": 30,
                "height": 30,
                "src": "{{logo_url}}"
            },
            {
                "id": "logo_divider",
                "type": "line",
                "x": 45,
                "y": 10,
                "width": 0,
                "height": 35,
                "stroke": "#000000",
                "strokeWidth": 0.5
            },
            {
                "id": "company_name",
                "type": "text",
                "content": "BARAO DAS MADEIRAS LTDA",
                "x": 50,
                "y": 15,
                "fontSize": 14,
                "fontStyle": "bold"
            },
            {
                "id": "company_address",
                "type": "text",
                "content": "ENDERECO DO CLIENTE\\n(15) 3233-2934 / (15) 99856-4609\\nObrigado pela Preferencia; Volte Sempre",
                "x": 50,
                "y": 22,
                "fontSize": 9
            },
            {
                "id": "info_divider",
                "type": "line",
                "x": 140,
                "y": 10,
                "width": 0,
                "height": 35,
                "stroke": "#000000",
                "strokeWidth": 0.5
            },
            {
                "id": "order_number",
                "type": "text",
                "content": "PEDIDO Nº {{order_number}}",
                "x": 145,
                "y": 15,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "issue_date_label",
                "type": "text",
                "content": "EMITIDO EM:",
                "x": 145,
                "y": 22,
                "fontSize": 9
            },
            {
                "id": "issue_date",
                "type": "text",
                "content": "{{created_at}}",
                "x": 145,
                "y": 27,
                "fontSize": 9
            },
            {
                "id": "customer_name",
                "type": "text",
                "content": "NOME: {{customer.name}}",
                "x": 10,
                "y": 55,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "customer_phone",
                "type": "text",
                "content": "FONE: {{customer.phone}}",
                "x": 110,
                "y": 55,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "customer_address",
                "type": "text",
                "content": "ENDEREÇO: {{customer.address}}",
                "x": 10,
                "y": 62,
                "fontSize": 10,
                "fontStyle": "bold"
            },
             {
                "id": "customer_cep",
                "type": "text",
                "content": "CEP: {{customer.zip_code}}", 
                "x": 110,
                "y": 62,
                "fontSize": 10,
                "fontStyle": "bold"
            },
             {
                "id": "customer_city",
                "type": "text",
                "content": "CIDADE: {{customer.city}}",
                "x": 110,
                "y": 69,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "header_divider",
                "type": "line",
                "x": 10,
                "y": 75,
                "width": 190,
                "height": 0,
                "stroke": "#000000",
                "strokeWidth": 0.5
            },
            {
                "id": "seller_info",
                "type": "text",
                "content": "VENDEDOR(A): {{seller_name}}",
                "x": 100,
                "y": 82,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "items_table",
                "type": "table",
                "x": 10,
                "y": 90,
                "width": 190,
                "cols": [
                    { "label": "CÓDIGO", "width": 25 },
                    { "label": "DESCRIÇÃO DO PRODUTO", "width": 85 },
                    { "label": "QUANT.", "width": 20 },
                    { "label": "UNITÁRIO", "width": 30 },
                    { "label": "TOTAL", "width": 30 }
                ],
                "tableData": {
                    "dataKey": "items",
                    "columns": ["product_code", "product_name", "quantity", "price", "total_price"]
                }
            },
            {
                "id": "total_products",
                "type": "text",
                "content": "TOTAL DOS PRODUTOS: R$ {{total_amount}}",
                "x": 120,
                "y": 200,
                "fontSize": 10,
                "fontStyle": "bold",
                "textAlign": "right",
                "width": 80
            },
             {
                "id": "total_order",
                "type": "text",
                "content": "TOTAL DO PEDIDO: R$ {{total_amount}}",
                "x": 120,
                "y": 206,
                "fontSize": 10,
                "fontStyle": "bold",
                "textAlign": "right",
                "width": 80
            },
            {
                "id": "payment_label",
                "type": "text",
                "content": "FORMA DE PAGAMENTO",
                "x": 10,
                "y": 220,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "payment_info",
                "type": "text",
                "content": "{{payment_method}} ........................ R$ {{total_amount}}",
                "x": 10,
                "y": 226,
                "fontSize": 10
            },
            {
                "id": "sig_seller_line",
                "type": "line",
                "x": 10,
                "y": 260,
                "width": 80,
                "height": 0,
                "stroke": "#000000",
                "strokeWidth": 0.5
            },
            {
                "id": "sig_seller_text",
                "type": "text",
                "content": "ASSINATURA DO VENDEDOR",
                "x": 10,
                "y": 262,
                "width": 80,
                "textAlign": "center",
                "fontSize": 8
            },
            {
                "id": "sig_client_line",
                "type": "line",
                "x": 110,
                "y": 260,
                "width": 80,
                "height": 0,
                "stroke": "#000000",
                "strokeWidth": 0.5
            },
             {
                "id": "sig_client_text",
                "type": "text",
                "content": "ASSINATURA DO CLIENTE",
                "x": 110,
                "y": 262,
                "width": 80,
                "textAlign": "center",
                "fontSize": 8
            },
             {
                "id": "fiscal_note",
                "type": "text",
                "content": "(*) DOCUMENTO SEM VALOR FISCAL",
                "x": 10,
                "y": 280,
                "width": 190,
                "textAlign": "center",
                "fontSize": 8
            }
        ]
    }]
    }'::jsonb,
    true
),
(
    'f7e8d9c0-1234-5678-9abc-def012345678',
    'Orçamento Padrão - Madeireira',
    'Template padrão para Proposta Comercial',
    '{
    "name": "Orçamento Padrão - Madeireira",
    "unit": "mm",
    "pageSize": "a4",
    "pages": [{
        "pageSize": "a4",
        "elements": [
            {
                "id": "logo",
                "type": "image",
                "x": 10,
                "y": 10,
                "width": 40,
                "height": 30,
                "src": "{{logo_url}}"
            },
            {
                "id": "company_details",
                "type": "text",
                "content": "AV COMENDADOR PEREIRA INACIO, 2240\\nJARDIM VERGUEIRO, SOROCABA\\n(15) 3233-2934\\n(15) 99856-4609\\nbarao.dasmadeiras@outlook.com.br",
                "x": 80,
                "y": 10,
                "fontSize": 9,
                "textAlign": "right",
                "width": 120
            },
             {
                "id": "divider_1",
                "type": "line",
                "x": 10,
                "y": 45,
                "width": 190,
                "height": 0,
                "stroke": "#000000",
                "strokeWidth": 0.5
            },
            {
                "id": "title",
                "type": "text",
                "content": "PROPOSTA COMERCIAL",
                "x": 10,
                "y": 48,
                "width": 190,
                "textAlign": "center",
                "fontSize": 14,
                "fontStyle": "bold"
            },
             {
                "id": "divider_2",
                "type": "line",
                "x": 10,
                "y": 55,
                "width": 190,
                "height": 0,
                "stroke": "#000000",
                "strokeWidth": 0.5
            },
            {
                "id": "quote_info_left",
                "type": "text",
                "content": "Cotação: {{order_number}}\\nCliente: {{customer.name}}",
                "x": 10,
                "y": 60,
                "fontSize": 10
            },
             {
                "id": "quote_info_right",
                "type": "text",
                "content": "Emissão: {{created_at}}\\nCNPJ/CPF: {{customer.document}}",
                "x": 120,
                "y": 60,
                "fontSize": 10,
                "textAlign": "right",
                "width": 80
            },
            {
                "id": "contact_info",
                "type": "text",
                "content": "A/C: {{customer.contact_name}}\\nTelefone: {{customer.phone}}",
                "x": 10,
                "y": 75,
                "fontSize": 10
            },
            {
                "id": "items_table",
                "type": "table",
                "x": 10,
                "y": 90,
                "width": 190,
                "cols": [
                    { "label": "ITEM", "width": 15 },
                    { "label": "CÓDIGO", "width": 25 },
                    { "label": "DESCRIÇÃO", "width": 90 },
                    { "label": "QUANT", "width": 20 },
                    { "label": "VALOR", "width": 20 },
                    { "label": "TOTAL", "width": 20 }
                ],
                "tableData": {
                    "dataKey": "items",
                    "columns": ["index", "product_code", "product_name", "quantity", "price", "total_price"]
                }
            },
            {
                "id": "total_label",
                "type": "text",
                "content": "***TOTAL***",
                "x": 150,
                "y": 180,
                "fontSize": 10,
                "fontStyle": "bold",
                "textAlign": "right",
                "width": 50
            },
             {
                "id": "total_value",
                "type": "text",
                "content": "R$ {{total_amount}}",
                "x": 150,
                "y": 185,
                "fontSize": 14,
                "fontStyle": "bold",
                "textAlign": "right",
                "width": 50
            },
            {
                "id": "conditions_title",
                "type": "text",
                "content": "Condições Comerciais",
                "x": 10,
                "y": 200,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "conditions_divider",
                "type": "line",
                "x": 10,
                "y": 205,
                "width": 190,
                "height": 0,
                "stroke": "#000000",
                "strokeWidth": 0.5
            },
            {
                "id": "conditions_text",
                "type": "text",
                "content": "Pagamento: {{payment_method}}\\nValidade da cotação: {{valid_until}}",
                "x": 10,
                "y": 208,
                "fontSize": 10
            },
            {
                "id": "obs_title",
                "type": "text",
                "content": "Observações",
                "x": 10,
                "y": 225,
                "fontSize": 10,
                "fontStyle": "bold"
            },
             {
                "id": "obs_divider",
                "type": "line",
                "x": 10,
                "y": 230,
                "width": 190,
                "height": 0,
                "stroke": "#000000",
                "strokeWidth": 0.5
            },
            {
                "id": "obs_text",
                "type: "text",
                "content": "{{notes}}",
                "x": 10,
                "y": 233,
                "fontSize": 10
            },
            {
                "id": "signature",
                "type": "text",
                "content": "Atenciosamente,\\n\\n{{seller_name}}\\nDepartamento de Vendas",
                "x": 10,
                "y": 260,
                "fontSize": 10
            }
        ]
    }]
    }'::jsonb,
    true
);
