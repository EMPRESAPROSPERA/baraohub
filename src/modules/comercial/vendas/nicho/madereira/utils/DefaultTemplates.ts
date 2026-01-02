import type { PDFTemplate } from "./PDFRendererEngine";

/**
 * Template padrão do sistema Barão das Madeiras
 * Baseado no layout do WoodQuotationPDFGenerator.tsx
 */
export const getDefaultWoodTemplate = (): PDFTemplate => {
  return {
    name: "Template Padrão - Barão das Madeiras",
    pageSize: "a4",
    unit: "mm",
    elements: [
      // Logo (placeholder - usuário deve substituir)
      {
        id: "logo",
        type: "image",
        x: 15,
        y: 20,
        width: 50,
        height: 40,
        src: "", // Será preenchido pelo usuário
      },
      
      // Título "PROPOSTA COMERCIAL"
      {
        id: "title",
        type: "text",
        x: 105,
        y: 35,
        content: "PROPOSTA COMERCIAL",
        fontSize: 18,
        color: "#228B22",
        fontStyle: "bold",
        align: "center",
      },
      
      // Número da proposta
      {
        id: "proposal_number",
        type: "text",
        x: 105,
        y: 45,
        content: "Nº {{number}}",
        fontSize: 12,
        color: "#333333",
        align: "center",
      },
      
      // Linha separadora superior
      {
        id: "line_top",
        type: "line",
        x: 15,
        y: 65,
        width: 180,
        height: 0,
        lineWidth: 0.5,
        color: "#228B22",
      },
      
      // Seção Cliente
      {
        id: "label_cliente",
        type: "text",
        x: 15,
        y: 75,
        content: "DADOS DO CLIENTE",
        fontSize: 11,
        color: "#228B22",
        fontStyle: "bold",
      },
      
      {
        id: "cliente_nome",
        type: "text",
        x: 15,
        y: 82,
        content: "Nome: {{customer_name}}",
        fontSize: 10,
        color: "#333333",
      },
      
      {
        id: "cliente_telefone",
        type: "text",
        x: 15,
        y: 88,
        content: "Telefone: {{customer_phone}}",
        fontSize: 10,
        color: "#333333",
      },
      
      {
        id: "cliente_documento",
        type: "text",
        x: 15,
        y: 94,
        content: "CPF/CNPJ: {{customer_document}}",
        fontSize: 10,
        color: "#333333",
      },
      
      {
        id: "cliente_endereco",
        type: "text",
        x: 15,
        y: 100,
        content: "Endereço: {{customer_address}}",
        fontSize: 9,
        color: "#666666",
      },
      
      // Linha separadora
      {
        id: "line_mid",
        type: "line",
        x: 15,
        y: 108,
        width: 180,
        height: 0,
        lineWidth: 0.3,
        color: "#CCCCCC",
      },
      
      // Tabela de itens (Nova estrutura compatível com TableBuilder)
      {
        id: "items_table_group",
        type: "table",
        x: 15,
        y: 115,
        // Estrutura de colunas para o novo TableBuilder
        cols: [
          { label: "ITEM", width: 60 * 3.78 }, // Aprox conversão mm->px se necessário, mas o canvas usa scale
          { label: "QTD", width: 20 * 3.78 },
          { label: "DESCRIÇÃO", width: 90 * 3.78 },
          { label: "PREÇO", width: 30 * 3.78 },
          { label: "TOTAL", width: 30 * 3.78 }
        ],
        // Dados de exemplo se necessário
        tableData: {
          dataKey: "quote_items",
        },
      },
      
      // Total (posição aproximada, será ajustada após a tabela)
      {
        id: "total_label",
        type: "text",
        x: 140,
        y: 200,
        content: "VALOR TOTAL:",
        fontSize: 12,
        color: "#228B22",
        fontStyle: "bold",
        align: "right",
      },
      
      {
        id: "total_value",
        type: "text",
        x: 195,
        y: 200,
        content: "R$ {{total}}",
        fontSize: 12,
        color: "#228B22",
        fontStyle: "bold",
        align: "right",
      },
      
      // Condições de pagamento
      {
        id: "payment_label",
        type: "text",
        x: 15,
        y: 215,
        content: "CONDIÇÕES DE PAGAMENTO",
        fontSize: 10,
        color: "#228B22",
        fontStyle: "bold",
      },
      
      {
        id: "payment_terms",
        type: "text",
        x: 15,
        y: 222,
        content: "{{payment_terms}}",
        fontSize: 9,
        color: "#333333",
      },
      
      // Validade
      {
        id: "validity_label",
        type: "text",
        x: 15,
        y: 235,
        content: "VALIDADE DA PROPOSTA",
        fontSize: 10,
        color: "#228B22",
        fontStyle: "bold",
      },
      
      {
        id: "validity_date",
        type: "text",
        x: 15,
        y: 242,
        content: "Válido até: {{valid_until}}",
        fontSize: 9,
        color: "#333333",
      },
      
      // Observações
      {
        id: "notes_label",
        type: "text",
        x: 15,
        y: 255,
        content: "OBSERVAÇÕES",
        fontSize: 10,
        color: "#228B22",
        fontStyle: "bold",
      },
      
      {
        id: "notes_content",
        type: "text",
        x: 15,
        y: 262,
        content: "{{notes}}",
        fontSize: 9,
        color: "#666666",
      },
      
      // Rodapé
      {
        id: "footer_line",
        type: "line",
        x: 15,
        y: 280,
        width: 180,
        height: 0,
        lineWidth: 0.3,
        color: "#CCCCCC",
      },
      
      {
        id: "footer_text",
        type: "text",
        x: 105,
        y: 287,
        content: "Barão das Madeiras - CNPJ: {{company_cnpj}}",
        fontSize: 8,
        color: "#999999",
        align: "center",
      },
    ],
  };
};

/**
 * Template estilo "Recibo/Pedido" - Layout Compacto
 * Baseado na imagem enviada pelo usuário
 */
export const getPedidoTemplate = (): PDFTemplate => {
  return {
    name: "Modelo Pedido - Barão das Madeiras",
    pageSize: "a4",
    unit: "mm",
    elements: [
      // === CABEÇALHO ===
      // Logo (Topo Esquerda - ajustado conforme imagem)
      // Na imagem o logo está à esquerda, mas o texto "BARAO..." está à direita?
      // Não, parece que layout é: Lado Esquerdo: Info Cliente. Lado Direito: Info Empresa.
      // Vamos tentar replicar:
      
      // Lado Direito: Cabeçalho Empresa
      {
        id: "company_name",
        type: "text",
        x: 120, // Lado direito
        y: 15,
        content: "BARAO DAS MADEIRAS LTDA",
        fontSize: 16,
        color: "#000000",
        fontStyle: "bold",
      },
      {
        id: "company_details",
        type: "text",
        x: 120,
        y: 22,
        content: "ENDEREÇO DO CLIENTE\n(15) 3233-2934 / (15) 99856-4609\nObrigado pela Preferencia; Volte Sempre",
        fontSize: 10,
        color: "#000000",
      },

      // Logo (Vamos colocar um placeholder à esquerda do cabeçalho da empresa ou usar espaço vazio)
      {
        id: "logo_placeholder",
        type: "rect", // Placeholder visual
        x: 160, 
        y: 5,
        width: 30,
        height: 20,
        color: "#f0f0f0", // Cinza claro
      },
      {
        id: "logo_text",
        type: "text",
        x: 162,
        y: 12,
        content: "LOGO",
        fontSize: 8,
        color: "#999999",
      },

      // Linha separadora cabeçalho
      {
        id: "line_header",
        type: "line",
        x: 10,
        y: 45,
        width: 190,
        height: 0,
        lineWidth: 0.5,
        color: "#000000",
      },

      // === COLUNA ESQUERDA: DADOS DO CLIENTE ===
      {
        id: "client_name_label",
        type: "text",
        x: 15,
        y: 55,
        content: "NOME: {{customer_name}}",
        fontSize: 10,
        color: "#000000",
        fontStyle: "bold"
      },
      {
        id: "client_address_label",
        type: "text",
        x: 15,
        y: 62,
        content: "ENDEREÇO: {{customer_address}}",
        fontSize: 10,
        color: "#000000",
      },
      {
        id: "client_neighborhood_label",
        type: "text",
        x: 15,
        y: 69,
        content: "BAIRRO:", // Campo estático na imagem, mas poderia ser variável se tivéssemos
        fontSize: 10,
        color: "#000000",
      },
      {
        id: "client_ref_label",
        type: "text",
        x: 15,
        y: 76,
        content: "REFERENCIA:",
        fontSize: 10,
        color: "#000000",
      },

      // === COLUNA DIREITA: DADOS DO PEDIDO ===
      // Na imagem parece tabular
      {
        id: "order_num_label",
        type: "text",
        x: 120,
        y: 55,
        content: "PEDIDO Nº {{number}}",
        fontSize: 12,
        color: "#000000",
        fontStyle: "bold"
      },
      {
        id: "order_emitted_label",
        type: "text",
        x: 120,
        y: 62,
        content: "EMITIDO EM: {{created_at}}", // Precisa formatar data/hora
        fontSize: 10,
        color: "#000000",
      }, 
      {
        id: "seller_label",
        type: "text",
        x: 120,
        y: 76,
        content: "VENDEDOR(A): EDUARDO", // Hardcoded na imagem, mas idealmente variável de sistema
        fontSize: 10,
        color: "#000000",
      },
      
      // Previsão de entrega (Barra preta na imagem)
      {
         id: "delivery_bg",
         type: "rect",
         x: 10,
         y: 85,
         width: 190,
         height: 6,
         color: "#000000", // Fundo preto
      },
      {
        id: "delivery_text",
        type: "text",
        x: 12,
        y: 86.5,
        content: "PREVISÃO DE ENTREGA: {{valid_until}}", // Usando validade como data entrega aprox
        fontSize: 9, 
        color: "#FFFFFF", // Texto branco
        fontStyle: "bold"
      },

      // === TABELA DE PRODUTOS ===
      // Header da tabela é preto na imagem
      {
        id: "table_header_bg",
        type: "rect",
        x: 10,
        y: 92,
        width: 190,
        height: 6,
        color: "#000000",
      },
      // Items label row - can be removed if using table headers directly, but keep for now as decoration
      {
        id: "table_header_text",
        type: "text",
        x: 12,
        y: 93.5,
        content: "CÓDIGO   DESCRIÇÃO DO PRODUTO                                   QTD      UNITÁRIO      TOTAL",
        fontSize: 8,
        color: "#FFFFFF",
        fontStyle: "bold"
      },
      
      // A tabela dinâmica virá abaixo
      {
        id: "items_table_group",
        type: "table",
        x: 10,
        y: 100,
         // Estrutura de colunas conforme novo sistema
        cols: [
            { label: "CÓDIGO", width: 25 * 3.78 },
            { label: "DESCRIÇÃO DO PRODUTO", width: 95 * 3.78 },
            { label: "QTD", width: 20 * 3.78 },
            { label: "UNITÁRIO", width: 25 * 3.78 },
            { label: "TOTAL", width: 25 * 3.78 }
        ],
        tableData: {
          dataKey: "quote_items",
        },
      },

      // === RODAPÉ ===
      // Forma de Pagamento (Lado Esquerdo)
      {
        id: "payment_header",
        type: "text",
        x: 10,
        y: 200, // Posição fixa assumindo tabela não muito longa nessa página
        content: "FORMA DE PAGAMENTO",
        fontSize: 10,
        color: "#000000",
        fontStyle: "bold"
      },
      {
        id: "payment_value",
        type: "text",
        x: 10,
        y: 206,
        content: "{{payment_terms}} ................... R$ {{total}}", 
        fontSize: 10,
        color: "#000000",
      },

      // Totais (Lado Direito)
      {
        id: "total_box",
        type: "rect",
        x: 120,
        y: 198,
        width: 80,
        height: 25,
        color: "#f9f9f9",
      },
      {
        id: "total_products",
        type: "text",
        x: 122,
        y: 202,
        content: "TOTAL DOS PRODUTOS: R$ {{total}}",
        fontSize: 9,
        color: "#000000",
        fontStyle: "bold"
      },
       {
        id: "total_order",
        type: "text",
        x: 122,
        y: 210,
        content: "TOTAL DO PEDIDO:      R$ {{total}}",
        fontSize: 10,
        color: "#000000",
        fontStyle: "bold"
      },

      // Assinaturas
      {
        id: "line_sign_vendor",
        type: "line",
        x: 15,
        y: 250,
        width: 80,
        height: 0,
        lineWidth: 0.5,
        color: "#000000",
      },
      {
        id: "text_sign_vendor",
        type: "text",
        x: 25,
        y: 252,
        content: "ASSINATURA DO VENDEDOR",
        fontSize: 8,
        color: "#000000",
      },

      {
        id: "line_sign_client",
        type: "line",
        x: 115,
        y: 250,
        width: 80,
        height: 0,
        lineWidth: 0.5,
        color: "#000000",
      },
       {
        id: "text_sign_client",
        type: "text",
        x: 135,
        y: 252,
        content: "ASSINATURA DO CLIENTE",
        fontSize: 8,
        color: "#000000",
      },

      // Aviso legal
      {
        id: "legal_notice",
        type: "text",
        x: 15,
        y: 270,
        content: "(*) DOCUMENTO SEM VALOR FISCAL",
        fontSize: 8,
        color: "#000000",
        align: "center"
      },
    ],
  };
};
