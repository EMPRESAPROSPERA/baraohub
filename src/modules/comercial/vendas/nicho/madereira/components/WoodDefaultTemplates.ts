
import { PDFTemplate } from "@/core/modules/pdf-designer/utils/PDFRendererEngine";

// Layout Constants
const MARGIN_X = 10.58; 
const PAGE_WIDTH = 210;
const CONTENT_WIDTH = PAGE_WIDTH - (MARGIN_X * 2);

// Master Spec Colors (Refined)
const COLORS = {
    institutional_green: "#2F5C34",
    golden: "#A39060",
    total_green: "#7DA33F",
    label_grey: "#333333",
    line_grey: "#CCCCCC",
    group_beige: "#F2E6D0",
    alt_beige: "#F9F6F0"
};

export const DEFAULT_WOOD_ORDER_TEMPLATE: PDFTemplate = {
    name: "Pedido Padrão - Madeireira",
    unit: "mm",
    pageSize: "a4",
    pages: [{
        pageSize: "a4",
        elements: [
            // Logo and Branding
            { id: "logo", type: "image", x: MARGIN_X, y: 10.58, width: 45, height: 18, src: "{{logo_url}}" },
            { 
                id: "company_name", 
                type: "text", 
                content: "BARÃO DAS MADEIRAS LTDA", 
                x: 0, y: 12, 
                width: 210,
                fontSize: 16, 
                fontFamily: "Times-Bold",
                textAlign: "center", 
                color: "#222222" 
            },
            
            // Order Info (Aligned exactly as image)
            { id: "order_num_label", type: "text", content: "PEDIDO Nº", x: 160, y: 19.5, width: 25, fontSize: 10, fontStyle: "bold", textAlign: "right" },
            { id: "order_num_val", type: "text", content: "{{order_number}}", x: 185, y: 19, width: 14, fontSize: 12, fontStyle: "bold", color: COLORS.golden, textAlign: "right" },
            { id: "emit_val", type: "text", content: "EMITIDO EM: {{created_at}}", x: MARGIN_X, y: 25, width: CONTENT_WIDTH, fontSize: 8.5, textAlign: "right" },
            
            // Customer Section (Pixel-Perfect Alignment)
            { id: "lbl_nome", type: "text", content: "NOME:", x: MARGIN_X, y: 32, width: 20, fontSize: 9, fontStyle: "bold", color: COLORS.label_grey },
            { id: "line_nome", type: "line", x: MARGIN_X + 11, y: 35, width: 110, height: 0, stroke: COLORS.line_grey, strokeWidth: 0.5 },
            { id: "val_nome", type: "text", content: "{{customer.name}}", x: MARGIN_X + 12, y: 32, width: 108, fontSize: 10 },

            { id: "lbl_fone", type: "text", content: "FONE:", x: 135.58, y: 32, width: 15, fontSize: 9, fontStyle: "bold", color: COLORS.label_grey },
            { id: "line_fone", type: "line", x: 146.58, y: 35, width: 42, height: 0, stroke: COLORS.line_grey, strokeWidth: 0.5 },
            { id: "val_fone", type: "text", content: "{{customer.phone}}", x: 147.58, y: 32, width: 40, fontSize: 10 },

            { id: "lbl_end", type: "text", content: "ENDEREÇO:", x: MARGIN_X, y: 39, width: 20, fontSize: 9, fontStyle: "bold", color: COLORS.label_grey },
            { id: "line_end", type: "line", x: MARGIN_X + 17, y: 42, width: 104, height: 0, stroke: COLORS.line_grey, strokeWidth: 0.5 },
            { id: "val_end", type: "text", content: "{{customer.address}}", x: MARGIN_X + 18, y: 39, width: 102, fontSize: 10 },

            { id: "lbl_cep", type: "text", content: "CEP:", x: 135.58, y: 39, width: 15, fontSize: 9, fontStyle: "bold", color: COLORS.label_grey },
            { id: "line_cep", type: "line", x: 142.58, y: 42, width: 46, height: 0, stroke: COLORS.line_grey, strokeWidth: 0.5 },
            { id: "val_cep", type: "text", content: "{{customer.zip_code}}", x: 144.58, y: 39, width: 44, fontSize: 10 },

            { id: "lbl_bairro", type: "text", content: "BAIRRO:", x: MARGIN_X, y: 46, width: 20, fontSize: 9, fontStyle: "bold", color: COLORS.label_grey },
            { id: "line_bairro", type: "line", x: MARGIN_X + 13, y: 49, width: 108, height: 0, stroke: COLORS.line_grey, strokeWidth: 0.5 },
            { id: "val_bairro", type: "text", content: "{{customer.neighborhood}}", x: MARGIN_X + 14, y: 46, width: 106, fontSize: 10 },

            { id: "lbl_cidade", type: "text", content: "CIDADE:", x: 135.58, y: 46, width: 15, fontSize: 9, fontStyle: "bold", color: COLORS.label_grey },
            { id: "line_cidade", type: "line", x: 148.58, y: 49, width: 40, height: 0, stroke: COLORS.line_grey, strokeWidth: 0.5 },
            { id: "val_cidade", type: "text", content: "{{customer.city}}", x: 150.58, y: 46, width: 38, fontSize: 10 },

            { id: "lbl_ref", type: "text", content: "REFERÊNCIA:", x: MARGIN_X, y: 53, width: 20, fontSize: 9, fontStyle: "bold", color: COLORS.label_grey },
            { id: "line_ref", type: "line", x: MARGIN_X + 22, y: 56, width: 166, height: 0, stroke: COLORS.line_grey, strokeWidth: 0.5 },
            { id: "val_ref", type: "text", content: "{{customer.reference}}", x: MARGIN_X + 23, y: 53, width: 164, fontSize: 10 },

            { id: "div_client", type: "line", x: MARGIN_X, y: 62, width: CONTENT_WIDTH, height: 0, stroke: COLORS.line_grey, strokeWidth: 1 },
            
            // Delivery / Seller
            { id: "lbl_delivery", type: "text", content: "PREVISÃO DE ENTREGA   /   /", x: MARGIN_X, y: 66, width: 80, fontSize: 10, fontStyle: "bold" },
            { id: "lbl_seller", type: "text", content: "VENDEDOR(A): {{seller_name}}", x: 110, y: 66, width: 89, fontSize: 10, fontStyle: "bold", textAlign: "right" },

            // Items Table (Turbinado: Rounded Header & Categorized)
            {
                id: "items_table",
                type: "table",
                x: MARGIN_X,
                y: 74,
                width: CONTENT_WIDTH,
                groupBy: "category_name",
                headerColor: COLORS.institutional_green,
                groupBgColor: COLORS.group_beige,
                altColor: COLORS.alt_beige,
                verticalLines: true,
                borderRadius: 2, 
                cols: [
                    { label: "CÓDIGO", width: 20 },
                    { label: "DESCRIÇÃO DO PRODUTO", width: 95 },
                    { label: "QUANTIDADE", width: 22 },
                    { label: "UNITÁRIO", width: 18 },
                    { label: "TOTAL", width: 18 },
                    { label: "M3", width: 15.8 }
                ],
                tableData: {
                    dataKey: "items",
                    columns: ["product_code", "product_name", "quantity", "price", "total_price", "volume_m3"]
                }
            },

            // Footer Section (Pixel-Perfect)
            { id: "footer_line", type: "line", x: MARGIN_X, y: 260, width: CONTENT_WIDTH, height: 0, stroke: "#000000", strokeWidth: 1 },
            { id: "lbl_pay", type: "text", content: "FORMA DE PAGAMENTO", x: MARGIN_X, y: 264, fontSize: 9, fontStyle: "bold" },
            { id: "val_pay", type: "text", content: "{{payment_method}} ................... R$ {{total_amount}}", x: MARGIN_X, y: 268, width: 100, fontSize: 10, fontFamily: "Courier" },
            
            { id: "lbl_tot_prod", type: "text", content: "TOTAL DOS PRODUTOS:", x: 130, y: 264, width: 35, textAlign: "right", fontSize: 9, fontStyle: "bold" },
            { id: "val_tot_prod", type: "text", content: "R$ {{total_amount}}", x: 170.58, y: 264, width: 28, textAlign: "right", fontSize: 9 },
            
            { id: "lbl_tot_ped", type: "text", content: "TOTAL DO PEDIDO:", x: 130, y: 269, width: 35, textAlign: "right", fontSize: 9, fontStyle: "bold" },
            { id: "val_tot_ped", type: "text", content: "R$ {{total_amount}}", x: 170.58, y: 269, width: 28, textAlign: "right", fontSize: 9 },
            { id: "val_vol_ped", type: "text", content: "{{total_volume_formatted}}", x: 170.58, y: 274.5, width: 28, textAlign: "right", fontSize: 10, fontStyle: "bold" },
            
            { id: "lbl_tot_pago", type: "text", content: "TOTAL PAGO:", x: 130, y: 274, width: 35, textAlign: "right", fontSize: 11, fontStyle: "bold" },
            { id: "val_tot_pago", type: "text", content: "R$ {{total_amount}}", x: 170.58, y: 274, width: 28, textAlign: "right", fontSize: 13, fontStyle: "bold", color: COLORS.total_green }
        ]
    }]
};

export const DEFAULT_WOOD_QUOTE_TEMPLATE: PDFTemplate = {
    ...DEFAULT_WOOD_ORDER_TEMPLATE,
    name: "Orçamento Padrão - Madeireira",
    pages: [{
        ...DEFAULT_WOOD_ORDER_TEMPLATE.pages[0],
        elements: DEFAULT_WOOD_ORDER_TEMPLATE.pages[0].elements.map(el => {
            if (el.id === "order_num_label") return { ...el, content: "ORÇAMENTO Nº" };
            if (el.id === "lbl_tot_ped") return { ...el, content: "TOTAL DO ORÇAMENTO:" };
            return el;
        })
    }]
};
