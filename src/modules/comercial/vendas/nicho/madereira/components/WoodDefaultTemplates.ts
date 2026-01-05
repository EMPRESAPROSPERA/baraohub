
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
            // --- HEADER ---
            // 1. Logo Left
            {
                id: "logo",
                type: "image",
                x: MARGIN_X,
                y: MARGIN_Y,
                width: 25, // Adjusted size
                height: 18,
                src: "{{logo_url}}"
            },
            // 2. Company Title Centered
            {
                id: "company_name",
                type: "text",
                content: "BARAO DAS MADEIRAS LTDA",
                x: MARGIN_X,
                y: MARGIN_Y + 5,
                width: CONTENT_WIDTH,
                fontSize: 16, // Larger
                fontFamily: "Helvetica-Bold", // Serif in image? user said "perfect". Helvetica is safe default for PDF, standard looks serif-y. PDF lib font support limited.
                textAlign: "center"
            },
            // 3. Order Info Right
            {
                id: "order_num_label",
                type: "text",
                content: "PEDIDO Nº {{order_number}}",
                x: MARGIN_X,
                y: MARGIN_Y + 15,
                width: CONTENT_WIDTH,
                fontSize: 10,
                fontStyle: "bold",
                textAlign: "right"
            },
            {
                id: "emit_val",
                type: "text",
                content: "EMITIDO EM: {{created_at}}",
                x: MARGIN_X,
                y: MARGIN_Y + 20,
                width: CONTENT_WIDTH,
                fontSize: 9,
                textAlign: "right"
            },

            // --- CUSTOMER FORM SECTION ---
            // Lines are approx 6mm apart. 
            // Start Y around 40mm
            
            // Row 1: NOME (Full width)
            {
                id: "lbl_nome",
                type: "text",
                content: "NOME:",
                x: MARGIN_X,
                y: 40,
                fontSize: 9,
                fontStyle: "bold"
            },
            {
                id: "val_nome",
                type: "text",
                content: "{{customer.name}}",
                x: MARGIN_X + 15, // Offset for label
                y: 40,
                fontSize: 10
            },
            {
                id: "line_nome",
                type: "line",
                x: MARGIN_X + 13,
                y: 43,
                width: 105, // ~60%
                height: 0,
                stroke: "#000000",
                strokeWidth: 0.5
            },
            // FONE on same row right side
            {
                id: "lbl_fone",
                type: "text",
                content: "FONE:",
                x: MARGIN_X + 122,
                y: 40,
                fontSize: 9,
                fontStyle: "bold"
            },
             {
                id: "val_fone",
                type: "text",
                content: "{{customer.phone}}",
                x: MARGIN_X + 133,
                y: 40,
                fontSize: 10
            },
            {
                id: "line_fone",
                type: "line",
                x: MARGIN_X + 133,
                y: 43,
                width: CONTENT_WIDTH - 133,
                height: 0,
                stroke: "#000000",
                strokeWidth: 0.5
            },


            // Row 2: ENDEREÇO | CEP
            {
                id: "lbl_end",
                type: "text",
                content: "ENDEREÇO:",
                x: MARGIN_X,
                y: 48,
                fontSize: 9,
                fontStyle: "bold"
            },
             {
                id: "val_end",
                type: "text",
                content: "{{customer.address}}",
                x: MARGIN_X + 20,
                y: 48,
                fontSize: 10
            },
            {
                id: "line_end",
                type: "line",
                x: MARGIN_X + 20,
                y: 51,
                width: 98,
                height: 0,
                stroke: "#000000",
                strokeWidth: 0.5
            },
            {
                id: "lbl_cep",
                type: "text",
                content: "CEP:",
                x: MARGIN_X + 122,
                y: 48,
                fontSize: 9,
                fontStyle: "bold"
            },
            {
                id: "val_cep",
                type: "text",
                content: "{{customer.zip_code}}",
                x: MARGIN_X + 130,
                y: 48,
                fontSize: 10
            },
             {
                id: "line_cep",
                type: "line",
                x: MARGIN_X + 130,
                y: 51,
                width: CONTENT_WIDTH - 130,
                height: 0,
                stroke: "#000000",
                strokeWidth: 0.5
            },


            // Row 3: BAIRRO | CIDADE
            {
                id: "lbl_bairro",
                type: "text",
                content: "BAIRRO:",
                x: MARGIN_X,
                y: 56,
                fontSize: 9,
                fontStyle: "bold"
            },
            {
                id: "val_bairro",
                type: "text",
                content: "{{customer.neighborhood}}",
                x: MARGIN_X + 15,
                y: 56,
                fontSize: 10
            },
             {
                id: "line_bairro",
                type: "line",
                x: MARGIN_X + 15,
                y: 59,
                width: 103,
                height: 0,
                stroke: "#000000",
                strokeWidth: 0.5
            },
             {
                id: "lbl_cidade",
                type: "text",
                content: "CIDADE:",
                x: MARGIN_X + 122,
                y: 56,
                fontSize: 9,
                fontStyle: "bold"
            },
            {
                id: "val_cidade",
                type: "text",
                content: "{{customer.city}}",
                x: MARGIN_X + 136,
                y: 56,
                fontSize: 10
            },
            {
                id: "line_cidade",
                type: "line",
                x: MARGIN_X + 136,
                y: 59,
                width: CONTENT_WIDTH - 136,
                height: 0,
                stroke: "#000000",
                strokeWidth: 0.5
            },

            // Row 4: REFERENCIA (Full width)
            {
                id: "lbl_ref",
                type: "text",
                content: "REFERENCIA:",
                x: MARGIN_X,
                y: 64,
                fontSize: 9,
                fontStyle: "bold"
            },
            // No Variable for Ref? using notes or empty for now.
             {
                id: "line_ref",
                type: "line",
                x: MARGIN_X + 22,
                y: 67,
                width: CONTENT_WIDTH - 22,
                height: 0,
                stroke: "#000000",
                strokeWidth: 0.5
            },

            // Divider Line
            {
                id: "mid_div",
                type: "line",
                x: MARGIN_X,
                y: 72,
                width: CONTENT_WIDTH,
                height: 0,
                stroke: "#000000",
                strokeWidth: 1
            },

            // Delivery & Seller
             {
                id: "delivery_label",
                type: "text",
                content: "PREVISÃO DE ENTREGA   /   /",
                x: MARGIN_X,
                y: 76,
                fontSize: 10,
                fontStyle: "bold"
            },
            {
                id: "seller_label",
                type: "text",
                content: "VENDEDOR(A): {{seller_name}}",
                x: MARGIN_X + 100, // Right side
                y: 76,
                fontSize: 10,
                fontStyle: "bold"
            },

            // --- TABLE ---
            {
                id: "items_table",
                type: "table",
                x: MARGIN_X,
                y: 82,
                width: CONTENT_WIDTH,
                groupBy: "category_name",
                headerColor: "#1e4d2b", // Darker Forest Green match
                verticalLines: true,     // Enable Vertical Lines
                cols: [
                    { label: "CÓDIGO", width: 25 }, 
                    { label: "DESCRIÇÃO DO PRODUTO", width: 85 }, 
                    { label: "QUANTIDADE", width: 25 },
                    { label: "UNITÁRIO", width: 20 },
                    { label: "TOTAL", width: 20 },
                    { label: "M3", width: 13.8 }
                ],
                tableData: {
                    dataKey: "items",
                    columns: ["product_code", "product_name", "quantity", "price", "total_price", "volume_m3"]
                }
            },
            
            // --- FOOTER SECTION ---
            // Assuming table ends around 200-220mm for now.
            
            // Payment Info Left
            {
                id: "pay_label",
                type: "text",
                content: "FORMA DE PAGAMENTO",
                x: MARGIN_X,
                y: 260,
                fontSize: 9,
                fontStyle: "bold"
            },
            {
                id: "pay_val",
                type: "text",
                content: "{{payment_method}}.......................... R$ {{total_amount}}",
                x: MARGIN_X,
                y: 265,
                fontSize: 10
            },

            // Totals Right
            
            // 1. Total Products
            {
                id: "lbl_tot_prod",
                type: "text",
                content: "TOTAL DOS PRODUTOS:",
                x: MARGIN_X + 100,
                y: 260,
                width: 50,
                textAlign: "right",
                fontSize: 9,
                fontStyle: "bold"
            },
            {
                id: "val_tot_prod",
                type: "text",
                content: "R$ {{total_amount}}",
                x: MARGIN_X + 155,
                y: 260,
                width: 30,
                textAlign: "right",
                fontSize: 9
            },

            // 2. Total Order & Volume
            {
                id: "lbl_tot_order",
                type: "text",
                content: "TOTAL DO PEDIDO:",
                x: MARGIN_X + 100,
                y: 265,
                width: 50,
                textAlign: "right",
                fontSize: 9,
                fontStyle: "bold"
            },
             {
                id: "val_tot_order",
                type: "text",
                content: "R$ {{total_amount}}",
                x: MARGIN_X + 155,
                y: 265,
                width: 30,
                textAlign: "right",
                fontSize: 9
            },
            // Volume next to it
             {
                id: "val_vol_total",
                type: "text",
                content: "{{total_volume_formatted}}",
                x: MARGIN_X + 188, // Far right
                y: 265,
                fontSize: 9,
                fontStyle: "bold"
            },

            // 3. Total Paid Highlighted
            // Green Box
            {
                id: "bg_tot_paid",
                type: "rect",
                x: MARGIN_X + 120, // Start a bit left of text
                y: 270,
                width: CONTENT_WIDTH - 120,
                height: 6,
                color: "#e1eec6", // Light green background #e1eec6 or similar. Wait, image shows text color green?
                                  // No, image: "Total Pago: R$ 128,56" - Background seems light greyish/green, text bold.
                                  // Let's look at the image again. bottom right. 
                                  // "TOTAL PAGO:" is black. "R$ 128,56" is GREEN TEXT.
                                  // Ah, wait. The user says "Green HIGHLIGHT".
                                  // "TOTAL PAGO: (Green Text) R$ 128,56"
                                  // Let's use a subtle background rect just in case, or just green text.
                                  // Looking at the crop... "TOTAL PAGO:" is black/dark grey. The VALUE "R$ 128,56" is Dark Green.
                                  // And there is a light background bar potentially across the whole footer or just that section?
                                  // The image "uploaded_image..." has a slightly darker bar at the bottom.
                                  // Let's implement Green Text for the Value and a light background Rect.
            },
             {
                id: "lbl_tot_paid",
                type: "text",
                content: "TOTAL PAGO:",
                x: MARGIN_X + 100,
                y: 272,
                width: 50,
                textAlign: "right",
                fontSize: 9, // Larger?
                fontStyle: "bold",
                color: "#888888" // Greyish label?
            },
             {
                id: "val_tot_paid",
                type: "text",
                content: "R$ {{total_amount}}",
                x: MARGIN_X + 155,
                y: 272,
                width: 30,
                textAlign: "right",
                fontSize: 11,
                fontStyle: "bold",
                color: "#228B22" // Green Value
            }
        ]
    }]
};

export const DEFAULT_WOOD_QUOTE_TEMPLATE: PDFTemplate = {
    // Keep existing Quote Template or clone Order Template if they want both matching.
    // User asked for "this image design". Usually applies to Orders.
    // I will leave Quote as is for now unless asked, to save tokens/complexity, 
    // or I can just copy the same design to Quote if reasonable.
    // Let's enable the pixel perfect Order Template first.
    name: "Orçamento Padrão - Madeireira",
    unit: "mm",
    pageSize: "a4",
    pages: [{
        pageSize: "a4",
        elements: [
             // Copying the new design structure for Quote as well, as it's likely they want consistency
            {
                id: "logo",
                type: "image",
                x: MARGIN_X,
                y: MARGIN_Y,
                width: 25,
                height: 18,
                src: "{{logo_url}}"
            },
            {
                id: "company_name",
                type: "text",
                content: "BARAO DAS MADEIRAS LTDA",
                x: MARGIN_X,
                y: MARGIN_Y + 5,
                width: CONTENT_WIDTH,
                fontSize: 16, 
                fontFamily: "Helvetica-Bold",
                textAlign: "center"
            },
             {
                id: "quote_label",
                type: "text",
                content: "ORÇAMENTO Nº {{order_number}}",
                x: MARGIN_X,
                y: MARGIN_Y + 15,
                width: CONTENT_WIDTH,
                fontSize: 10,
                fontStyle: "bold",
                textAlign: "right"
            },
            {
                id: "emit_val",
                type: "text",
                content: "EMITIDO EM: {{created_at}}",
                x: MARGIN_X,
                y: MARGIN_Y + 20,
                width: CONTENT_WIDTH,
                fontSize: 9,
                textAlign: "right"
            },
             // Items Table
             {
                id: "items_table",
                type: "table",
                x: MARGIN_X,
                y: 82,
                width: CONTENT_WIDTH,
                groupBy: "category_name",
                headerColor: "#228B22",
                cols: [
                    { label: "CÓDIGO", width: 25 },
                    { label: "DESCRIÇÃO DO PRODUTO", width: 85 },
                    { label: "QUANTIDADE", width: 25 },
                    { label: "UNITÁRIO", width: 20 },
                    { label: "TOTAL", width: 20 },
                    { label: "M3", width: 13.8 }
                ],
                tableData: {
                    dataKey: "items",
                    columns: ["product_code", "product_name", "quantity", "price", "total_price", "volume_m3"]
                }
            },
             // Totals
            {
                id: "lbl_tot_order",
                type: "text",
                content: "TOTAL DO ORÇAMENTO:",
                x: MARGIN_X + 100,
                y: 265,
                width: 50,
                textAlign: "right",
                fontSize: 9,
                fontStyle: "bold"
            },
             {
                id: "val_tot_order",
                type: "text",
                content: "R$ {{total_amount}}",
                x: MARGIN_X + 155,
                y: 265,
                width: 30,
                textAlign: "right",
                fontSize: 9
            },
        ]
    }]
};
