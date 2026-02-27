import { PDFDocument, PDFFont, StandardFonts, rgb } from 'pdf-lib';

export interface PDFElement {
  id: string;
  name?: string; 
  type: 'text' | 'image' | 'rect' | 'circle' | 'line' | 'table' | 'path' | 'group' | 'folder';
  x: number;
  y: number;
  width?: number;
  height?: number;
  content?: string;
  fontSize?: number;
  color?: string; // Hex
  fontFamily?: string; 
  fontStyle?: 'normal' | 'bold' | 'italic' | 'bolditalic' | 'underline';
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  angle?: number;
  opacity?: number;
  stroke?: string; 
  strokeWidth?: number; 
  src?: string; 
  lineWidth?: number;
  fill?: boolean;
  pathData?: string; 
  objects?: PDFElement[];
  locked?: boolean;
  hidden?: boolean;
  cols?: { label: string; width: number }[]; 
  tableData?: {
    columns?: string[];
    dataKey: string; 
    columnWidths?: number[];
  };
  groupBy?: string; 
  headerColor?: string; 
  groupBgColor?: string;
  altColor?: string;
  rowColor?: string;
  verticalLines?: boolean;
  borderRadius?: number;
  showHeader?: boolean;
}

export interface PDFPage {
  elements: PDFElement[];
  pageSize: 'a4' | 'letter' | 'custom';
  orientation?: 'portrait' | 'landscape';
  width?: number; 
  height?: number; 
  bgImage?: string; 
}

export interface PDFTemplate {
  name: string;
  elements?: PDFElement[]; 
  pages?: PDFPage[]; 
  pageSize: 'a4' | 'letter' | 'custom';
  orientation?: 'portrait' | 'landscape';
  unit: 'mm' | 'pt';
  width?: number; 
  height?: number; 
}

const hexToRgb = (hex: string) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? rgb(
    parseInt(result[1], 16) / 255,
    parseInt(result[2], 16) / 255,
    parseInt(result[3], 16) / 255
  ) : rgb(0,0,0);
};

const resolveData = (path: string, data: unknown) => {
  if (!path) return undefined;
  return path.split('.').reduce((obj, key) => obj?.[key], data);
};

const injectVariables = (content: string, data: unknown) => {
  if (!content) return '';
  return String(content).replace(/{{(.*?)}}/g, (match, key) => {
    const value = resolveData(key.trim(), data);
    return value !== undefined ? String(value) : match;
  });
};

const MM_TO_PT = 2.83465;

export const generatePDFFromTemplate = async (template: PDFTemplate, data: unknown): Promise<Uint8Array> => {
  const pdfDoc = await PDFDocument.create();

  // Embed Standard Fonts
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const helveticaOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const helveticaBoldOblique = await pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique);
  
  const times = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const timesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const timesItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);
  const timesBoldItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanBoldItalic);

  const courier = await pdfDoc.embedFont(StandardFonts.Courier);
  const courierBold = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const getFont = (family?: string, style?: string): PDFFont => {
    const fam = family?.toLowerCase();
    const isBold = style?.includes('bold') || style === '700' || family === 'Times-Bold';
    const isItalic = style?.includes('italic') || style === 'italic';

    if (fam?.includes('times') || fam === 'serif' || family === 'Times-Bold') {
      if (isBold && isItalic) return timesBoldItalic;
      if (isBold) return timesBold;
      if (isItalic) return timesItalic;
      return times;
    }
    if (fam === 'courier' || fam === 'monospace') {
        if (isBold) return courierBold;
        return courier;
    }
    
    if (isBold && isItalic) return helveticaBoldOblique;
    if (isBold) return helveticaBold;
    if (isItalic) return helveticaOblique;
    return helvetica;
  };

  const drawRoundedRect = (p: unknown, x: number, y: number, w: number, h: number, r: number, color: unknown) => {
    const radius = Math.min(r, w/2, h/2);
    if (radius <= 0) {
        p.drawRectangle({ x, y, width: w, height: h, color });
        return;
    }
    p.drawRectangle({ x: x + radius, y, width: w - 2 * radius, height: h, color });
    p.drawRectangle({ x, y: y + radius, width: w, height: h - 2 * radius, color });
    
    const drawCorner = (cx: number, cy: number) => {
        p.drawCircle({ x: cx, y: cy, size: radius, color });
    };

    drawCorner(x + radius, y + radius); 
    drawCorner(x + w - radius, y + radius); 
    drawCorner(x + radius, y + h - radius); 
    drawCorner(x + w - radius, y + h - radius); 
  };

  const renderElement = async (el: PDFElement, currentPage: unknown, currentHeightPt: number) => {
    const x = el.x * MM_TO_PT;
    const color = el.color ? hexToRgb(el.color) : rgb(0, 0, 0);
    const strokeColor = el.stroke ? hexToRgb(el.stroke) : undefined;
    const opacity = el.opacity ?? 1;

    switch (el.type) {
      case 'text': {
        const fontSize = el.fontSize || 10;
        const font = getFont(el.fontFamily, el.fontStyle);
        const textContent = injectVariables(el.content || '', data);
        const lines = textContent.split(/\r?\n/);
        const lineHeight = fontSize * 1.2;

        lines.forEach((line, index) => {
            const lineY = currentHeightPt - (el.y * MM_TO_PT) - (fontSize * 0.8) - (lineHeight * index); 
            let lineX = x;
            const lineWidth = font.widthOfTextAtSize(line, fontSize);
            if (el.textAlign === 'center') lineX += ((el.width || 0) * MM_TO_PT - lineWidth) / 2;
            else if (el.textAlign === 'right') lineX += ((el.width || 0) * MM_TO_PT - lineWidth);
            
            if (line.trim() !== '' || lines.length === 1) {
                currentPage.drawText(line, { x: lineX, y: lineY, size: fontSize, font, color, opacity });
            }
        });
        break;
      }
      case 'rect': {
        const w = (el.width || 0) * MM_TO_PT;
        const h = (el.height || 0) * MM_TO_PT;
        const rectY = currentHeightPt - (el.y * MM_TO_PT) - h;
        const isFilled = el.fill !== false; 
        const fillColor = isFilled && el.color ? hexToRgb(el.color) : undefined;
        
        if (el.borderRadius) {
            drawRoundedRect(currentPage, x, rectY, w, h, el.borderRadius * MM_TO_PT, fillColor);
        } else {
            currentPage.drawRectangle({
                x, y: rectY, width: w, height: h,
                color: fillColor,
                borderColor: strokeColor || (!isFilled && el.color ? hexToRgb(el.color) : undefined),
                borderWidth: el.strokeWidth || (el.stroke ? 1 : 0),
                opacity
            });
        }
        break;
      }
      case 'line': {
        const startY = currentHeightPt - (el.y * MM_TO_PT);
        const endX = x + (el.width || 0) * MM_TO_PT;
        const endY = currentHeightPt - ((el.y + (el.height || 0)) * MM_TO_PT);
        currentPage.drawLine({
            start: { x, y: startY }, end: { x: endX, y: endY },
            thickness: el.strokeWidth || el.lineWidth || 1,
            color: strokeColor || color, opacity
        });
        break;
      }
      case 'image': {
        if (!el.src) break;
        try {
            const resolvedSrc = injectVariables(el.src, data);
            let imgBytes: Uint8Array;
            let isPng = false;
            
            if (resolvedSrc.startsWith('data:')) {
                isPng = resolvedSrc.startsWith('data:image/png');
                const base64Str = resolvedSrc.split(',')[1];
                const binary = atob(base64Str);
                imgBytes = new Uint8Array(binary.length);
                for (let i = 0; i < binary.length; i++) imgBytes[i] = binary.charCodeAt(i);
            } else {
                const response = await fetch(resolvedSrc);
                imgBytes = new Uint8Array(await (await response.blob()).arrayBuffer());
                isPng = resolvedSrc.toLowerCase().endsWith('.png');
            }
            const imgEmbed = isPng ? await pdfDoc.embedPng(imgBytes) : await pdfDoc.embedJpg(imgBytes);
            const w = (el.width || 50) * MM_TO_PT;
            const h = (el.height || 50) * MM_TO_PT;
            currentPage.drawImage(imgEmbed, { x, y: currentHeightPt - (el.y * MM_TO_PT) - h, width: w, height: h, opacity });
        } catch (e) {
            console.warn('Image embed failed', e);
        }
        break;
      }
      case 'table': {
        if (!el.tableData && !el.cols) break;
        const tableData = resolveData(el.tableData?.dataKey || 'items', data) || [];
        let items = Array.isArray(tableData) ? tableData : [];
        
        let columns: { label: string; width: number; align?: string }[] = [];
        if (el.cols) {
            columns = el.cols.map(c => ({ label: c.label, width: (c.width || 30) * MM_TO_PT, align: 'left' }));
        } else if (el.tableData?.columns) {
            const avgWidth = ((el.width || 180) * MM_TO_PT) / el.tableData.columns.length;
            columns = el.tableData.columns.map(c => ({ label: c, width: avgWidth, align: 'left' }));
        }

        if (columns.length > 0) {
            let activePage = currentPage;
            let tableY = currentHeightPt - (el.y * MM_TO_PT);
            const fontSize = 8;
            const cellPadding = 3;
            const showHeader = (el as unknown).showHeader !== false;
            const groupBy = (el as unknown).groupBy;
            const showVerticalLines = (el as unknown).verticalLines;
            const pageMarginBottom = 15 * MM_TO_PT;
            let lastGroupVal = '';

            const drawHeader = (p: unknown, ty: number) => {
                const hHeight = 15;
                const totalW = columns.reduce((a, b) => a + b.width, 0);
                const hColor = el.headerColor ? hexToRgb(el.headerColor) : rgb(1,1,1);
                
                if (el.borderRadius) drawRoundedRect(p, x, ty - hHeight, totalW, hHeight, el.borderRadius * MM_TO_PT, hColor);
                else p.drawRectangle({ x, y: ty - hHeight, width: totalW, height: hHeight, color: hColor });

                let hX = x;
                columns.forEach(col => {
                    p.drawText(col.label, { x: hX + cellPadding, y: ty - hHeight + 5, size: fontSize, font: helveticaBold, color: el.headerColor ? rgb(1,1,1) : rgb(0,0,0) });
                    if (showVerticalLines && hX > x) {
                        p.drawLine({ start: { x: hX, y: ty }, end: { x: hX, y: ty - hHeight }, color: el.headerColor ? rgb(1,1,1) : rgb(0.5,0.5,0.5), thickness: 0.5 });
                    }
                    hX += col.width;
                });
                return hHeight;
            };

            const addNewPage = () => {
                const newP = pdfDoc.addPage(activePage.getSize());
                activePage = newP;
                tableY = activePage.getHeight() - (15 * MM_TO_PT);
                tableY -= drawHeader(activePage, tableY);
            };

            if (groupBy) {
                items = [...items].sort((a, b) => String(resolveData(groupBy, a) || '').localeCompare(String(resolveData(groupBy, b) || '')));
            }

            if (showHeader) tableY -= drawHeader(activePage, tableY);

            const breakTextIntoLines = (text: string, size: number, font: PDFFont, maxWidth: number): string[] => {
                if (!text) return [''];
                const words = String(text).split(' ');
                const resLines: string[] = [];
                let currentLine = words[0];
                for (let i = 1; i < words.length; i++) {
                    const word = words[i];
                    if (font.widthOfTextAtSize(currentLine + ' ' + word, size) < maxWidth) currentLine += ' ' + word;
                    else { resLines.push(currentLine); currentLine = word; }
                }
                resLines.push(currentLine);
                return resLines;
            };

            for (let rowIndex = 0; rowIndex < items.length; rowIndex++) {
                const item = items[rowIndex];
                
                if (groupBy) {
                    const currentGroupVal = resolveData(groupBy, item) || 'Outros';
                    if (currentGroupVal !== lastGroupVal) {
                        const gHeight = 15;
                        if (tableY - gHeight < pageMarginBottom) addNewPage();
                        
                        activePage.drawRectangle({
                            x, y: tableY - gHeight, width: columns.reduce((a,b)=>a+b.width, 0), height: gHeight,
                            color: (el as unknown).groupBgColor ? hexToRgb((el as unknown).groupBgColor) : rgb(0.95, 0.9, 0.8)
                        });
                        activePage.drawText(String(currentGroupVal).toUpperCase(), { x: x + 5, y: tableY - gHeight + 4, size: 9, font: helveticaBold });
                        tableY -= gHeight;
                        lastGroupVal = currentGroupVal;
                    }
                }

                let maxLines = 1;
                const rowCells: { text: string[], x: number, width: number, align?: string }[] = [];
                let currX = x;
                columns.forEach((col, i) => {
                    const colKey = el.tableData?.columns?.[i] || '';
                    let val = '';
                    if (colKey === 'product_code' || i === 0) val = item.product_code || item.code || ''; 
                    else if (colKey === 'product_name' || i === 1) val = item.product_name || item.description || '';
                    else if (colKey === 'quantity' || i === 2) val = String(item.quantity || '0');
                    else if (colKey === 'price' || i === 3) val = item.price || '';
                    else if (colKey === 'total_price' || i === 4) val = item.total_price || '';
                    else if (colKey === 'volume_m3' || i === 5) val = item.volume_m3 ? parseFloat(item.volume_m3).toFixed(4) : '';
                    else val = String(resolveData(colKey, item) || '');

                    const lines = breakTextIntoLines(val, fontSize, helvetica, col.width - (cellPadding * 2));
                    if (lines.length > maxLines) maxLines = lines.length;
                    
                    let align = 'left';
                    if (['quantity', 'price', 'total_price', 'volume_m3'].includes(colKey) || ['qtd', 'valor', 'total', 'm3'].includes(col.label.toLowerCase())) align = 'right';
                    
                    rowCells.push({ text: lines, x: currX, width: col.width, align });
                    currX += col.width;
                });

                const rowHeight = (maxLines * (fontSize + 2)) + 6;
                if (tableY - rowHeight < pageMarginBottom) addNewPage();

                const rowColor = (rowIndex % 2 === 1 && el.altColor) ? hexToRgb(el.altColor) : (el.rowColor ? hexToRgb(el.rowColor) : rgb(1, 1, 1));
                activePage.drawRectangle({ x, y: tableY - rowHeight, width: columns.reduce((a,b)=>a+b.width, 0), height: rowHeight, color: rowColor });

                rowCells.forEach((cell) => {
                    let textY = tableY - 8;
                    cell.text.forEach(line => {
                        let textX = cell.x + cellPadding;
                        if (cell.align === 'right') textX = cell.x + cell.width - helvetica.widthOfTextAtSize(line, fontSize) - cellPadding;
                        activePage.drawText(line, { x: textX, y: textY, size: fontSize, font: helvetica, color: rgb(0,0,0) });
                        textY -= (fontSize + 2);
                    });
                });
                tableY -= rowHeight;
            }
        }
        break;
      }
    }
  };

  const pagesToRender = template.pages || [{ elements: template.elements || [], pageSize: template.pageSize || 'a4' }];
  
  for (const pageConfig of pagesToRender) {
    let [widthPt, heightPt] = [595.28, 841.89];
    if (pageConfig.pageSize === 'letter') [widthPt, heightPt] = [612, 792];
    else if (pageConfig.pageSize === 'custom' && pageConfig.width && pageConfig.height) [widthPt, heightPt] = [pageConfig.width * MM_TO_PT, pageConfig.height * MM_TO_PT];
    if (pageConfig.orientation === 'landscape') [widthPt, heightPt] = [heightPt, widthPt];
    
    const page = pdfDoc.addPage([widthPt, heightPt]);

    if (pageConfig.bgImage) {
        try {
            const img = pageConfig.bgImage.startsWith('data:image/png') ? await pdfDoc.embedPng(pageConfig.bgImage) : await pdfDoc.embedJpg(pageConfig.bgImage);
            page.drawImage(img, { x: 0, y: 0, width: widthPt, height: heightPt });
        } catch (e) { console.error('BG Image failed', e); }
    }

    for (const el of pageConfig.elements) {
        await renderElement(el, page, heightPt);
    }
  }

  return await pdfDoc.save();
};
