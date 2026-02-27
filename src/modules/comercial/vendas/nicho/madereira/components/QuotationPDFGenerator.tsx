import { PDFDocument, PDFFont, StandardFonts, rgb } from 'pdf-lib';
import movesRusticosLogo from '@/assets/barao-moveis-rusticos-logo.jpg';

interface QuoteItem {
  id?: string;
  product_name: string;
  description?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface QuotationPDFData {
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
  quote_items: QuoteItem[];
  total: number;
  payment_terms?: string;
  observations?: string;
}

export const generateQuotationPDF = async (
  quotation: QuotationPDFData,
  action: 'download' | 'print' | 'open' = 'download'
): Promise<Uint8Array | Blob | void> => {
  const pdfDoc = await PDFDocument.create();
  let page = pdfDoc.addPage([595.28, 841.89]); // A4
  const { width: pageWidth, height: pageHeight } = page.getSize();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  // Colors
  const primaryBordo = rgb(128/255, 0/255, 32/255); // #800020
  const lightBordo = rgb(242/255, 228/255, 233/255);
  const darkGray = rgb(51/255, 51/255, 51/255);
  const white = rgb(1, 1, 1);
  const lightBlue = lightBordo; 
  const primaryBlue = primaryBordo;

  const topY = (y: number) => pageHeight - y;
  let currentY = 20;

  // ==================== CABEÇALHO ====================
  try {
    const logoImageBytes = await fetch(movesRusticosLogo).then((res) => res.arrayBuffer());
    const logoImage = await pdfDoc.embedJpg(logoImageBytes);
    const logoDims = logoImage.scale(0.25); 
    page.drawImage(logoImage, {
        x: 15,
        y: topY(currentY + 35),
        width: 45,
        height: 35
    });
  } catch (err) {
      console.error("Error loading logo", err);
  }

  // Title Box
  const titleBoxWidth = 65;
  const titleBoxX = pageWidth - 15 - titleBoxWidth;
  page.drawRectangle({
      x: titleBoxX,
      y: topY(currentY + 10),
      width: titleBoxWidth,
      height: 10,
      color: primaryBlue
  });
  
  const drawCenteredText = (text: string, x: number, y: number, size: number, fontToUse: PDFFont, color = white) => {
      const textWidth = fontToUse.widthOfTextAtSize(text, size);
      page.drawText(text, { x: x - (textWidth / 2), y: topY(y), size, font: fontToUse, color });
  };

  drawCenteredText('ORÇAMENTO', titleBoxX + titleBoxWidth / 2, currentY + 7, 14, fontBold);
  drawCenteredText(quotation.number || 'N/A', titleBoxX + titleBoxWidth / 2, currentY + 18, 10, font);

  // Company Info (Right aligned)
  const drawRightText = (text: string, y: number, fontToUse: PDFFont = font) => {
      // Just fixed x for simplicity matching old code "pageWidth - 80"
      page.drawText(text, { x: pageWidth - 80, y: topY(y), size: 9, font: fontToUse, color: darkGray });
  }

  const companyName = quotation.company_name || 'Empresa não Identificada';
  drawRightText(companyName, currentY + 17, fontBold);
  if (quotation.company_cnpj) {
      drawRightText(`CNPJ: ${quotation.company_cnpj}`, currentY + 22);
  }
  if (quotation.company_phone) {
      drawRightText(`Telefone: ${quotation.company_phone}`, currentY + 27);
  }
  if (quotation.company_email) {
      drawRightText(`E-mail: ${quotation.company_email}`, currentY + 32);
  }

  currentY = 65;

  // Divider
  page.drawLine({ start: { x: 15, y: topY(currentY) }, end: { x: pageWidth - 15, y: topY(currentY) }, thickness: 0.5, color: primaryBlue });
  currentY += 10;

  // Customer Data
  page.drawRectangle({ x: 15, y: topY(currentY + 8), width: pageWidth - 30, height: 8, color: lightBlue });
  page.drawText('DADOS DO CLIENTE', { x: 20, y: topY(currentY + 5.5), size: 11, font: fontBold, color: primaryBlue });
  currentY += 12;

  const drawLabelValue = (label: string, value: string, xLabel: number, xValue: number, y: number) => {
    page.drawText(label, { x: xLabel, y: topY(y), size: 10, font: fontBold, color: darkGray });
    page.drawText(value, { x: xValue, y: topY(y), size: 10, font: font, color: darkGray });
  };

  drawLabelValue('Cliente:', quotation.customer_name, 20, 37, currentY);
  currentY += 6;

  if (quotation.customer_phone) {
      drawLabelValue('Telefone:', quotation.customer_phone, 20, 40, currentY);
  }
  if (quotation.customer_email) {
      drawLabelValue('Email:', quotation.customer_email, 90, 105, currentY);
  }
  currentY += 6;
  
  if (quotation.customer_address) {
       page.drawText('Endereço:', { x: 20, y: topY(currentY), size: 10, font: fontBold, color: darkGray });
       // Simple wrap
       const address = quotation.customer_address;
       page.drawText(address.substring(0, 90), { x: 43, y: topY(currentY), size: 10, font: font, color: darkGray });
       if (address.length > 90) {
           currentY += 5;
           page.drawText(address.substring(90), { x: 43, y: topY(currentY), size: 10, font: font, color: darkGray });
       }
       currentY += 5;
  }
  currentY += 2;

  const createdDate = new Date(quotation.created_at).toLocaleDateString('pt-BR');
  drawLabelValue('Data Emissão:', createdDate, 20, 50, currentY);

  if (quotation.valid_until) {
      const validDate = new Date(quotation.valid_until).toLocaleDateString('pt-BR');
      drawLabelValue('Validade:', validDate, 90, 110, currentY);
  }
  currentY += 6;

  if (quotation.customer_document) {
      drawLabelValue('CPF/CNPJ:', quotation.customer_document, 20, 50, currentY);
  }
  currentY += 12;

  // Table
  page.drawRectangle({ x: 15, y: topY(currentY + 8), width: pageWidth - 30, height: 8, color: lightBlue });
  page.drawText('PRODUTOS E SERVIÇOS', { x: 20, y: topY(currentY + 5.5), size: 11, font: fontBold, color: primaryBlue });
  currentY += 12;

  const headers = ['Produto/Serviço', 'Descrição', 'Qtd', 'Valor Unit.', 'Total'];
  // mm to pt conversion needed or just approximate.
  // 50mm, 60mm, 15mm, 30mm, 30mm = 185mm total (~524pt)
  const mmToPt = 2.83465;
  const colWidths = [50, 60, 15, 30, 30].map(w => w * mmToPt);
  const marginPt = 15 * mmToPt; 

  // Header Row
  page.drawRectangle({
      x: marginPt,
      y: topY(currentY + 20 - 14), 
      width: colWidths.reduce((a,b)=>a+b,0),
      height: 20,
      color: primaryBlue
  });

  let hX = marginPt;
  headers.forEach((h, i) => {
      const w = colWidths[i];
      const textW = fontBold.widthOfTextAtSize(h, 9); // Size 10 in logic but let's fit
      page.drawText(h, { x: hX + (w - textW)/2, y: topY(currentY + 6), size: 10, font: fontBold, color: white });
      hX += w;
  });
  currentY += 10;

  // Items
  quotation.quote_items.forEach((item, index) => {
      if (currentY > pageHeight - 60) {
          page = pdfDoc.addPage([595.28, 841.89]);
          currentY = 40;
      }
      
      const rowHeight = 20;
      if (index % 2 === 0) {
          page.drawRectangle({ x: marginPt, y: topY(currentY + rowHeight - 14), width: colWidths.reduce((a,b)=>a+b,0), height: rowHeight, color: rgb(245/255, 247/255, 250/255) });
      }

      const rowY = topY(currentY);
      const cols = [
          (item.product_name || '-').substring(0, 30),
          (item.description || '-').substring(0, 35),
          `${item.quantity} ${(item as unknown).unit || 'un'}`,
          `R$ ${item.unit_price.toFixed(2)}`,
          `R$ ${item.total_price.toFixed(2)}`
      ];

      let rX = marginPt;
      cols.forEach((val, i) => {
          const w = colWidths[i];
          const alignRight = i >= 3;
          const alignCenter = i === 2;
          const textW = font.widthOfTextAtSize(val, 9);
          let xPos = rX + 5;
          if (alignRight) xPos = rX + w - textW - 5;
          if (alignCenter) xPos = rX + (w - textW)/2;
          
          page.drawText(val, { x: xPos, y: rowY, size: 9, font, color: darkGray });
          rX += w;
      });
      currentY += 15; // tighter rows
  });

  currentY += 10;

  // Total Box
  const boxWidth = 65 * mmToPt;
  const boxX = pageWidth - marginPt - boxWidth;
  
  page.drawRectangle({ x: boxX, y: topY(currentY + 20), width: boxWidth, height: 20, color: lightBlue });
  page.drawRectangle({ x: boxX, y: topY(currentY + 20), width: boxWidth, height: 20, borderColor: primaryBlue, borderWidth: 0.3 }); // Outline only? No, fill + stroke
  
  page.drawText('VALOR TOTAL:', { x: boxX + 5, y: topY(currentY + 7), size: 12, font: fontBold, color: darkGray });
  page.drawText(`R$ ${quotation.total.toFixed(2)}`, { x: boxX + boxWidth - font.widthOfTextAtSize(`R$ ${quotation.total.toFixed(2)}`, 16) - 5, y: topY(currentY + 14), size: 16, font, color: primaryBlue });

  currentY += 30;

  // Payment Terms
  page.drawRectangle({ x: marginPt, y: topY(currentY + 8), width: pageWidth - marginPt*2, height: 8, color: lightBlue });
  page.drawText('CONDIÇÕES DE PAGAMENTO', { x: marginPt + 5, y: topY(currentY + 5.5), size: 11, font: fontBold, color: primaryBlue });
  currentY += 15;
  const paymentText = (quotation as unknown).payment_terms_description || quotation.payment_terms || 'A combinar';
  page.drawText(paymentText.substring(0, 100), { x: marginPt, y: topY(currentY), size: 10, font: paymentText === 'A combinar' ? fontItalic : font, color: paymentText === 'A combinar' ? rgb(0.6,0.6,0.6) : darkGray });
  currentY += 14;

  // Observations
  if (quotation.observations) {
      if (currentY > pageHeight - 60) { page = pdfDoc.addPage(); currentY = 40; }
      page.drawRectangle({ x: marginPt, y: topY(currentY + 8), width: pageWidth - marginPt*2, height: 8, color: lightBlue });
      page.drawText('OBSERVAÇÕES', { x: marginPt + 5, y: topY(currentY + 5.5), size: 11, font: fontBold, color: primaryBlue });
      currentY += 15;
      page.drawText(quotation.observations.substring(0, 150), { x: marginPt, y: topY(currentY), size: 9, font, color: darkGray });
      currentY += 20;
  }

  // Footer
  const footerY = 25;
  page.drawLine({ start: { x: marginPt, y: footerY }, end: { x: pageWidth - marginPt, y: footerY }, thickness: 0.5, color: primaryBlue });
  drawCenteredText('Este orçamento tem validade conforme data especificada. Valores sujeitos a alteração sem aviso prévio.', pageWidth/2, pageHeight - footerY + 8, 8, fontItalic, rgb(0.4,0.4,0.4));
  if (quotation.company_name) {
      drawCenteredText(quotation.company_name, pageWidth/2, pageHeight - footerY + 13, 8, fontItalic, rgb(0.4,0.4,0.4));
  }

  const pdfBytes = await pdfDoc.save();

  if (action === 'open' || action === 'print') {
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      const win = window.open(blobUrl, '_blank');
      // Print logic handled by browser usually
      return; 
  }

  // Download logic moved to caller or handled here?
  if (action === 'download') {
     const blob = new Blob([pdfBytes], { type: 'application/pdf' });
     const link = document.createElement('a');
     link.href = URL.createObjectURL(blob);
     link.download = `Orcamento-${quotation.number}.pdf`;
     document.body.appendChild(link);
     link.click();
     document.body.removeChild(link);
  }
};
