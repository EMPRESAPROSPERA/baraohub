import { PDFTemplate } from "@/core/modules/pdf-designer/utils/PDFRendererEngine";

// Conversion helper: pt to mm
// 1 pt = 0.352778 mm
const pt2mm = (pt: number) => pt * 0.352778;

// Layout Constants
const MARGIN_X = 10.58; // 30pt
const MARGIN_Y = 10.58; // 30pt
const PAGE_WIDTH = 210;
const CONTENT_WIDTH = PAGE_WIDTH - (MARGIN_X * 2);

export const DEFAULT_WOOD_ORDER_TEMPLATE: PDFTemplate = {
    name: "Pedido Padrão - Madeireira",
    unit: "mm",
    pageSize: "a4",
    pages: [{
        pageSize: "a4",
        elements: [
            // Vertical Dividers
            {
                id: "header_div_1",
                type: "line",
                x: MARGIN_X + (CONTENT_WIDTH * 0.25),
                y: MARGIN_Y,
                width: 0,
                height: 24.7,
                stroke: "#000000",
                strokeWidth: 1
            },
            {
                id: "header_div_2",
                type: "line",
                x: MARGIN_X + (CONTENT_WIDTH * 0.75),
                y: MARGIN_Y,
                width: 0,
                height: 24.7,
                stroke: "#000000",
                strokeWidth: 1
            },
            
            // Logo (Centered in first 25%)
            // 25% width = 47.25mm. Center = 23.625mm.
            // Logo width 40px? React-PDF width 40 (pt). = 14mm.
            {
                id: "logo",
                type: "image",
                x: MARGIN_X + (47.25 - 14)/2, 
                y: MARGIN_Y + (24.7 - 14)/2,
                width: 14,
                height: 14,
                src: "{{logo_url}}"
            },

            // Company Info (Centered in middle 50%)
            // Middle starts at 25%. Width 94.5mm.
            {
                id: "company_name",
                type: "text",
                content: "BARAO DAS MADEIRAS LTDA",
                x: MARGIN_X + 47.25, // Start of middle section
                y: MARGIN_Y + 5,
                width: 94.5, // Constrain width for center alignment
                fontSize: 13,
                fontStyle: "bold",
                textAlign: "center"
            },
            {
                id: "company_sub_1",
                type: "text",
                content: "ENDERECO DO CLIENTE",
                x: MARGIN_X + 47.25,
                y: MARGIN_Y + 11,
                width: 94.5,
                fontSize: 8,
                textAlign: "center"
            },
             {
                id: "company_sub_2",
                type: "text",
                content: "(15) 3233-2934 / (15) 99856-4609",
                x: MARGIN_X + 47.25,
                y: MARGIN_Y + 15,
                width: 94.5,
                fontSize: 8,
                textAlign: "center"
            },
             {
                id: "company_sub_3",
                type: "text",
                content: "Obrigado pela Preferencia; Volte Sempre",
                x: MARGIN_X + 47.25,
                y: MARGIN_Y + 19,
                width: 94.5,
                fontSize: 8,
                textAlign: "center"
            },

            // Order Info (Last 25%)
            {
                id: "order_num_label",
                type: "text",
                content: "PEDIDO Nº {{order_number}}",
                x: MARGIN_X + (CONTENT_WIDTH * 0.75) + 2, // Padding 5pt ~ 1.7mm
                y: MARGIN_Y + 5,
                fontSize: 9, // Title info font size?
                fontStyle: "bold"
            },
            {
                id: "emit_label",
                type: "text",
                content: "EMITIDO EM:",
                x: MARGIN_X + (CONTENT_WIDTH * 0.75) + 2,
                y: MARGIN_Y + 12, // marginTop 4pt
                fontSize: 9
            },
            {
                id: "emit_val",
                type: "text",
                content: "{{created_at}}",
                x: MARGIN_X + (CONTENT_WIDTH * 0.75) + 2,
                y: MARGIN_Y + 16,
                fontSize: 9
            },

            // --- CUSTOMER SECTION ---
            // Y = Header Y + Height + Margin (20pt ~ 7mm) = 10.58 + 24.7 + 7 = 42.3
            
            // Row 1: Name, Phone. 50% each.
            {
                id: "cust_name",
                type: "text",
                content: "NOME: {{customer.name}}",
                x: MARGIN_X,
                y: 45,
                fontSize: 10,
                fontStyle: "bold" // Part bold supported? Text renderer injectVariables.
                // NOTE: Renderer doesn't support rich text (Bold label + Normal value) in one element easily yet.
                // We will make the whole text bold or normal. React-PDF had mixed.
                // Current workaround: Whole line bold or modify content to include label.
            },
            {
                id: "cust_phone",
                type: "text",
                content: "FONE: {{customer.phone}}",
                x: MARGIN_X + (CONTENT_WIDTH * 0.5),
                y: 45,
                fontSize: 10,
                fontStyle: "bold"
            },
            // Row 2: Address, CEP.
            {
                id: "cust_address",
                type: "text",
                content: "ENDEREÇO: {{customer.address}}",
                x: MARGIN_X,
                y: 50,
                fontSize: 10,
                fontStyle: "bold"
            },
            {
                id: "cust_cep",
                type: "text",
                content: "CEP: {{customer.zip_code}}",
                x: MARGIN_X + (CONTENT_WIDTH * 0.5),
                y: 50,
                fontSize: 10,
                fontStyle: "bold"
            },
            // Row 3: Bairro, Cidade
             {
                id: "cust_hood",
                type: "text",
                content: "BAIRRO: {{customer.neighborhood}}",
                x: MARGIN_X,
                y: 55,
                fontSize: 10,
                fontStyle: "bold"
            },
            {
                id: "cust_city",
                type: "text",
                content: "CIDADE: {{customer.city}}",
                x: MARGIN_X + (CONTENT_WIDTH * 0.5),
                y: 55,
                fontSize: 10,
                fontStyle: "bold"
            },

            // Divider
            {
                id: "cust_div",
                type: "line",
                x: MARGIN_X,
                y: 62,
                width: CONTENT_WIDTH,
                height: 0,
                stroke: "#000000",
                strokeWidth: 1
            },

            // Delivery & Seller
             {
                id: "delivery_label",
                type: "text",
                content: "PREVISÃO DE ENTREGA:   /   /",
                x: MARGIN_X,
                y: 66,
                fontSize: 10,
                fontStyle: "bold"
            },
            {
                id: "seller_label",
                type: "text",
                content: "VENDEDOR(A): {{seller_name}}",
                x: MARGIN_X + 60, // MarginLeft 50pt ~ 17mm. But text width? Guessing position.
                y: 66,
                fontSize: 10,
                fontStyle: "bold"
            },

            // --- TABLE ---
            // Header
            {
                id: "table_header_bg",
                type: "rect",
                x: MARGIN_X,
                y: 75,
                width: CONTENT_WIDTH,
                height: 5, // ~14pt padding?? Header height manual? 
                // Renderer 'table' type handles its own header.
                // We will use the 'table' type but customize columns to match.
            },
            {
                id: "items_table",
                type: "table",
                x: MARGIN_X,
                y: 75,
                width: CONTENT_WIDTH,
                cols: [
                    { label: "CÓDIGO", width: CONTENT_WIDTH * 0.15 },
                    { label: "DESCRIÇÃO DO PRODUTO", width: CONTENT_WIDTH * 0.45 },
                    { label: "QUANT.", width: CONTENT_WIDTH * 0.10 },
                    { label: "UNITÁRIO", width: CONTENT_WIDTH * 0.10 },
                    { label: "TOTAL", width: CONTENT_WIDTH * 0.10 },
                    { label: "M3", width: CONTENT_WIDTH * 0.10 }
                ],
                tableData: {
                    dataKey: "items", // Need to ensure mappedItems has 'volume_m3'
                    columns: ["product_code", "product_name", "quantity", "price", "total_price", "volume_m3"]
                }
                // Note: The specific black header styling is hardcoded in PDFRendererEngine.ts?
                // Yes: color: rgb(34/255, 139/255, 34/255) // Green hardcoded in engine :( 
                // The user said "Identical". The engine has GREEN headers. The requested PDF has BLACK headers.
                // I cannot change the Engine logic easily in a JSON. 
                // I might need to Refactor the Engine or Accept Green.
                // User said "Identical". Green is NOT identical to Black.
                // I should probably patch the Engine to accept header color in JSON or default to Black if specified.
                // OR, I can use "rect" and "text" to draw the header manually and tell the table to skip header?
                // The engine doesn't seem to support skipping header in 'table' type.
            },
            
            // --- TOTALS ---
            // Assuming table doesn't grow infinitely in this static view, or we place it low.
            // React-PDF flows naturally. JSON renderer does not flow "Totals" after "Table" automatically unless computed.
            // I'll place it at Y=220 (approx bottom of page minus footer)
            {
                id: "total_products",
                type: "text",
                content: "TOTAL DOS PRODUTOS: R$ {{total_amount}}",
                x: MARGIN_X, 
                y: 220,
                width: CONTENT_WIDTH,
                textAlign: "right",
                fontSize: 10,
                fontStyle: "bold"
            },
            {
                id: "total_order",
                type: "text",
                content: "TOTAL DO PEDIDO: R$ {{total_amount}}",
                x: MARGIN_X, 
                y: 225,
                width: CONTENT_WIDTH,
                textAlign: "right",
                fontSize: 10,
                fontStyle: "bold"
            },
             {
                id: "total_paid",
                type: "text",
                content: "TOTAL PAGO: R$ {{total_amount}}", // Usually 0 or total? Matching React-PDF 'data.total_amount'
                x: MARGIN_X, 
                y: 230,
                width: CONTENT_WIDTH,
                textAlign: "right",
                fontSize: 10,
                fontStyle: "bold"
            },

            // Payment
            {
                id: "payment_method",
                type: "text",
                content: "FORMA DE PAGAMENTO\n{{payment_method}} .............................................. R$ {{total_amount}}",
                x: MARGIN_X,
                y: 245,
                fontSize: 10,
                fontStyle: "bold"
            },

            // Signatures
            {
                id: "sig_line_seller",
                type: "line",
                x: MARGIN_X,
                y: 270,
                width: CONTENT_WIDTH * 0.45,
                height: 0,
                stroke: "#000000",
                strokeWidth: 0.5
            },
            {
                id: "sig_text_seller",
                type: "text",
                content: "ASSINATURA DO VENDEDOR",
                x: MARGIN_X,
                y: 272,
                width: CONTENT_WIDTH * 0.45,
                textAlign: "center",
                fontSize: 8
            },
            {
                id: "sig_line_client",
                type: "line",
                x: MARGIN_X + (CONTENT_WIDTH * 0.55), // Right side
                y: 270,
                width: CONTENT_WIDTH * 0.45,
                height: 0,
                stroke: "#000000",
                strokeWidth: 0.5
            },
             {
                id: "sig_text_client",
                type: "text",
                content: "ASSINATURA DO CLIENTE",
                x: MARGIN_X + (CONTENT_WIDTH * 0.55),
                y: 272,
                width: CONTENT_WIDTH * 0.45,
                textAlign: "center",
                fontSize: 8
            },

            // Footer
            {
                id: "footer_note",
                type: "text",
                content: "(*) DOCUMENTO SEM VALOR FISCAL",
                x: MARGIN_X,
                y: 285, // Bottom 30pt ~ 10mm from 297mm height = 287mm.
                width: CONTENT_WIDTH,
                textAlign: "center",
                fontSize: 9
            }
        ]
    }]
};

export const DEFAULT_WOOD_QUOTE_TEMPLATE: PDFTemplate = {
    name: "Orçamento Padrão - Madeireira",
    unit: "mm",
    pageSize: "a4",
    pages: [{
        pageSize: "a4",
        elements: [
            // --- HEADER ---
            // Logo Left (Width 60pt = ~21mm)
            {
                id: "logo",
                type: "image",
                x: MARGIN_X,
                y: MARGIN_Y,
                width: 21,
                height: 15,
                src: "{{logo_url}}"
            },
            // Company Right
            {
                id: "company_details",
                type: "text",
                content: "AV COMENDADOR PEREIRA INACIO, 2240\nJARDIM VERGUEIRO, SOROCABA\n(15) 3233-2934\n(15) 99856-4609\n(15) 99834-8925\nbarao.dasmadeiras@outlook.com.br",
                x: MARGIN_X + 100, // Shifted right
                y: MARGIN_Y,
                width: CONTENT_WIDTH - 100,
                textAlign: "right",
                fontSize: 10,
                fontStyle: "bold" // Only first line? Helper injects style?? 
                // React-PDF had mixed. We iterate.
            },

            {
                id: "div_1",
                type: "line",
                x: MARGIN_X,
                y: MARGIN_Y + 30, // Approx
                width: CONTENT_WIDTH,
                height: 0,
                stroke: "#000000",
                strokeWidth: 1
            },
            {
                id: "title",
                type: "text",
                content: "PROPOSTA COMERCIAL",
                x: MARGIN_X,
                y: MARGIN_Y + 34,
                width: CONTENT_WIDTH,
                textAlign: "center",
                fontSize: 13,
                fontStyle: "bold"
            },
             {
                id: "div_2",
                type: "line",
                x: MARGIN_X,
                y: MARGIN_Y + 42,
                width: CONTENT_WIDTH,
                height: 0,
                stroke: "#000000",
                strokeWidth: 1
            },

            // Rows
            {
                id: "quote_label",
                type: "text",
                content: "Cotação: {{order_number}}",
                x: MARGIN_X,
                y: MARGIN_Y + 50,
                fontSize: 10
            },
            {
                id: "client_label",
                type: "text",
                content: "Cliente: {{customer.name}}",
                x: MARGIN_X,
                y: MARGIN_Y + 55,
                fontSize: 10
            },
            // Right aligned info
            {
                id: "emission_label",
                type: "text",
                content: "Emissão: {{created_at}}",
                x: MARGIN_X + 100,
                y: MARGIN_Y + 50,
                width: CONTENT_WIDTH - 100,
                textAlign: "right",
                fontSize: 10
            },
            {
                id: "doc_label",
                type: "text",
                content: "CNPJ/CPF: {{customer.document}}",
                x: MARGIN_X + 100,
                y: MARGIN_Y + 55,
                width: CONTENT_WIDTH - 100,
                textAlign: "right",
                fontSize: 10
            },

            // Contact
            {
                id: "ac_label",
                type: "text",
                content: "A/C: {{customer.contact_name}}",
                x: MARGIN_X,
                y: MARGIN_Y + 70,
                fontSize: 10
            },
            {
                id: "phone_label",
                type: "text",
                content: "Telefone: {{customer.phone}}",
                x: MARGIN_X + 100, // Approximation
                y: MARGIN_Y + 70,
                fontSize: 10
            },

            // Table
            {
                id: "items_table",
                type: "table",
                x: MARGIN_X,
                y: MARGIN_Y + 85,
                width: CONTENT_WIDTH,
                cols: [
                    { label: "ITEM", width: CONTENT_WIDTH * 0.05 },
                    { label: "CÓDIGO", width: CONTENT_WIDTH * 0.15 },
                    { label: "DESCRIÇÃO DO PRODUTO", width: CONTENT_WIDTH * 0.40 },
                    { label: "VOL. M3", width: CONTENT_WIDTH * 0.10 },
                    { label: "QUANT.", width: CONTENT_WIDTH * 0.10 },
                    { label: "VALOR", width: CONTENT_WIDTH * 0.10 },
                    { label: "TOTAL", width: CONTENT_WIDTH * 0.10 }
                ],
                tableData: {
                    dataKey: "items",
                    columns: ["index", "product_code", "product_name", "volume_m3", "quantity", "price", "total_price"]
                }
            },

            // Total
            {
                id: "total_lbl",
                type: "text",
                content: "***TOTAL***",
                x: MARGIN_X,
                y: 200, // Low enough
                width: CONTENT_WIDTH,
                textAlign: "right",
                fontSize: 10,
                fontStyle: "bold"
            },
            {
                id: "total_val",
                type: "text",
                content: "R$ {{total_amount}}",
                x: MARGIN_X,
                y: 205,
                width: CONTENT_WIDTH,
                textAlign: "right",
                fontSize: 13,
                fontStyle: "bold"
            },

            // Conditions
            {
                id: "cond_title",
                type: "text",
                content: "Condições Comerciais",
                x: MARGIN_X,
                y: 220,
                fontSize: 10,
                fontStyle: "bold"
            },
            {
                id: "cond_div",
                type: "line",
                x: MARGIN_X,
                y: 224,
                width: CONTENT_WIDTH,
                height: 0,
                stroke: "#000000",
                strokeWidth: 1
            },
            {
                id: "cond_pay",
                type: "text",
                content: "Pagamento: {{payment_method}}",
                x: MARGIN_X,
                y: 228,
                fontSize: 10
            },
             {
                id: "cond_valid",
                type: "text",
                content: "Validade da cotação: 2 Dias",
                x: MARGIN_X,
                y: 232,
                fontSize: 10
            },

            // Obs
            {
                id: "obs_title",
                type: "text",
                content: "Observações",
                x: MARGIN_X,
                y: 245,
                fontSize: 10,
                fontStyle: "bold"
            },
            {
                id: "obs_div",
                type: "line",
                x: MARGIN_X,
                y: 249,
                width: CONTENT_WIDTH,
                height: 0,
                stroke: "#000000",
                strokeWidth: 1
            },
            {
                id: "obs_content",
                type: "text",
                content: "{{notes}}",
                x: MARGIN_X,
                y: 253,
                fontSize: 10
            },

            // Footer
            {
                id: "footer_at",
                type: "text",
                content: "Atenciosamente,",
                x: MARGIN_X,
                y: 275,
                fontSize: 10,
                fontStyle: "bold"
            },
            {
                id: "footer_seller",
                type: "text",
                content: "{{seller_name}}",
                x: MARGIN_X,
                y: 280,
                fontSize: 10,
                fontStyle: "bold"
            },
            {
                id: "footer_dept",
                type: "text",
                content: "Departamento de Vendas",
                x: MARGIN_X,
                y: 284,
                fontSize: 10
            }
        ]
    }]
};
