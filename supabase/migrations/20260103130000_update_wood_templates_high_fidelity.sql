-- Migration to update Wood templates with high-fidelity JSON
-- Applied to both companies found earlier: f7e8d9c0... (Moveis) and ca5a72d0... (Madeiras)

UPDATE mod_comercial_pdf_templates
SET content = '{
    "name": "Pedido Padrão - Madeireira",
    "unit": "mm",
    "pageSize": "a4",
    "pages": [{
        "pageSize": "a4",
        "elements": [
            {
                "id": "header_box",
                "type": "rect",
                "x": 10.58,
                "y": 10.58,
                "width": 188.84,
                "height": 24.7,
                "stroke": "#000000",
                "strokeWidth": 1,
                "opacity": 0
            },
            {
                "id": "header_div_1",
                "type": "line",
                "x": 57.79,
                "y": 10.58,
                "width": 0,
                "height": 24.7,
                "stroke": "#000000",
                "strokeWidth": 1
            },
            {
                "id": "header_div_2",
                "type": "line",
                "x": 152.21,
                "y": 10.58,
                "width": 0,
                "height": 24.7,
                "stroke": "#000000",
                "strokeWidth": 1
            },
            {
                "id": "logo",
                "type": "image",
                "x": 27.205,
                "y": 15.93,
                "width": 14,
                "height": 14,
                "src": "{{logo_url}}"
            },
            {
                "id": "company_name",
                "type": "text",
                "content": "BARAO DAS MADEIRAS LTDA",
                "x": 57.83,
                "y": 15.58,
                "width": 94.5,
                "fontSize": 13,
                "fontStyle": "bold",
                "textAlign": "center"
            },
            {
                "id": "company_sub_1",
                "type": "text",
                "content": "ENDERECO DO CLIENTE",
                "x": 57.83,
                "y": 21.58,
                "width": 94.5,
                "fontSize": 8,
                "textAlign": "center"
            },
             {
                "id": "company_sub_2",
                "type": "text",
                "content": "(15) 3233-2934 / (15) 99856-4609",
                "x": 57.83,
                "y": 25.58,
                "width": 94.5,
                "fontSize": 8,
                "textAlign": "center"
            },
             {
                "id": "company_sub_3",
                "type": "text",
                "content": "Obrigado pela Preferencia; Volte Sempre",
                "x": 57.83,
                "y": 29.58,
                "width": 94.5,
                "fontSize": 8,
                "textAlign": "center"
            },
            {
                "id": "order_num_label",
                "type": "text",
                "content": "PEDIDO Nº {{order_number}}",
                "x": 154.21,
                "y": 15.58,
                "fontSize": 9,
                "fontStyle": "bold"
            },
            {
                "id": "emit_label",
                "type": "text",
                "content": "EMITIDO EM:",
                "x": 154.21,
                "y": 22.58,
                "fontSize": 9
            },
            {
                "id": "emit_val",
                "type": "text",
                "content": "{{created_at}}",
                "x": 154.21,
                "y": 26.58,
                "fontSize": 9
            },
            {
                "id": "cust_name",
                "type": "text",
                "content": "NOME: {{customer.name}}",
                "x": 10.58,
                "y": 45,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "cust_phone",
                "type": "text",
                "content": "FONE: {{customer.phone}}",
                "x": 105,
                "y": 45,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "cust_address",
                "type": "text",
                "content": "ENDEREÇO: {{customer.address}}",
                "x": 10.58,
                "y": 50,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "cust_cep",
                "type": "text",
                "content": "CEP: {{customer.zip_code}}",
                "x": 105,
                "y": 50,
                "fontSize": 10,
                "fontStyle": "bold"
            },
             {
                "id": "cust_hood",
                "type": "text",
                "content": "BAIRRO: {{customer.neighborhood}}",
                "x": 10.58,
                "y": 55,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "cust_city",
                "type": "text",
                "content": "CIDADE: {{customer.city}}",
                "x": 105,
                "y": 55,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "cust_div",
                "type": "line",
                "x": 10.58,
                "y": 62,
                "width": 188.84,
                "height": 0,
                "stroke": "#000000",
                "strokeWidth": 1
            },
             {
                "id": "delivery_label",
                "type": "text",
                "content": "PREVISÃO DE ENTREGA:   /   /",
                "x": 10.58,
                "y": 66,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "seller_label",
                "type": "text",
                "content": "VENDEDOR(A): {{seller_name}}",
                "x": 70.58,
                "y": 66,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "items_table",
                "type": "table",
                "x": 10.58,
                "y": 75,
                "width": 188.84,
                "cols": [
                    { "label": "CÓDIGO", "width": 28.3 },
                    { "label": "DESCRIÇÃO DO PRODUTO", "width": 84.9 },
                    { "label": "QUANT.", "width": 18.8 },
                    { "label": "UNITÁRIO", "width": 18.8 },
                    { "label": "TOTAL", "width": 18.8 },
                    { "label": "M3", "width": 18.8 }
                ],
                "tableData": {
                    "dataKey": "items",
                    "columns": ["product_code", "product_name", "quantity", "price", "total_price", "volume_m3"]
                }
            },
            {
                "id": "total_products",
                "type": "text",
                "content": "TOTAL DOS PRODUTOS: R$ {{total_amount}}",
                "x": 10.58, 
                "y": 220,
                "width": 188.84,
                "textAlign": "right",
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "total_order",
                "type": "text",
                "content": "TOTAL DO PEDIDO: R$ {{total_amount}}",
                "x": 10.58, 
                "y": 225,
                "width": 188.84,
                "textAlign": "right",
                "fontSize": 10,
                "fontStyle": "bold"
            },
             {
                "id": "total_paid",
                "type": "text",
                "content": "TOTAL PAGO: R$ {{total_amount}}",
                "x": 10.58, 
                "y": 230,
                "width": 188.84,
                "textAlign": "right",
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "payment_method",
                "type": "text",
                "content": "FORMA DE PAGAMENTO\n{{payment_method}} .............................................. R$ {{total_amount}}",
                "x": 10.58,
                "y": 245,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "sig_line_seller",
                "type": "line",
                "x": 10.58,
                "y": 270,
                "width": 84.9,
                "height": 0,
                "stroke": "#000000",
                "strokeWidth": 0.5
            },
            {
                "id": "sig_text_seller",
                "type": "text",
                "content": "ASSINATURA DO VENDEDOR",
                "x": 10.58,
                "y": 272,
                "width": 84.9,
                "textAlign": "center",
                "fontSize": 8
            },
            {
                "id": "sig_line_client",
                "type": "line",
                "x": 114.47,
                "y": 270,
                "width": 84.9,
                "height": 0,
                "stroke": "#000000",
                "strokeWidth": 0.5
            },
             {
                "id": "sig_text_client",
                "type": "text",
                "content": "ASSINATURA DO CLIENTE",
                "x": 114.47,
                "y": 272,
                "width": 84.9,
                "textAlign": "center",
                "fontSize": 8
            },
            {
                "id": "footer_note",
                "type": "text",
                "content": "(*) DOCUMENTO SEM VALOR FISCAL",
                "x": 10.58,
                "y": 285,
                "width": 188.84,
                "textAlign": "center",
                "fontSize": 9
            }
        ]
    }]
}'::jsonb
WHERE name = 'Pedido Padrão - Madeireira';

UPDATE mod_comercial_pdf_templates
SET content = '{
    "name": "Orçamento Padrão - Madeireira",
    "unit": "mm",
    "pageSize": "a4",
    "pages": [{
        "pageSize": "a4",
        "elements": [
            {
                "id": "logo",
                "type": "image",
                "x": 10.58,
                "y": 10.58,
                "width": 21,
                "height": 15,
                "src": "{{logo_url}}"
            },
            {
                "id": "company_details",
                "type": "text",
                "content": "AV COMENDADOR PEREIRA INACIO, 2240\nJARDIM VERGUEIRO, SOROCABA\n(15) 3233-2934\n(15) 99856-4609\n(15) 99834-8925\nbarao.dasmadeiras@outlook.com.br",
                "x": 110.58,
                "y": 10.58,
                "width": 88.84,
                "textAlign": "right",
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "div_1",
                "type": "line",
                "x": 10.58,
                "y": 40.58,
                "width": 188.84,
                "height": 0,
                "stroke": "#000000",
                "strokeWidth": 1
            },
            {
                "id": "title",
                "type": "text",
                "content": "PROPOSTA COMERCIAL",
                "x": 10.58,
                "y": 44.58,
                "width": 188.84,
                "textAlign": "center",
                "fontSize": 13,
                "fontStyle": "bold"
            },
             {
                "id": "div_2",
                "type": "line",
                "x": 10.58,
                "y": 52.58,
                "width": 188.84,
                "height": 0,
                "stroke": "#000000",
                "strokeWidth": 1
            },
            {
                "id": "quote_label",
                "type": "text",
                "content": "Cotação: {{order_number}}",
                "x": 10.58,
                "y": 60.58,
                "fontSize": 10
            },
            {
                "id": "client_label",
                "type": "text",
                "content": "Cliente: {{customer.name}}",
                "x": 10.58,
                "y": 65.58,
                "fontSize": 10
            },
            {
                "id": "emission_label",
                "type": "text",
                "content": "Emissão: {{created_at}}",
                "x": 110.58,
                "y": 60.58,
                "width": 88.84,
                "textAlign": "right",
                "fontSize": 10
            },
            {
                "id": "doc_label",
                "type": "text",
                "content": "CNPJ/CPF: {{customer.document}}",
                "x": 110.58,
                "y": 65.58,
                "width": 88.84,
                "textAlign": "right",
                "fontSize": 10
            },
            {
                "id": "ac_label",
                "type": "text",
                "content": "A/C: {{customer.contact_name}}",
                "x": 10.58,
                "y": 80.58,
                "fontSize": 10
            },
            {
                "id": "phone_label",
                "type": "text",
                "content": "Telefone: {{customer.phone}}",
                "x": 110.58,
                "y": 80.58,
                "fontSize": 10
            },
            {
                "id": "items_table",
                "type": "table",
                "x": 10.58,
                "y": 95.58,
                "width": 188.84,
                "cols": [
                    { "label": "ITEM", "width": 18.8 },
                    { "label": "CÓDIGO", "width": 28.3 },
                    { "label": "DESCRIÇÃO DO PRODUTO", "width": 84.9 },
                    { "label": "QUANT.", "width": 18.8 },
                    { "label": "VALOR", "width": 18.8 },
                    { "label": "TOTAL", "width": 18.8 }
                ],
                "tableData": {
                    "dataKey": "items",
                    "columns": ["index", "product_code", "product_name", "quantity", "price", "total_price"]
                }
            },
            {
                "id": "total_lbl",
                "type": "text",
                "content": "***TOTAL***",
                "x": 10.58,
                "y": 200,
                "width": 188.84,
                "textAlign": "right",
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "total_val",
                "type": "text",
                "content": "R$ {{total_amount}}",
                "x": 10.58,
                "y": 205,
                "width": 188.84,
                "textAlign": "right",
                "fontSize": 13,
                "fontStyle": "bold"
            },
            {
                "id": "cond_title",
                "type": "text",
                "content": "Condições Comerciais",
                "x": 10.58,
                "y": 220,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "cond_div",
                "type": "line",
                "x": 10.58,
                "y": 224,
                "width": 188.84,
                "height": 0,
                "stroke": "#000000",
                "strokeWidth": 1
            },
            {
                "id": "cond_pay",
                "type": "text",
                "content": "Pagamento: {{payment_method}}",
                "x": 10.58,
                "y": 228,
                "fontSize": 10
            },
             {
                "id": "cond_valid",
                "type": "text",
                "content": "Validade da cotação: 2 Dias",
                "x": 10.58,
                "y": 232,
                "fontSize": 10
            },
            {
                "id": "obs_title",
                "type": "text",
                "content": "Observações",
                "x": 10.58,
                "y": 245,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "obs_div",
                "type": "line",
                "x": 10.58,
                "y": 249,
                "width": 188.84,
                "height": 0,
                "stroke": "#000000",
                "strokeWidth": 1
            },
            {
                "id": "obs_content",
                "type": "text",
                "content": "{{notes}}",
                "x": 10.58,
                "y": 253,
                "fontSize": 10
            },
            {
                "id": "footer_at",
                "type": "text",
                "content": "Atenciosamente,",
                "x": 10.58,
                "y": 275,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "footer_seller",
                "type": "text",
                "content": "{{seller_name}}",
                "x": 10.58,
                "y": 280,
                "fontSize": 10,
                "fontStyle": "bold"
            },
            {
                "id": "footer_dept",
                "type": "text",
                "content": "Departamento de Vendas",
                "x": 10.58,
                "y": 284,
                "fontSize": 10
            }
        ]
    }]
}'::jsonb
WHERE name = 'Orçamento Padrão - Madeireira';
