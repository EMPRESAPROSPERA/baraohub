import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import baraoMadeirasLogo from '@/assets/barao-madeiras-logo.jpg';
import { calculateItemM3 } from '@/core/utils/wood-calculations';

// ============ INTERFACES ============

export interface WoodQuoteItem {
  id?: string;
  product_name: string;
  code?: string;
  material?: string; // essência
  length?: number;   // comprimento (C)
  width?: number;    // largura (L)
  height?: number;   // altura (A)
  volume_m3?: number;
  dof_required?: boolean;
  dof_number?: string | null;
  dof_color_tag?: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  unit?: string;
  description?: string;
}

const DEFAULT_DECK_THICKNESS_CM = 2;

function normalizeUnit(unit?: string | null): string {
  return String(unit || '').trim().toLowerCase();
}

function isAreaUnit(unit?: string | null): boolean {
  const normalized = normalizeUnit(unit);
  return normalized === 'm2' || normalized === 'm²';
}

function isAreaWoodItem(item: WoodQuoteItem): boolean {
  const name = String(item.product_name || '').toLowerCase();
  return isAreaUnit(item.unit) || /\b(deck|forro)\b/.test(name);
}

function isDeckItem(item: WoodQuoteItem): boolean {
  return /\bdeck\b/.test(String(item.product_name || '').toLowerCase());
}

export function hasDofTracking(item: WoodQuoteItem): boolean {
  return item.dof_required === true || !!String(item.dof_number || '').trim();
}

export function shouldShowDofVolumeColumns(items: WoodQuoteItem[]): boolean {
  return items.some(hasDofTracking);
}

export function normalizeWoodQuoteItemForPdf(item: WoodQuoteItem): WoodQuoteItem {
  const quantity = Number(item.quantity || 0);
  const areaWoodItem = isAreaWoodItem(item);
  const defaultedDeckThickness = isDeckItem(item) && !(Number(item.height) > 0)
    ? DEFAULT_DECK_THICKNESS_CM
    : undefined;
  const height = Number(item.height) > 0
    ? Number(item.height)
    : defaultedDeckThickness;
  const trackedByDof = hasDofTracking(item);
  const isDimensionalWood = !!(
    trackedByDof ||
    item.volume_m3 ||
    item.length ||
    item.width ||
    item.height ||
    areaWoodItem
  );
  const hasCompleteDimensions = !!(item.length && item.width && item.height);
  const volume = Number(item.volume_m3) > 0
    ? Number(item.volume_m3)
    : calculateItemM3({
        is_wood: isDimensionalWood,
        uom_code: areaWoodItem ? 'm2' : (hasCompleteDimensions ? 'pc' : item.unit),
        length: item.length,
        width: item.width,
        height,
        quantity,
      });
  const outputUnit = areaWoodItem
    ? 'm2'
    : (isDimensionalWood ? 'pc' : (item.unit || 'un'));

  return {
    ...item,
    quantity,
    height: height ?? item.height,
    unit: outputUnit,
    volume_m3: volume > 0 ? volume : undefined,
  };
}

export interface WoodQuotationPDFData {
  number: string;
  created_at: string;
  valid_until?: string;
  delivery_forecast?: string;
  seller_name?: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  customer_address?: string;
  customer_bairro?: string;
  customer_cep?: string;
  customer_cidade?: string;
  customer_document?: string;
  customer_reference?: string;
  company_cnpj?: string;
  company_name?: string;
  company_address?: string;
  company_phone?: string;
  quote_items: WoodQuoteItem[];
  total: number;
  discount?: number;
  payment_terms?: string;
  observations?: string;
}

// ============ CONSTANTS ============

const COMPANY_DEFAULTS = {
  name: 'BARÃO DAS MADEIRAS',
  address: 'Av. Comendador Pereira Inácio, 2240, Sorocaba - SP',
  cnpj: '00.661.616/0001-03',
  phone: '(15) 3233-2934 / (15) 99856-4609',
};

const GREEN = rgb(74 / 255, 124 / 255, 46 / 255);  // #4A7C2E
const DARK = rgb(30 / 255, 30 / 255, 30 / 255);
const WHITE = rgb(1, 1, 1);
const LIGHT_GRAY = rgb(240 / 255, 240 / 255, 240 / 255);
const BORDER_GRAY = rgb(180 / 255, 180 / 255, 180 / 255);

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 30;
const CONTENT_W = PAGE_W - MARGIN * 2;

// ============ HELPERS ============

const topY = (y: number) => PAGE_H - y;
const fmtMoney = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtNumber = (v?: number | null, digits = 2) => {
  const num = Number(v);
  if (!Number.isFinite(num) || num <= 0) return '-';
  return num.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
};

function drawText(
  page: PDFPage,
  text: string,
  x: number,
  yFromTop: number,
  size: number,
  font: PDFFont,
  color = DARK
) {
  page.drawText(text, { x, y: topY(yFromTop), size, font, color });
}

function drawTextRight(
  page: PDFPage,
  text: string,
  xRight: number,
  yFromTop: number,
  size: number,
  font: PDFFont,
  color = DARK
) {
  const w = font.widthOfTextAtSize(text, size);
  page.drawText(text, { x: xRight - w, y: topY(yFromTop), size, font, color });
}

function drawHLine(page: PDFPage, yFromTop: number, thickness = 0.5) {
  page.drawLine({
    start: { x: MARGIN, y: topY(yFromTop) },
    end: { x: PAGE_W - MARGIN, y: topY(yFromTop) },
    thickness,
    color: BORDER_GRAY,
  });
}

function drawLabelValue(
  page: PDFPage,
  label: string,
  value: string,
  x: number,
  yFromTop: number,
  fontBold: PDFFont,
  fontNormal: PDFFont,
  size = 9
) {
  const labelW = fontBold.widthOfTextAtSize(label + ' ', size);
  drawText(page, label, x, yFromTop, size, fontBold, DARK);
  drawText(page, value || '', x + labelW, yFromTop, size, fontNormal, DARK);
}

function truncateToWidth(text: string, font: PDFFont, size: number, maxWidth: number): string {
  const clean = String(text || '-').replace(/\s+/g, ' ').trim() || '-';
  if (font.widthOfTextAtSize(clean, size) <= maxWidth) return clean;
  const ellipsis = '...';
  let output = clean;
  while (output.length > 1 && font.widthOfTextAtSize(output + ellipsis, size) > maxWidth) {
    output = output.slice(0, -1);
  }
  return `${output.trimEnd()}${ellipsis}`;
}

function wrapTextToWidth(text: string, font: PDFFont, size: number, maxWidth: number, maxLines: number): string[] {
  const clean = String(text || '-').replace(/\s+/g, ' ').trim() || '-';
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    current = word;
    while (font.widthOfTextAtSize(current, size) > maxWidth && lines.length < maxLines - 1) {
      lines.push(truncateToWidth(current, font, size, maxWidth));
      current = '';
    }
    if (lines.length >= maxLines) break;
  }

  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === 0) lines.push('-');

  const limited = lines.slice(0, maxLines);
  const last = limited[limited.length - 1];
  limited[limited.length - 1] = truncateToWidth(last, font, size, maxWidth);
  return limited;
}

function drawCellText(
  page: PDFPage,
  text: string,
  x: number,
  yFromTop: number,
  width: number,
  align: ColDef['align'],
  font: PDFFont,
  color = DARK,
  size = 7,
  maxLines = 2
) {
  const padding = 3;
  const maxWidth = Math.max(8, width - padding * 2);
  const fittedSize = font.widthOfTextAtSize(String(text || '-'), size) > maxWidth && maxLines === 1
    ? Math.max(5, size - 1)
    : size;
  const lines = wrapTextToWidth(text, font, fittedSize, maxWidth, maxLines);

  lines.forEach((line, index) => {
    const lineW = font.widthOfTextAtSize(line, fittedSize);
    const tx = align === 'right'
      ? x + width - lineW - padding
      : align === 'center'
        ? x + (width - lineW) / 2
        : x + padding;
    drawText(page, line, tx, yFromTop + 8 + index * (fittedSize + 1), fittedSize, font, color);
  });
}

// ============ TABLE COLUMNS ============

interface ColDef {
  header: string;
  width: number;
  align: 'left' | 'center' | 'right';
  getValue: (item: WoodQuoteItem, index: number) => string;
}

// Sanitiza códigos auto-gerados tipo "TABUA--UN", "PONTALETE--UN", "VIGA--M3"
// removendo o sufixo de unidade. Se o resultado ficar vazio, retorna '-'.
function cleanProductCode(code?: string | null): string {
  if (!code) return '-';
  const cleaned = String(code)
    .replace(/--(UN|KG|PC|M|M2|M3|CX|PCT|BAR|L|G|MT)\s*$/i, '')
    .replace(/-+\s*$/, '')
    .trim();
  return cleaned || '-';
}

function getDofLabel(item: WoodQuoteItem): string {
  if (!item.dof_number) return '-';
  return item.dof_color_tag
    ? `${item.dof_number} (${item.dof_color_tag})`
    : item.dof_number;
}

export function getDofColorLabelForPdf(item: WoodQuoteItem): string {
  return item.dof_color_tag ? String(item.dof_color_tag) : '';
}

export function getTotalDofVolumeM3ForPdf(items: WoodQuoteItem[]): number {
  return items
    .map(normalizeWoodQuoteItemForPdf)
    .reduce((acc, item) => acc + (hasDofTracking(item) && Number(item.volume_m3) > 0 ? Number(item.volume_m3) : 0), 0);
}

function getColumns(showDofColumns: boolean): ColDef[] {
  const columns: ColDef[] = [
    { header: 'CÓDIGO', width: 55, align: 'center', getValue: (it) => cleanProductCode(it.code) },
    { header: 'ITEM', width: 30, align: 'center', getValue: (_, i) => String(i + 1) },
    { header: 'MATERIAL', width: showDofColumns ? 75 : 150, align: 'left', getValue: (it) => it.material || it.product_name || '-' },
    { header: 'C', width: 30, align: 'center', getValue: (it) => fmtNumber(it.length, 2) },
    { header: 'L', width: 30, align: 'center', getValue: (it) => fmtNumber(it.width, 2) },
    { header: 'A', width: 30, align: 'center', getValue: (it) => fmtNumber(it.height, 2) },
    { header: 'UNID.', width: 35, align: 'center', getValue: (it) => it.unit || 'm³' },
    { header: 'QUANT.', width: 40, align: 'right', getValue: (it) => String(it.quantity) },
    { header: 'TOTAL', width: 55, align: 'right', getValue: (it) => `R$ ${fmtMoney(it.total_price)}` },
  ];

  if (!showDofColumns) {
    return columns;
  }

  columns.splice(
    6,
    0,
    {
      header: 'M³',
      width: 40,
      align: 'right',
      getValue: (it) => hasDofTracking(it) && it.volume_m3 ? it.volume_m3.toFixed(3) : '-',
    },
    { header: 'DOF/COR', width: 55, align: 'center', getValue: getDofLabel }
  );

  return columns;
}

// ============ MAIN GENERATOR ============

export const generateWoodQuotationPDF = async (
  quotation: WoodQuotationPDFData,
  action: 'download' | 'print' | 'open' = 'download'
): Promise<Uint8Array | Blob> => {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Embed logo
  let logoImage: Awaited<ReturnType<typeof pdfDoc.embedJpg>> | null = null;
  try {
    const logoBytes = await fetch(baraoMadeirasLogo).then((r) => r.arrayBuffer());
    logoImage = await pdfDoc.embedJpg(logoBytes);
  } catch (e) {
    console.error('Logo embed failed', e);
  }

  const showDofColumns = shouldShowDofVolumeColumns(quotation.quote_items);
  const columns = getColumns(showDofColumns);
  const totalTableW = columns.reduce((s, c) => s + c.width, 0);
  // Scale columns to fit CONTENT_W
  const scale = CONTENT_W / totalTableW;
  const scaledCols = columns.map((c) => ({ ...c, width: c.width * scale }));

  let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
  let y = MARGIN; // y from top

  const companyName = quotation.company_name || COMPANY_DEFAULTS.name;
  const companyAddress = quotation.company_address || COMPANY_DEFAULTS.address;
  const companyCnpj = quotation.company_cnpj || COMPANY_DEFAULTS.cnpj;
  const companyPhone = quotation.company_phone || COMPANY_DEFAULTS.phone;

  // ==================== HEADER ====================
  // Green top bar
  page.drawRectangle({
    x: MARGIN,
    y: topY(y + 4),
    width: CONTENT_W,
    height: 4,
    color: GREEN,
  });
  y += 8;

  // Logo
  if (logoImage) {
    const logoH = 50;
    const logoW = 50;
    page.drawImage(logoImage, {
      x: MARGIN + 5,
      y: topY(y + logoH),
      width: logoW,
      height: logoH,
    });
  }

  // Company info centered
  const centerX = PAGE_W / 2;
  const nameSize = 16;
  const nameW = fontBold.widthOfTextAtSize(companyName, nameSize);
  drawText(page, companyName, centerX - nameW / 2, y + 10, nameSize, fontBold, GREEN);

  const infoSize = 8;
  const drawCentered = (text: string, yOff: number) => {
    const w = font.widthOfTextAtSize(text, infoSize);
    drawText(page, text, centerX - w / 2, yOff, infoSize, font, DARK);
  };

  drawCentered(companyAddress, y + 22);
  drawCentered(`CNPJ: ${companyCnpj}`, y + 32);
  drawCentered(companyPhone, y + 42);

  y += 56;
  drawHLine(page, y, 1);
  y += 6;

  // ==================== CUSTOMER SECTION ====================
  // Green section header
  page.drawRectangle({
    x: MARGIN,
    y: topY(y + 14),
    width: CONTENT_W,
    height: 14,
    color: GREEN,
  });
  const secTitle = 'DADOS DO CLIENTE';
  const secTitleW = fontBold.widthOfTextAtSize(secTitle, 9);
  drawText(page, secTitle, centerX - secTitleW / 2, y + 11, 9, fontBold, WHITE);
  y += 20;

  const halfW = CONTENT_W / 2;
  const leftX = MARGIN + 5;
  const rightX = MARGIN + halfW + 10;

  drawLabelValue(page, 'NOME:', quotation.customer_name || '', leftX, y, fontBold, font);
  drawLabelValue(page, 'FONE:', quotation.customer_phone || '', rightX, y, fontBold, font);
  y += 12;

  drawLabelValue(page, 'ENDEREÇO:', quotation.customer_address || '', leftX, y, fontBold, font);
  drawLabelValue(page, 'CEP:', quotation.customer_cep || '', rightX, y, fontBold, font);
  y += 12;

  drawLabelValue(page, 'BAIRRO:', quotation.customer_bairro || '', leftX, y, fontBold, font);
  drawLabelValue(page, 'CIDADE:', quotation.customer_cidade || '', rightX, y, fontBold, font);
  y += 12;

  drawLabelValue(page, 'REFERÊNCIA:', quotation.customer_reference || quotation.observations || '', leftX, y, fontBold, font);
  y += 8;

  drawHLine(page, y, 1);
  y += 6;

  // ==================== ORDER INFO ====================
  page.drawRectangle({
    x: MARGIN,
    y: topY(y + 14),
    width: CONTENT_W,
    height: 14,
    color: GREEN,
  });
  const orderTitle = 'DADOS DO PEDIDO';
  const orderTitleW = fontBold.widthOfTextAtSize(orderTitle, 9);
  drawText(page, orderTitle, centerX - orderTitleW / 2, y + 11, 9, fontBold, WHITE);
  y += 20;

  const createdDate = (() => {
    try { return new Date(quotation.created_at).toLocaleDateString('pt-BR'); } catch { return quotation.created_at; }
  })();
  const deliveryDate = (() => {
    if (!quotation.delivery_forecast) return '';
    try { return new Date(quotation.delivery_forecast).toLocaleDateString('pt-BR'); } catch { return quotation.delivery_forecast; }
  })();
  const validDate = (() => {
    if (!quotation.valid_until) return '';
    try { return new Date(quotation.valid_until).toLocaleDateString('pt-BR'); } catch { return quotation.valid_until; }
  })();

  drawLabelValue(page, 'PREVISÃO ENTREGA:', deliveryDate, leftX, y, fontBold, font);
  drawLabelValue(page, 'VENDEDOR(A):', quotation.seller_name || '', rightX, y, fontBold, font);
  y += 12;

  drawLabelValue(page, 'PEDIDO Nº:', quotation.number || 'RASCUNHO', leftX, y, fontBold, font);
  drawLabelValue(page, 'EMITIDO EM:', createdDate, rightX, y, fontBold, font);
  y += 8;

  drawHLine(page, y, 1);
  y += 6;

  // ==================== ITEMS TABLE ====================
  const ROW_H = 24;
  const HEADER_H = 18;

  const drawTableHeader = (pg: PDFPage, yPos: number) => {
    pg.drawRectangle({
      x: MARGIN,
      y: topY(yPos + HEADER_H),
      width: CONTENT_W,
      height: HEADER_H,
      color: GREEN,
    });

    let cx = MARGIN;
    for (const col of scaledCols) {
      drawCellText(pg, col.header, cx, yPos + 3, col.width, col.align, fontBold, WHITE, 7, 1);
      cx += col.width;
    }
    return yPos + HEADER_H + 2;
  };

  y = drawTableHeader(page, y);

  // Draw items
  for (let i = 0; i < quotation.quote_items.length; i++) {
    // Page break check
    if (y + ROW_H > PAGE_H - 80) {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      y = MARGIN;
      y = drawTableHeader(page, y);
    }

    const item = normalizeWoodQuoteItemForPdf(quotation.quote_items[i]);

    // Zebra stripe
    if (i % 2 === 0) {
      page.drawRectangle({
        x: MARGIN,
        y: topY(y + ROW_H),
        width: CONTENT_W,
        height: ROW_H,
        color: LIGHT_GRAY,
      });
    }

    // Bottom border
    page.drawLine({
      start: { x: MARGIN, y: topY(y + ROW_H) },
      end: { x: PAGE_W - MARGIN, y: topY(y + ROW_H) },
      thickness: 0.3,
      color: BORDER_GRAY,
    });

    let cx = MARGIN;
    const fontSize = 7;
    for (const col of scaledCols) {
      const val = col.getValue(item, i);
      if (col.header === 'DOF/COR' && item.dof_number && item.dof_color_tag) {
        drawCellText(page, String(item.dof_number), cx, y + 1, col.width, col.align, font, DARK, 5.5, 1);
        drawCellText(page, getDofColorLabelForPdf(item), cx, y + 9, col.width, col.align, font, DARK, 5.5, 1);
        cx += col.width;
        continue;
      }

      drawCellText(page, val, cx, y + 2, col.width, col.align, font, DARK, fontSize, col.header === 'MATERIAL' ? 2 : 1);
      cx += col.width;
    }

    y += ROW_H;
  }

  // Table bottom border
  page.drawLine({
    start: { x: MARGIN, y: topY(y) },
    end: { x: PAGE_W - MARGIN, y: topY(y) },
    thickness: 1,
    color: GREEN,
  });

  y += 10;

  // ==================== TOTALS ====================
  const discount = quotation.discount || 0;
  const subtotal = quotation.total + discount;
  const finalTotal = quotation.total;
  const totalM3 = getTotalDofVolumeM3ForPdf(quotation.quote_items);

  if (showDofColumns && totalM3 > 0) {
    drawTextRight(page, `Total m³ do pedido: ${totalM3.toFixed(3)} m³`, PAGE_W - MARGIN, y, 9, fontBold, GREEN);
    y += 14;
  }

  if (discount > 0) {
    drawTextRight(page, `Subtotal: R$ ${fmtMoney(subtotal)}`, PAGE_W - MARGIN, y, 9, font, DARK);
    y += 12;
    drawTextRight(page, `Desconto: - R$ ${fmtMoney(discount)}`, PAGE_W - MARGIN, y, 9, font, DARK);
    y += 14;
  }

  // Total box
  const totalBoxW = 200;
  const totalBoxH = 28;
  const totalBoxX = PAGE_W - MARGIN - totalBoxW;
  page.drawRectangle({
    x: totalBoxX,
    y: topY(y + totalBoxH),
    width: totalBoxW,
    height: totalBoxH,
    color: GREEN,
  });

  drawText(page, 'TOTAL:', totalBoxX + 10, y + 19, 12, fontBold, WHITE);
  drawTextRight(page, `R$ ${fmtMoney(finalTotal)}`, totalBoxX + totalBoxW - 10, y + 19, 14, fontBold, WHITE);

  y += totalBoxH + 14;

  // ==================== FOOTER INFO ====================
  if (quotation.payment_terms) {
    drawLabelValue(page, 'Forma de Pagamento:', quotation.payment_terms, leftX, y, fontBold, font);
    y += 12;
  }

  if (validDate) {
    drawLabelValue(page, 'Válido até:', validDate, leftX, y, fontBold, font);
    y += 12;
  }

  if (quotation.observations) {
    drawLabelValue(page, 'Condição/Obs:', quotation.observations, leftX, y, fontBold, font);
    y += 12;
  }

  // Bottom green bar
  page.drawRectangle({
    x: MARGIN,
    y: 20,
    width: CONTENT_W,
    height: 3,
    color: GREEN,
  });

  // ==================== SAVE & RETURN ====================
  const pdfBytes = await pdfDoc.save();

  if (action === 'open' || action === 'print') {
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, '_blank');
    return blob;
  }

  return pdfBytes;
};
