import { PDFDocument, PDFFont, StandardFonts, rgb } from 'pdf-lib';
import baraoMadeirasLogo from '@/assets/barao-madeiras-logo.jpg';
import { formatDateLocal } from '@/core/utils/formatters';

interface WoodQuoteItem {
  id?: string;
  product_name: string;
  description?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  dof_number?: string | null;
  dof_color_tag?: string | null;
  unit?: string;
}

interface WoodQuotationPDFData {
  number: string;
  created_at: string;
  valid_until?: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  customer_address?: string;
  customer_document?: string;
  company_cnpj?: string;
  company_name?: string;
  company_tagline?: string;
  company_website?: string;
  company_phone?: string;
  company_email?: string;
  quote_items: WoodQuoteItem[];
  total: number;
  payment_terms?: string;
  observations?: string;
}

export const generateWoodQuotationPDF = async (
  quotation: WoodQuotationPDFData,
  action: 'download' | 'print' | 'open' = 'download'
): Promise<Uint8Array | Blob> => {
  const pdfDoc = await PDFDocument.create();
  let page = pdfDoc.addPage([595.28, 841.89]); // A4
  const { width: pageWidth, height: pageHeight } = page.getSize();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  // Colors
  const primaryGreen = rgb(34/255, 139/255, 34/255);
  const darkGray = rgb(51/255, 51/255, 51/255);
  const white = rgb(1, 1, 1);
  const lightGreen = rgb(232/255, 245/255, 233/255); // Background color

  const yPosition = pageHeight - 40; // pdf-lib y starts from bottom? No, standard is bottom-left (0,0). 
  // Wait, pdf-lib default coordinate system: (0,0) is bottom-left. 
  // To draw from top, we need to calculate: y = pageHeight - yFromTop.

  const topY = (y: number) => pageHeight - y;

  let currentY = 20;

  // ==================== CABEÇALHO ====================
  // Logo
  try {
    const logoImageBytes = await fetch(baraoMadeirasLogo).then((res) => res.arrayBuffer());
    // Assuming JPG based on original code import
    const logoImage = await pdfDoc.embedJpg(logoImageBytes); 
    const logoDims = logoImage.scale(0.2); // Adjust scale as needed, roughly 50x40 equivalent
    page.drawImage(logoImage, {
        x: 15,
        y: topY(currentY + 40), // y is bottom-left of image
        width: 50,
        height: 40
    });
  } catch (err) {
      console.error("Error loading logo", err);
  }

  // Company Info
  const companyName = quotation.company_name || 'Empresa não Identificada';
  page.drawText(companyName.toUpperCase(), { x: 70, y: topY(currentY + 12), size: 18, font: fontBold, color: primaryGreen });
  
  if (quotation.company_tagline) {
      page.drawText(quotation.company_tagline, { x: 70, y: topY(currentY + 19), size: 9, font: font, color: darkGray });
  }
  if (quotation.company_website) {
      page.drawText(quotation.company_website, { x: 70, y: topY(currentY + 24), size: 9, font: font, color: darkGray });
  }
  if (quotation.company_phone) {
      page.drawText(`Telefone: ${quotation.company_phone}`, { x: 70, y: topY(currentY + 29), size: 9, font: font, color: darkGray });
  }
  if (quotation.company_cnpj) {
      page.drawText(`CNPJ: ${quotation.company_cnpj}`, { x: 70, y: topY(currentY + 34), size: 9, font: font, color: darkGray });
  }

  // Proposal Box
  const proposalBoxWidth = 40;
  const proposalBoxHeight = 20;
  const proposalBoxX = pageWidth - 15 - proposalBoxWidth;
  
  page.drawRectangle({
      x: proposalBoxX,
      y: topY(currentY + proposalBoxHeight), // rect y is bottom-left
      width: proposalBoxWidth,
      height: proposalBoxHeight,
      color: primaryGreen
  });
  
  const drawCenteredText = (text: string, x: number, y: number, size: number, fontToUse: PDFFont, color = white) => {
      const textWidth = fontToUse.widthOfTextAtSize(text, size);
      page.drawText(text, { x: x - (textWidth / 2), y: topY(y), size, font: fontToUse, color });
  };

  drawCenteredText('PROPOSTA', proposalBoxX + proposalBoxWidth / 2, currentY + 6, 8, fontBold);
  drawCenteredText('COMERCIAL', proposalBoxX + proposalBoxWidth / 2, currentY + 11, 8, fontBold);
  drawCenteredText(quotation.number || 'N/A', proposalBoxX + proposalBoxWidth / 2, currentY + 17, 9, fontBold);

  currentY = 70;

  // Divider
  page.drawLine({
      start: { x: 15, y: topY(currentY) },
      end: { x: pageWidth - 15, y: topY(currentY) },
      thickness: 0.8,
      color: primaryGreen
  });

  currentY += 10;

  // ==================== DADOS DO CLIENTE ====================
  page.drawRectangle({
      x: 15,
      y: topY(currentY + 8),
      width: pageWidth - 30,
      height: 8,
      color: lightGreen
  });
  page.drawText('DADOS DO CLIENTE', { x: 20, y: topY(currentY + 5.5), size: 11, font: fontBold, color: primaryGreen });
  
  currentY += 12;

  // Customer Details
  const drawLabelValue = (label: string, value: string, xLabel: number, xValue: number, y: number) => {
    page.drawText(label, { x: xLabel, y: topY(y), size: 10, font: fontBold, color: darkGray });
    page.drawText(value, { x: xValue, y: topY(y), size: 10, font: font, color: darkGray });
  };

  drawLabelValue('Cliente:', quotation.customer_name || 'Não informado', 20, 37, currentY);
  
  currentY += 6;
  drawLabelValue('Telefone:', quotation.customer_phone || 'Não informado', 20, 40, currentY);
  
  if (quotation.customer_email) {
      drawLabelValue('Email:', quotation.customer_email, 95, 110, currentY);
  }

  currentY += 6;

  if (quotation.customer_address) {
       page.drawText('Endereço:', { x: 20, y: topY(currentY), size: 10, font: fontBold, color: darkGray });
       // Simple text wrapping for address
       const address = quotation.customer_address;
       // We can just cut it if too long for now or implement wrap. Let's assume fit for now or minimal wrap
       page.drawText(address.substring(0, 90), { x: 43, y: topY(currentY), size: 10, font: font, color: darkGray });
       if (address.length > 90) {
           currentY += 5;
           page.drawText(address.substring(90), { x: 43, y: topY(currentY), size: 10, font: font, color: darkGray });
       }
       currentY += 5; // Extra spacing if needed
  }

  currentY += 2;
  const createdDate = new Date(quotation.created_at).toLocaleDateString('pt-BR');
  drawLabelValue('Data Emissão:', createdDate, 20, 47, currentY);

  if (quotation.valid_until) {
      const validDate = formatDateLocal(quotation.valid_until);
      drawLabelValue('Validade:', validDate, 95, 117, currentY);
  }

  currentY += 6;
  if(quotation.customer_document) {
      drawLabelValue('CPF/CNPJ:', quotation.customer_document, 20, 50, currentY);
      currentY += 6;
  }

  currentY += 6;
  
  // ==================== TABELA ====================
  // Table Header
  page.drawRectangle({
      x: 15,
      y: topY(currentY + 8),
      width: pageWidth - 30,
      height: 8,
      color: lightGreen
  });
  page.drawText('Itens do Orçamento', { x: 20, y: topY(currentY + 5.5), size: 11, font: fontBold, color: primaryGreen });

  currentY += 12;

  // Table Columns
  const headers = ['Qtd', 'Código', 'Especificação', 'Cor DOF', 'Nº DOF', 'Vol/Qtd', 'V. Unit', 'Total'];
  const colWidths = [16, 30, 95, 16, 20, 16, 24, 23]; // Adjusted 'Especificação' to take remaining space if possible or match jsPDF total
  // Re-adjusting to match JS PDF total width ~180mm (roughly 510pts)
  // PDF Document unit is points (1/72 inch). A4 width is 595pt. 
  // Let's use simple proportional/fixed points. 
  // Start X = 15pt (~5mm is too small? jsPDF default unit is mm usually? code implies mm)
  // pdf-lib uses points. 1mm = 2.8346 pt.
  // 15mm margin = 42.5pt.
  // Page Width = 595pt. Usable = 510pt.
  // Converting mm widths to pts:
  const mmToPt = 2.83465;
  const marginPt = 15 * mmToPt;
  const colWidthsPt = [16, 30, 35, 16, 20, 16, 24, 23].map(w => w * mmToPt); 
  const totalTableWidth = colWidthsPt.reduce((a, b) => a + b, 0); // ~510pt

  // Draw Header Row
  const currentX = marginPt;
  const headerHeight = 20;

  page.drawRectangle({
      x: currentX,
      y: topY(currentY + headerHeight - 12), // Align visual
      width: totalTableWidth,
      height: headerHeight,
      color: primaryGreen
  });

  let hX = currentX;
  headers.forEach((h, i) => {
      const w = colWidthsPt[i];
      // Centered text in header col
      const fs = 9;
      const textW = fontBold.widthOfTextAtSize(h, fs);
      page.drawText(h, { 
          x: hX + (w - textW)/2, 
          y: topY(currentY + 6), 
          size: fs, 
          font: fontBold, 
          color: white 
      });
      hX += w;
  });

  currentY += 10; 

  // Rows
  const fontSize = 8;
  quotation.quote_items.forEach((item, index) => {
    // Check page break
    if (currentY > pageHeight - 60) {
        page = pdfDoc.addPage([595.28, 841.89]);
        currentY = 40; // Reset top margin
        // Re-draw header? Optional, for now simple list
    }

    const rowHeight = 20;
    
    // Background alternate
    if (index % 2 === 0) {
        page.drawRectangle({
            x: marginPt,
            y: topY(currentY + rowHeight - 14), 
            width: totalTableWidth,
            height: rowHeight,
            color: rgb(245/255, 250/255, 245/255)
        });
    }

    let rX = marginPt;
    const rowY = topY(currentY);

    // Prepare data
    let codeDisplay = '-';
    if (item.description) {
      try { const p = JSON.parse(item.description); codeDisplay = p.code || item.description; } catch { codeDisplay = item.description; }
    }
    const unit = item.unit || 'm³';
    const volDisplay = unit === 'm³' ? `${(item.quantity || 0).toFixed(2)} m³` : `${item.quantity} ${unit}`;
    
    // Valid values for columns
    const cols = [
        `${item.quantity} ${unit}`,
        codeDisplay.substring(0, 15), // Trucate code if long
        (item.product_name || '-').substring(0, 25), // Trucate name
        item.dof_color_tag || '_____',
        item.dof_number || '_____',
        volDisplay,
        `R$ ${item.unit_price.toFixed(2)}`,
        `R$ ${item.total_price.toFixed(2)}`
    ];

    cols.forEach((txt, i) => {
        const w = colWidthsPt[i];
        const val = String(txt);
        // Align center for most, right for prices
        const alignRight = i >= 6;
        const textW = font.widthOfTextAtSize(val, fontSize);
        const xPos = alignRight ? rX + w - textW - 5 : rX + 5;
        
        page.drawText(val, { x: xPos, y: rowY, size: fontSize, font, color: darkGray });
        rX += w;
    });

    currentY += 15;
  });

  currentY += 10;

  // ==================== TOTAL ====================
  const boxWidth = 70 * mmToPt;
  const boxX = pageWidth - marginPt - boxWidth;
  
  page.drawRectangle({
      x: boxX,
      y: topY(currentY + 22 - 10), // Adjust logic
      width: boxWidth,
      height: 30,
      color: primaryGreen
  });

  page.drawText('VALOR TOTAL:', { x: boxX + 10, y: topY(currentY + 5), size: 12, font: fontBold, color: white });
  const totalStr = `R$ ${quotation.total.toFixed(2)}`;
  const totalW = fontBold.widthOfTextAtSize(totalStr, 18);
  page.drawText(totalStr, { x: boxX + boxWidth - totalW - 10, y: topY(currentY + 15), size: 18, font: fontBold, color: white });

  currentY += 40;

  // Payment Terms
  if (quotation.payment_terms) {
      page.drawRectangle({ x: marginPt, y: topY(currentY + 8), width: pageWidth - (marginPt*2), height: 8, color: lightGreen });
      page.drawText('CONDIÇÕES DE PAGAMENTO', { x: marginPt + 5, y: topY(currentY + 5.5), size: 11, font: fontBold, color: primaryGreen });
      currentY += 15;
      page.drawText(quotation.payment_terms.substring(0, 100), { x: marginPt, y: topY(currentY), size: 10, font: font, color: darkGray });
      currentY += 15;
  }

  // Footer
  const footerY = 25;
  page.drawLine({ start: { x: marginPt, y: footerY }, end: { x: pageWidth - marginPt, y: footerY }, thickness: 0.8, color: primaryGreen });
  drawCenteredText(quotation.company_name || '', pageWidth / 2, pageHeight - footerY + 8, 9, fontBold, primaryGreen);
  if (quotation.company_tagline) {
      drawCenteredText(quotation.company_tagline, pageWidth / 2, pageHeight - footerY + 13, 8, font, darkGray);
  }

  const pdfBytes = await pdfDoc.save();

  if (action === 'open' || action === 'print') {
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
      return blob;
  }
  
  return pdfBytes;
};

