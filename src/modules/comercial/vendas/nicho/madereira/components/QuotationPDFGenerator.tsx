import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import movesRusticosLogo from '@/assets/barao-moveis-rusticos-logo.jpg';

interface QuoteItem {
  id?: string;
  product_name: string;
  description?: string;
  measurement?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  unit?: string;
  image_url?: string;
}

interface QuotationPDFData {
  number: string;
  created_at: string;
  valid_until?: string;
  customer_name: string;
  contact_name?: string;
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
  delivery_terms?: string;
  observations?: string;
}

const DEFAULT_PAYMENT_TERMS = [
  'PIX: chave (telefone/CNPJ) — confirmar com o atendente',
  'Cartão de Crédito: em até 10x sem juros (sujeito à máquina)',
  'Boleto: 50% na assinatura do pedido + 50% na entrega',
];

const DEFAULT_DELIVERY_TERMS =
  'Peças a pronta entrega em até 7 dias úteis. Peças sob fabricação em até 35 dias úteis após confirmação do pedido.';

const SLOGAN = 'Seu ambiente com charme e exclusividade é no Barão!';

const fmtMoney = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const fmtDate = (d?: string) => {
  if (!d) return '-';
  try {
    return new Date(d).toLocaleDateString('pt-BR');
  } catch {
    return d;
  }
};

// Wrap text by width
const wrapText = (text: string, font: PDFFont, size: number, maxWidth: number): string[] => {
  if (!text) return [''];
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(test, size) <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        // hard-break very long words
        if (font.widthOfTextAtSize(word, size) > maxWidth) {
          let buf = '';
          for (const ch of word) {
            if (font.widthOfTextAtSize(buf + ch, size) > maxWidth) {
              lines.push(buf);
              buf = ch;
            } else buf += ch;
          }
          current = buf;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
    if (paragraphs.length > 1) lines.push('');
  }
  return lines.length ? lines : [''];
};

export const generateQuotationPDF = async (
  quotation: QuotationPDFData,
  action: 'download' | 'print' | 'open' = 'download'
): Promise<Uint8Array | Blob | void> => {
  const pdfDoc = await PDFDocument.create();
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  let page: PDFPage = pdfDoc.addPage([PAGE_W, PAGE_H]);

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  const black = rgb(0, 0, 0);
  const dark = rgb(0.1, 0.1, 0.1);
  const gray = rgb(0.45, 0.45, 0.45);
  const lineGray = rgb(0.2, 0.2, 0.2);

  const MARGIN = 36;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  let cursorY = PAGE_H - MARGIN;

  // ============ LOGO + COMPANY HEADER ============
  let logoImage = null;
  try {
    const logoBytes = await fetch(movesRusticosLogo).then((r) => r.arrayBuffer());
    logoImage = await pdfDoc.embedJpg(logoBytes);
  } catch (e) {
    console.warn('Logo not loaded', e);
  }

  const headerH = 70;
  if (logoImage) {
    const logoH = headerH;
    const ratio = logoImage.width / logoImage.height;
    const logoW = logoH * ratio;
    page.drawImage(logoImage, {
      x: MARGIN,
      y: cursorY - logoH,
      width: logoW,
      height: logoH,
    });
  }

  // Company info on the right
  const companyName = quotation.company_name || 'Barão dos Móveis Rústicos';
  const cnpj = quotation.company_cnpj ? `CNPJ: ${quotation.company_cnpj}` : '';
  const phone = quotation.company_phone ? `Telefone: ${quotation.company_phone}` : '';
  const email = quotation.company_email ? `E-mail: ${quotation.company_email}` : '';

  const rightLines: { t: string; f: PDFFont; s: number }[] = [
    { t: companyName, f: fontBold, s: 11 },
  ];
  if (cnpj) rightLines.push({ t: cnpj, f: font, s: 9 });
  if (phone) rightLines.push({ t: phone, f: font, s: 9 });
  if (email) rightLines.push({ t: email, f: font, s: 9 });

  let ry = cursorY - 12;
  rightLines.forEach((ln) => {
    const w = ln.f.widthOfTextAtSize(ln.t, ln.s);
    page.drawText(ln.t, {
      x: PAGE_W - MARGIN - w,
      y: ry,
      size: ln.s,
      font: ln.f,
      color: dark,
    });
    ry -= ln.s + 3;
  });

  cursorY -= headerH + 10;

  // separator
  page.drawLine({
    start: { x: MARGIN, y: cursorY },
    end: { x: PAGE_W - MARGIN, y: cursorY },
    thickness: 0.8,
    color: black,
  });
  cursorY -= 14;

  // ============ ORÇAMENTO Nº / DATA / VALIDADE ============
  const orcNum = `ORÇAMENTO Nº: ${quotation.number || '------'}`;
  page.drawText(orcNum, {
    x: MARGIN,
    y: cursorY,
    size: 12,
    font: fontBold,
    color: black,
  });
  cursorY -= 14;

  page.drawText(`Data: ${fmtDate(quotation.created_at)}`, {
    x: MARGIN,
    y: cursorY,
    size: 10,
    font,
    color: dark,
  });
  page.drawText(`Validade do Orçamento: ${fmtDate(quotation.valid_until)}`, {
    x: MARGIN + 180,
    y: cursorY,
    size: 10,
    font,
    color: dark,
  });
  cursorY -= 16;

  // ============ DADOS DO CLIENTE ============
  const clientLine = quotation.contact_name
    ? `${quotation.customer_name} – A/C ${quotation.contact_name}`
    : quotation.customer_name;
  page.drawText('DADOS DO CLIENTE: ', {
    x: MARGIN,
    y: cursorY,
    size: 10,
    font: fontBold,
    color: black,
  });
  const labelW = fontBold.widthOfTextAtSize('DADOS DO CLIENTE: ', 10);
  page.drawText(clientLine, {
    x: MARGIN + labelW,
    y: cursorY,
    size: 10,
    font,
    color: dark,
  });
  cursorY -= 12;

  const subInfos: string[] = [];
  if (quotation.customer_phone) subInfos.push(`Tel: ${quotation.customer_phone}`);
  if (quotation.customer_email) subInfos.push(`E-mail: ${quotation.customer_email}`);
  if (quotation.customer_document) subInfos.push(`CPF/CNPJ: ${quotation.customer_document}`);
  if (subInfos.length) {
    page.drawText(subInfos.join('   |   '), {
      x: MARGIN,
      y: cursorY,
      size: 9,
      font,
      color: gray,
    });
    cursorY -= 12;
  }
  if (quotation.customer_address) {
    page.drawText(`Endereço: ${quotation.customer_address}`, {
      x: MARGIN,
      y: cursorY,
      size: 9,
      font,
      color: gray,
    });
    cursorY -= 12;
  }

  cursorY -= 6;

  // ============ TÍTULO TABELA ============
  const titleText = 'DESCRIÇÃO DO PRODUTO/SERVIÇO';
  const ttW = fontBold.widthOfTextAtSize(titleText, 11);
  page.drawText(titleText, {
    x: (PAGE_W - ttW) / 2,
    y: cursorY,
    size: 11,
    font: fontBold,
    color: black,
  });
  cursorY -= 14;

  // ============ TABELA ============
  // 6 cols: Item | Referência | Descrição | Medida | Qtde | Vlr Unit (sum = CONTENT_W)
  const colW = [28, 90, CONTENT_W - 28 - 90 - 75 - 45 - 80, 75, 45, 80];
  const headers = ['Item', 'Referência', 'Descrição', 'Medida', 'Qtde', 'Valor Unitário'];

  const drawRowBorders = (yTop: number, yBottom: number) => {
    let x = MARGIN;
    // outer + verticals
    for (let i = 0; i <= colW.length; i++) {
      page.drawLine({
        start: { x, y: yTop },
        end: { x, y: yBottom },
        thickness: 0.6,
        color: lineGray,
      });
      if (i < colW.length) x += colW[i];
    }
    // top + bottom
    page.drawLine({
      start: { x: MARGIN, y: yTop },
      end: { x: MARGIN + CONTENT_W, y: yTop },
      thickness: 0.6,
      color: lineGray,
    });
    page.drawLine({
      start: { x: MARGIN, y: yBottom },
      end: { x: MARGIN + CONTENT_W, y: yBottom },
      thickness: 0.6,
      color: lineGray,
    });
  };

  const drawHeader = () => {
    const hH = 22;
    const yTop = cursorY;
    const yBottom = cursorY - hH;
    drawRowBorders(yTop, yBottom);
    let x = MARGIN;
    headers.forEach((h, i) => {
      const w = colW[i];
      const tw = fontBold.widthOfTextAtSize(h, 9);
      page.drawText(h, {
        x: x + (w - tw) / 2,
        y: yBottom + (hH - 9) / 2 + 1,
        size: 9,
        font: fontBold,
        color: black,
      });
      x += w;
    });
    cursorY = yBottom;
  };

  drawHeader();

  const ROW_H = 110; // tall row to fit photo

  for (let idx = 0; idx < quotation.quote_items.length; idx++) {
    const item = quotation.quote_items[idx];

    // page break check (leave room for footer ~ 220pt)
    if (cursorY - ROW_H < 240) {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      cursorY = PAGE_H - MARGIN;
      drawHeader();
    }

    const yTop = cursorY;
    const yBottom = cursorY - ROW_H;
    drawRowBorders(yTop, yBottom);

    let x = MARGIN;

    // Col 0: item index
    {
      const t = String(idx + 1);
      const tw = font.widthOfTextAtSize(t, 10);
      page.drawText(t, {
        x: x + (colW[0] - tw) / 2,
        y: yBottom + ROW_H / 2 - 4,
        size: 10,
        font,
        color: dark,
      });
      x += colW[0];
    }

    // Col 1: Referência (image)
    {
      const cellW = colW[1];
      if (item.image_url) {
        try {
          const imgBytes = await fetch(item.image_url).then((r) => r.arrayBuffer());
          let img;
          const lower = item.image_url.toLowerCase();
          if (lower.endsWith('.png')) img = await pdfDoc.embedPng(imgBytes);
          else img = await pdfDoc.embedJpg(imgBytes);
          const pad = 6;
          const maxW = cellW - pad * 2;
          const maxH = ROW_H - pad * 2;
          const ratio = img.width / img.height;
          let w = maxW;
          let h = w / ratio;
          if (h > maxH) {
            h = maxH;
            w = h * ratio;
          }
          page.drawImage(img, {
            x: x + (cellW - w) / 2,
            y: yBottom + (ROW_H - h) / 2,
            width: w,
            height: h,
          });
        } catch (e) {
          console.warn('Failed to embed item image', e);
        }
      }
      x += cellW;
    }

    // Resolve medida + clean description
    const measureRegex = /Medida:\s*([^|]+)/i;
    const rawDesc = item.description || '';
    const measureMatch = rawDesc.match(measureRegex);
    const measurement =
      (item.measurement && item.measurement.trim()) ||
      (measureMatch ? measureMatch[1].trim() : '');
    const cleanDesc = rawDesc
      .replace(measureRegex, '')
      .replace(/\|\s*\|/g, '|')
      .replace(/^\s*\|\s*/, '')
      .replace(/\s*\|\s*$/, '')
      .trim();

    // Col 2: Descrição (wrap)
    {
      const cellW = colW[2];
      const pad = 6;
      const fullDesc = [item.product_name, cleanDesc].filter(Boolean).join(' — ');
      const lines = wrapText(fullDesc, font, 9, cellW - pad * 2).slice(0, 9);
      const lineH = 11;
      const blockH = lines.length * lineH;
      let ty = yBottom + (ROW_H + blockH) / 2 - 9;
      lines.forEach((ln) => {
        page.drawText(ln, {
          x: x + pad,
          y: ty,
          size: 9,
          font,
          color: dark,
        });
        ty -= lineH;
      });
      x += cellW;
    }

    // Col 3: Medida (wrap, centered)
    {
      const cellW = colW[3];
      const pad = 4;
      const lines = wrapText(measurement, font, 9, cellW - pad * 2).slice(0, 6);
      const lineH = 11;
      const blockH = lines.length * lineH;
      let ty = yBottom + (ROW_H + blockH) / 2 - 9;
      lines.forEach((ln) => {
        const tw = font.widthOfTextAtSize(ln, 9);
        page.drawText(ln, {
          x: x + (cellW - tw) / 2,
          y: ty,
          size: 9,
          font,
          color: dark,
        });
        ty -= lineH;
      });
      x += cellW;
    }

    // Col 4: Qtde
    {
      const t = `${item.quantity} ${item.unit || 'un'}`;
      const tw = font.widthOfTextAtSize(t, 10);
      page.drawText(t, {
        x: x + (colW[4] - tw) / 2,
        y: yBottom + ROW_H / 2 - 4,
        size: 10,
        font,
        color: dark,
      });
      x += colW[4];
    }

    // Col 5: Valor Unitário
    {
      const t = fmtMoney(item.unit_price);
      const tw = fontBold.widthOfTextAtSize(t, 10);
      page.drawText(t, {
        x: x + colW[5] - tw - 6,
        y: yBottom + ROW_H / 2 - 4,
        size: 10,
        font: fontBold,
        color: black,
      });
    }

    cursorY = yBottom;
  }

  cursorY -= 14;

  // ============ TOTAL ============
  const totalLabel = 'VALOR TOTAL:';
  const totalVal = fmtMoney(quotation.total);
  const totalValW = fontBold.widthOfTextAtSize(totalVal, 12);
  const totalLabelW = fontBold.widthOfTextAtSize(totalLabel, 11);
  page.drawText(totalLabel, {
    x: PAGE_W - MARGIN - totalValW - 10 - totalLabelW,
    y: cursorY,
    size: 11,
    font: fontBold,
    color: black,
  });
  page.drawText(totalVal, {
    x: PAGE_W - MARGIN - totalValW,
    y: cursorY,
    size: 12,
    font: fontBold,
    color: black,
  });
  cursorY -= 20;

  // helper to ensure space + page break
  const ensureSpace = (need: number) => {
    if (cursorY - need < MARGIN + 40) {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      cursorY = PAGE_H - MARGIN;
    }
  };

  // ============ FORMAS DE PAGAMENTO ============
  ensureSpace(70);
  page.drawText('FORMAS DE PAGAMENTO', {
    x: MARGIN,
    y: cursorY,
    size: 10,
    font: fontBold,
    color: black,
  });
  cursorY -= 12;

  const paymentText = quotation.payment_terms?.trim();
  const paymentLines = paymentText
    ? wrapText(paymentText, font, 9, CONTENT_W)
    : DEFAULT_PAYMENT_TERMS.flatMap((l) => wrapText(`• ${l}`, font, 9, CONTENT_W));

  paymentLines.forEach((ln) => {
    ensureSpace(12);
    page.drawText(ln, { x: MARGIN, y: cursorY, size: 9, font, color: dark });
    cursorY -= 11;
  });
  cursorY -= 6;

  // ============ PRAZO DE ENTREGA ============
  ensureSpace(40);
  page.drawText('PRAZO DE ENTREGA', {
    x: MARGIN,
    y: cursorY,
    size: 10,
    font: fontBold,
    color: black,
  });
  cursorY -= 12;

  const deliveryText = quotation.delivery_terms?.trim() || DEFAULT_DELIVERY_TERMS;
  const deliveryLines = wrapText(deliveryText, font, 9, CONTENT_W);
  deliveryLines.forEach((ln) => {
    ensureSpace(12);
    page.drawText(ln, { x: MARGIN, y: cursorY, size: 9, font, color: dark });
    cursorY -= 11;
  });
  cursorY -= 10;

  // ============ OBSERVAÇÕES (opcional) ============
  if (quotation.observations?.trim()) {
    ensureSpace(40);
    page.drawText('OBSERVAÇÕES', {
      x: MARGIN,
      y: cursorY,
      size: 10,
      font: fontBold,
      color: black,
    });
    cursorY -= 12;
    const obsLines = wrapText(quotation.observations, font, 9, CONTENT_W);
    obsLines.forEach((ln) => {
      ensureSpace(12);
      page.drawText(ln, { x: MARGIN, y: cursorY, size: 9, font, color: dark });
      cursorY -= 11;
    });
    cursorY -= 8;
  }

  // ============ SLOGAN ============
  ensureSpace(30);
  const slW = fontItalic.widthOfTextAtSize(SLOGAN, 11);
  page.drawText(SLOGAN, {
    x: (PAGE_W - slW) / 2,
    y: Math.max(cursorY, MARGIN + 10),
    size: 11,
    font: fontItalic,
    color: black,
  });

  const pdfBytes = await pdfDoc.save();

  if (action === 'open' || action === 'print') {
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, '_blank');
    return;
  }

  if (action === 'download') {
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Orcamento-${quotation.number || 'sem-numero'}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return pdfBytes;
};
