/**
 * QuotationPDFGenerator - Template Oficial Barão dos Móveis Rústicos
 *
 * Layout fiel ao template aprovado pelo cliente:
 * - Logo à esquerda + Nome da empresa centralizado em bordô
 * - Bloco de cliente com campos sublinhados (NOME, FONE, ENDEREÇO, CEP, BAIRRO, CIDADE, REFERÊNCIA)
 * - PREVISÃO ENTREGA / VENDEDOR(A) / PEDIDO Nº / EMITIDO EM
 * - Tabela com cabeçalho bordô e colunas: CÓDIGO | DESCRIÇÃO | MEDIDA | QUANT. | UNITÁRIO | TOTAL
 * - Zebra creme nas linhas
 * - Total alinhado à direita
 * - Rodapé: Forma de Pagamento / Válido até / Condição/Obs
 */

import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import movesRusticosLogo from '@/assets/barao-moveis-rusticos-logo.jpg';

// ============ INTERFACES ============

export interface QuoteItem {
  id?: string;
  product_name: string;
  description?: string;
  measurement?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  unit?: string;
  code?: string;
  image_url?: string;
}

export interface QuotationPDFData {
  number: string;
  created_at: string;
  valid_until?: string;
  delivery_forecast?: string;
  seller_name?: string;
  customer_name: string;
  contact_name?: string;
  customer_phone?: string;
  customer_email?: string;
  // Campos de endereço separados (Preferidos)
  streetLine?: string;
  neighborhood?: string;
  zipCode?: string;
  city?: string;
  state?: string;
  complement?: string;
  reference?: string;
  // Fallbacks legacy
  customer_address?: string;
  customer_bairro?: string;
  customer_cep?: string;
  customer_cidade?: string;
  customer_document?: string;
  customer_reference?: string;
  customer_full_address?: string;
  company_cnpj?: string;
  company_name?: string;
  company_address?: string;
  company_phone?: string;
  quote_items: QuoteItem[];
  total: number;
  payment_terms?: string;
  delivery_terms?: string;
  observations?: string;
  hidePrices?: boolean;
}

// ============ CONSTANTS ============

const COMPANY_DEFAULTS = {
  name: 'BARÃO DOS MÓVEIS RÚSTICOS',
  subtitle: '',
  address: 'Av. Comendador Pereira Inácio, 1650, Jd. Vergueiro , Sorocaba - SP',
  cnpj: '18.960.884/0001-91',
  phone: '(15) 99779-0816 / (15) 3232-9014',
};

// Bordô do template
const MAROON = rgb(0.45, 0.10, 0.13);     // ~ #731923
const MAROON_DARK = rgb(0.35, 0.08, 0.10);
const CREAM = rgb(0.984, 0.961, 0.894);   // ~ #FBF5E4 (zebra)
const BORDER = rgb(0.55, 0.45, 0.35);
const DARK = rgb(0.1, 0.1, 0.1);
const BLACK = rgb(0, 0, 0);

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 36;
const CONTENT_W = PAGE_W - MARGIN * 2;

// ============ HELPERS ============

const fmtMoney = (v: number) =>
  `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtDate = (d?: string) => {
  if (!d) return '';
  try {
    return new Date(d).toLocaleDateString('pt-BR');
  } catch {
    return d;
  }
};

const wrapText = (text: string, font: PDFFont, size: number, maxWidth: number): string[] => {
  if (!text) return [''];
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(test, size) <= maxWidth) cur = test;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
};

// Extrai medida e descrição limpa
const extractMeasurement = (item: QuoteItem): { measurement: string; cleanDesc: string } => {
  // Se já vier normalizado (description não é JSON), usamos direto
  const raw = item.description || '';
  if (raw && !raw.trim().startsWith('{')) {
    return { 
      measurement: item.measurement || '', 
      cleanDesc: raw 
    };
  }

  // Fallback para itens legados que ainda podem ter JSON/formato antigo
  const measureMatch = raw.match(/Medida:\s*([^|]+)/i);
  const measurement =
    (item.measurement && item.measurement.trim()) ||
    (measureMatch ? measureMatch[1].trim() : '');
  const cleanDesc = raw
    .replace(/Medida:\s*[^|]+/i, '')
    .replace(/\|\s*\|/g, '|')
    .replace(/^\s*\|\s*/, '')
    .replace(/\s*\|\s*$/, '')
    .trim();
  return { measurement, cleanDesc };
};

// ============ MAIN GENERATOR ============

// ============ SANITIZAÇÃO WINANSI ============
// StandardFonts (TimesRoman) só aceita WinAnsi-1252. Caracteres como aspas
// curvas, travessões longos, emojis ou símbolos especiais quebram o PDF
// (erro "WinAnsi cannot encode ..."). Substituímos por equivalentes ASCII.
const WINANSI_REPLACEMENTS: Record<string, string> = {
  '\u2013': '-',  // –
  '\u2014': '-',  // —
  '\u2018': "'",  // ‘
  '\u2019': "'",  // ’
  '\u201A': "'",
  '\u201B': "'",
  '\u201C': '"',  // “
  '\u201D': '"',  // ”
  '\u201E': '"',
  '\u2022': '-',  // •
  '\u2026': '...',
  '\u00A0': ' ',  // nbsp
  '\u2010': '-',
  '\u2011': '-',
  '\u2012': '-',
  '\u2212': '-',
  '\u00AD': '',   // soft hyphen
};

function safeText(input: unknown): string {
  if (input === null || input === undefined) return '';
  let s = String(input);
  // Substituições explícitas
  s = s.replace(/[\u2013\u2014\u2018\u2019\u201A\u201B\u201C\u201D\u201E\u2022\u2026\u00A0\u2010\u2011\u2012\u2212\u00AD]/g,
    (ch) => WINANSI_REPLACEMENTS[ch] ?? '');
  // Remove caracteres de controle (exceto \n \r \t)
  s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  // Remove qualquer code point fora do range WinAnsi-1252 representável
  // (emojis, CJK, etc.) — substitui por '?' para não quebrar o PDF
  s = s.replace(/[^\x09\x0A\x0D\x20-\x7E\u00A1-\u00FF\u0152\u0153\u0160\u0161\u0178\u017D\u017E\u0192\u02C6\u02DC\u2030\u2039\u203A\u20AC\u2122]/g, '?');
  return s;
}

export interface GenerateQuotationPDFOptions {
  /**
   * Rótulo do documento, exibido em destaque abaixo do cabeçalho da empresa.
   * Use 'ORÇAMENTO' para orçamentos em aberto e 'PEDIDO' para orçamentos
   * já aprovados/ganhos (gera o mesmo layout, apenas trocando o título).
   */
  documentLabel?: 'ORÇAMENTO' | 'PEDIDO' | 'ORDEM DE SERVIÇO';
}

export const generateQuotationPDF = async (
  quotation: QuotationPDFData,
  action: 'download' | 'print' | 'open' | 'silent' = 'download',
  options: GenerateQuotationPDFOptions = {}
): Promise<Uint8Array | Blob | void> => {
  const documentLabel = options.documentLabel ?? 'ORÇAMENTO';
  const pdfDoc = await PDFDocument.create();
  const rawFont = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const rawFontBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

  // Proxy seguro: intercepta widthOfTextAtSize e encodeText para sanitizar.
  const wrapFont = (f: PDFFont): PDFFont => new Proxy(f, {
    get(target, prop, receiver) {
      const orig = Reflect.get(target, prop, receiver);
      if (prop === 'widthOfTextAtSize' && typeof orig === 'function') {
        return (text: string, size: number) => orig.call(target, safeText(text), size);
      }
      if (prop === 'encodeText' && typeof orig === 'function') {
        return (text: string) => orig.call(target, safeText(text));
      }
      if (prop === 'heightAtSize' && typeof orig === 'function') {
        return (...args: unknown[]) => (orig as (...a: unknown[]) => unknown).apply(target, args);
      }
      return typeof orig === 'function' ? orig.bind(target) : orig;
    }
  });

  const font = wrapFont(rawFont);
  const fontBold = wrapFont(rawFontBold);

  let rawPage: PDFPage = pdfDoc.addPage([PAGE_W, PAGE_H]);

  // Proxy de página: sanitiza qualquer texto enviado a drawText.
  const wrapPage = (p: PDFPage): PDFPage => new Proxy(p, {
    get(target, prop, receiver) {
      const orig = Reflect.get(target, prop, receiver);
      if (prop === 'drawText' && typeof orig === 'function') {
        return (text: string, options: Parameters<PDFPage['drawText']>[1]) =>
          orig.call(target, safeText(text), options);
      }
      return typeof orig === 'function' ? orig.bind(target) : orig;
    }
  });

  let page: PDFPage = wrapPage(rawPage);

  // helper: y from top
  const topY = (yFromTop: number) => PAGE_H - yFromTop;

  let y = MARGIN;

  // ============ LOGO ============
  let logoImage = null;
  try {
    const logoBytes = await fetch(movesRusticosLogo).then((r) => r.arrayBuffer());
    logoImage = await pdfDoc.embedJpg(logoBytes);
  } catch (e) {
    console.warn('Logo not loaded', e);
  }

  const logoSize = 60;
  if (logoImage) {
    page.drawImage(logoImage, {
      x: MARGIN,
      y: topY(y + logoSize),
      width: logoSize,
      height: logoSize,
    });
  }

  // ============ COMPANY HEADER (centered) ============
  const companyName = (quotation.company_name || COMPANY_DEFAULTS.name).toUpperCase();
  const subtitle = COMPANY_DEFAULTS.subtitle;
  const address = quotation.company_address || COMPANY_DEFAULTS.address;
  const cnpj = `CNPJ: ${quotation.company_cnpj || COMPANY_DEFAULTS.cnpj}`;
  const phone = quotation.company_phone || COMPANY_DEFAULTS.phone;

  const centerX = PAGE_W / 2;

  // Nome da empresa em bordô, grande
  const nameSize = 18;
  const nameW = fontBold.widthOfTextAtSize(companyName, nameSize);
  page.drawText(companyName, {
    x: centerX - nameW / 2,
    y: topY(y + 14),
    size: nameSize,
    font: fontBold,
    color: MAROON,
  });

  // Apenas desenha o subtítulo se ele existir e não estiver contido no nome
  const shouldDrawSubtitle = subtitle && !companyName.includes(subtitle);
  
  if (shouldDrawSubtitle) {
    const subSize = 10;
    page.drawText(subtitle, {
      x: centerX + nameW / 2 + 4,
      y: topY(y + 10),
      size: subSize,
      font: fontBold,
      color: MAROON,
    });
  }

  // Linhas de endereço/cnpj/fone
  const drawCentered = (text: string, yOff: number, size: number, f: PDFFont, color = DARK) => {
    const w = f.widthOfTextAtSize(text, size);
    page.drawText(text, { x: centerX - w / 2, y: topY(yOff), size, font: f, color });
  };

  drawCentered(address, y + 28, 9, font);
  drawCentered(cnpj, y + 40, 9, font);
  drawCentered(phone, y + 52, 9, font);

  y += 64;

  // ============ RÓTULO DO DOCUMENTO (ORÇAMENTO / PEDIDO) ============
  // Centralizado, em destaque, conforme template oficial aprovado pelo cliente.
  const labelSize = 13;
  const labelW = fontBold.widthOfTextAtSize(documentLabel, labelSize);
  page.drawText(documentLabel, {
    x: centerX - labelW / 2,
    y: topY(y + 10),
    size: labelSize,
    font: fontBold,
    color: BLACK,
  });
  y += 18;

  // separador horizontal
  page.drawLine({
    start: { x: MARGIN, y: topY(y) },
    end: { x: PAGE_W - MARGIN, y: topY(y) },
    thickness: 0.6,
    color: BORDER,
  });
  y += 12;

  // ============ DADOS DO CLIENTE (campos com underline) ============
  const halfW = CONTENT_W / 2;
  const leftX = MARGIN;
  const rightX = MARGIN + halfW + 10;

  const drawFieldUnderlined = (
    label: string,
    value: string,
    x: number,
    yFromTop: number,
    fieldWidth: number
  ) => {
    const labelSize = 10;
    const valueSize = 10;
    // Label bold
    page.drawText(label, {
      x,
      y: topY(yFromTop),
      size: labelSize,
      font: fontBold,
      color: BLACK,
    });
    const labelW = fontBold.widthOfTextAtSize(label, labelSize);
    // Valor
    page.drawText(value || '', {
      x: x + labelW + 4,
      y: topY(yFromTop),
      size: valueSize,
      font,
      color: DARK,
    });
    // Underline
    page.drawLine({
      start: { x: x + labelW + 2, y: topY(yFromTop + 2) },
      end: { x: x + fieldWidth, y: topY(yFromTop + 2) },
      thickness: 0.4,
      color: BLACK,
    });
  };

  const fieldW = halfW - 5;

  drawFieldUnderlined('NOME:', quotation.customer_name || '', leftX, y, fieldW);
  drawFieldUnderlined('FONE:', quotation.customer_phone || '', rightX, y, fieldW);
  y += 18;

  // Usa preferencialmente os campos atômicos sanitizados
  drawFieldUnderlined('ENDEREÇO:', quotation.streetLine || quotation.customer_address || '', leftX, y, fieldW);
  drawFieldUnderlined('CEP:', quotation.zipCode || quotation.customer_cep || '', rightX, y, fieldW);
  y += 18;

  drawFieldUnderlined('BAIRRO:', quotation.neighborhood || quotation.customer_bairro || '', leftX, y, fieldW);
  drawFieldUnderlined('CIDADE:', quotation.city || quotation.customer_cidade || '', rightX, y, fieldW);
  y += 18;

  drawFieldUnderlined(
    'REFERÊNCIA:',
    quotation.reference || quotation.customer_reference || '',
    leftX,
    y,
    CONTENT_W
  );
  y += 14;

  // separador
  page.drawLine({
    start: { x: MARGIN, y: topY(y) },
    end: { x: PAGE_W - MARGIN, y: topY(y) },
    thickness: 0.6,
    color: BORDER,
  });
  y += 14;

  // ============ PREVISÃO ENTREGA / VENDEDOR ============
  drawFieldUnderlined(
    'PREVISÃO ENTREGA:',
    fmtDate(quotation.delivery_forecast) || 'A Combinar',
    leftX,
    y,
    fieldW
  );
  drawFieldUnderlined('VENDEDOR (A):', quotation.seller_name || '', rightX, y, fieldW);
  y += 18;

  // ============ PEDIDO Nº / EMITIDO EM ============
  drawFieldUnderlined(
    'PEDIDO Nº',
    quotation.number || 'PREVIEW',
    leftX,
    y,
    fieldW
  );
  drawFieldUnderlined('EMITIDO EM:', fmtDate(quotation.created_at) || fmtDate(new Date().toISOString()), rightX, y, fieldW);
  y += 16;

  // ============ TABELA DE ITENS ============
  // Colunas: CÓDIGO | DESCRIÇÃO | MEDIDA | QUANT. | UNITÁRIO | TOTAL
  const cols = [
    { key: 'code',    header: 'CÓDIGO',    width: 80,  align: 'left'   as const },
    { key: 'desc',    header: 'DESCRIÇÃO', width: 0,   align: 'left'   as const },
    { key: 'measure', header: 'MEDIDA',    width: 90,  align: 'center' as const },
    { key: 'qty',     header: 'QUANT.',    width: 50,  align: 'center' as const },
    ...(!quotation.hidePrices ? [
      { key: 'unit',    header: 'UNITÁRIO',  width: 75,  align: 'right'  as const },
      { key: 'total',   header: 'TOTAL',     width: 75,  align: 'right'  as const },
    ] : [])
  ];
  const fixedW = cols.reduce((s, c) => s + c.width, 0);
  cols[1].width = CONTENT_W - fixedW; // descrição flexível

  const HEADER_H = 22;
  const ROW_H = 20;
  const RADIUS = 8;
  const tableTopYFromTop = y; // y from top onde a tabela começa

  // Header (faixa bordô) com cantos arredondados no TOPO
  // Usa path SVG; pdf-lib trata coordenadas como SVG (Y para baixo) por padrão em drawSvgPath,
  // então usamos topY(...) e desenhamos o path no espaço SVG natural.
  const hTop = topY(y);                    // Y do topo do header (PDF coords - maior)
  const hBot = topY(y + HEADER_H);         // Y da base do header (PDF coords - menor)
  const hLeft = MARGIN;
  const hRight = MARGIN + CONTENT_W;
  // Path em coordenadas PDF (Y para cima), depois invertemos via 'y' base
  const headerPath =
    `M 0 ${HEADER_H} ` +
    `L 0 ${RADIUS} ` +
    `Q 0 0 ${RADIUS} 0 ` +
    `L ${CONTENT_W - RADIUS} 0 ` +
    `Q ${CONTENT_W} 0 ${CONTENT_W} ${RADIUS} ` +
    `L ${CONTENT_W} ${HEADER_H} Z`;
  page.drawSvgPath(headerPath, {
    x: hLeft,
    y: hTop,
    color: MAROON,
    borderWidth: 0,
  });

  // Separadores verticais brancos no header + textos brancos
  let cx = MARGIN;
  cols.forEach((col, idx) => {
    // Texto do header (branco/creme)
    const textW = fontBold.widthOfTextAtSize(col.header, 9);
    let tx = cx + 4;
    if (col.align === 'center') tx = cx + (col.width - textW) / 2;
    else if (col.align === 'right') tx = cx + col.width - textW - 4;
    page.drawText(col.header, {
      x: tx,
      y: topY(y + 14),
      size: 9,
      font: fontBold,
      color: CREAM,
    });
    // Linha vertical branca entre colunas
    if (idx > 0) {
      page.drawLine({
        start: { x: cx, y: topY(y + 2) },
        end: { x: cx, y: topY(y + HEADER_H - 2) },
        thickness: 0.4,
        color: CREAM,
      });
    }
    cx += col.width;
  });
  y += HEADER_H;

  // Linhas de itens
  const items = quotation.quote_items || [];
  // Garante pelo menos 4 linhas visuais (preenchimento)
  const minRows = Math.max(items.length, 4);

  for (let i = 0; i < minRows; i++) {
    const item = items[i];
    const isZebra = i % 2 === 0;

    // Conteúdo e cálculo de altura dinâmica
    let rowLines: string[] = [];
    let rowH = ROW_H;
    
    if (item) {
      const fullDesc = (item.description && item.description.trim()) || item.product_name || '';
      const padding = 6;
      const descColWidth = cols[1].width - padding * 2;
      rowLines = wrapText(fullDesc, font, 9, descColWidth);
      
      // Ajusta altura da linha se houver múltiplas linhas de descrição
      if (rowLines.length > 1) {
        rowH = Math.max(ROW_H, rowLines.length * 13 + 7);
      }
    }

    // Background zebra creme
    if (isZebra) {
      page.drawRectangle({
        x: MARGIN,
        y: topY(y + rowH),
        width: CONTENT_W,
        height: rowH,
        color: CREAM,
      });
    }

    // Bordas internas verticais
    let cellX = MARGIN;
    cols.forEach((col, idx) => {
      cellX += col.width;
      if (idx < cols.length - 1) {
        page.drawLine({
          start: { x: cellX, y: topY(y) },
          end: { x: cellX, y: topY(y + rowH) },
          thickness: 0.4,
          color: BORDER,
        });
      }
    });

    if (item) {
      const { measurement } = extractMeasurement(item);
      const cellsContent: string[] = [
        item.code || '',
        '', // Descrição tratada separadamente
        measurement || '',
        String(item.quantity || ''),
        ...(!quotation.hidePrices ? [
          fmtMoney(item.unit_price),
          fmtMoney(item.total_price),
        ] : [])
      ];

      let xCursor = MARGIN;
      cols.forEach((col, idx) => {
        const padding = 6;
        const baseSize = 9;

        if (idx === 1) {
          // Renderiza descrição com wrap
          rowLines.forEach((line, lineIdx) => {
            page.drawText(line, {
              x: xCursor + padding,
              y: topY(y + 13 + (lineIdx * 13)),
              size: baseSize,
              font,
              color: DARK,
            });
          });
        } else {
          const value = cellsContent[idx];
          const maxW = col.width - padding * 2;
          let txt = value;
          while (font.widthOfTextAtSize(txt, baseSize) > maxW && txt.length > 1) {
            txt = txt.slice(0, -1);
          }
          const tw = font.widthOfTextAtSize(txt, baseSize);
          let tx = xCursor + padding;
          if (col.align === 'center') tx = xCursor + (col.width - tw) / 2;
          else if (col.align === 'right') tx = xCursor + col.width - tw - padding;

          page.drawText(txt, {
            x: tx,
            y: topY(y + 13),
            size: baseSize,
            font,
            color: DARK,
          });
        }
        xCursor += col.width;
      });
    }

    // borda inferior da linha
    if (i < minRows - 1) {
      page.drawLine({
        start: { x: MARGIN, y: topY(y + rowH) },
        end: { x: PAGE_W - MARGIN, y: topY(y + rowH) },
        thickness: 0.4,
        color: BORDER,
      });
    }

    y += rowH;
  }

  // Borda externa da tabela (laterais + base arredondada) em bordô
  const tableTotalH = y - tableTopYFromTop;
  const outerPath =
    `M 0 0 ` +                                       // top-left
    `L 0 ${tableTotalH - RADIUS} ` +                 // lateral esquerda
    `Q 0 ${tableTotalH} ${RADIUS} ${tableTotalH} ` + // canto inf-esq
    `L ${CONTENT_W - RADIUS} ${tableTotalH} ` +      // base
    `Q ${CONTENT_W} ${tableTotalH} ${CONTENT_W} ${tableTotalH - RADIUS} ` + // canto inf-dir
    `L ${CONTENT_W} 0 Z`;                            // lateral direita e fecha
  page.drawSvgPath(outerPath, {
    x: MARGIN,
    y: topY(tableTopYFromTop),
    borderColor: MAROON,
    borderWidth: 1,
  });

  y += 16;

  // ============ TOTAIS ============
  if (!quotation.hidePrices) {
    const totalLabel = 'TOTAIS:';
    const totalValue = fmtMoney(quotation.total || 0);
    const tvW = fontBold.widthOfTextAtSize(totalValue, 12);
    const tlW = fontBold.widthOfTextAtSize(totalLabel, 11);

    page.drawText(totalLabel, {
      x: PAGE_W - MARGIN - tvW - 12 - tlW,
      y: topY(y + 12),
      size: 11,
      font: fontBold,
      color: BLACK,
    });
    page.drawText(totalValue, {
      x: PAGE_W - MARGIN - tvW,
      y: topY(y + 12),
      size: 12,
      font: fontBold,
      color: BLACK,
    });
    y += 30;
  } else {
    y += 10;
  }

  // ============ FOOTER INFO ============
  const drawFooterMultiLine = (label: string, value: string) => {
    const labelSize = 10;
    const valueSize = 10;
    const valueX = MARGIN + 130;
    const maxW = CONTENT_W - 130;
    
    page.drawText(label, {
      x: MARGIN,
      y: topY(y),
      size: labelSize,
      font: fontBold,
      color: DARK,
    });
    
    const lines = wrapText(value || '', font, valueSize, maxW);
    lines.forEach((line, idx) => {
      page.drawText(line, {
        x: valueX,
        y: topY(y + (idx * 14)),
        size: valueSize,
        font,
        color: DARK,
      });
    });
    
    y += Math.max(16, lines.length * 14 + 4);
  };

  if (!quotation.hidePrices) {
    // Agora o campo observations já contém payment_terms, notas e entrega concatenados pelo Service
    drawFooterMultiLine('Condição/Obs:', quotation.observations || '');
  }
  
  drawFooterMultiLine('Válido Até:', fmtDate(quotation.valid_until));

  // Approved Badge
  const badgeText = quotation.hidePrices ? '✓ ORDEM DE PRODUÇÃO LIBERADA' : '✓ ORÇAMENTO APROVADO';
  const badgeSize = 12;
  const badgeW = fontBold.widthOfTextAtSize(badgeText, badgeSize);
  
  page.drawRectangle({
    x: centerX - (badgeW + 40) / 2,
    y: topY(y + 35),
    width: badgeW + 40,
    height: 30,
    color: rgb(0.83, 0.93, 0.85),
    borderColor: rgb(0.16, 0.65, 0.27),
    borderWidth: 1,
  });
  
  page.drawText(badgeText, {
    x: centerX - badgeW / 2,
    y: topY(y + 24),
    size: badgeSize,
    font: fontBold,
    color: rgb(0.08, 0.34, 0.14),
  });

  // ============ SAVE & RETURN ============
  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });

  if (action === 'silent') {
    return blob;
  }

  if (action === 'open' || action === 'print') {
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, '_blank');
    return blob;
  }

  if (action === 'download') {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Orcamento-${quotation.number || 'sem-numero'}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return pdfBytes;
};
