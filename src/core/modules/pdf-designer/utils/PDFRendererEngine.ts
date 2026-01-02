import { PDFDocument, rgb, StandardFonts, degrees, grayscale, PDFFont, PDFPage as LibPage } from 'pdf-lib';

export interface PDFElement {
  id: string;
  type: 'text' | 'image' | 'rect' | 'circle' | 'line' | 'table';
  x: number;
  y: number;
  width?: number;
  height?: number;
  content?: string;
  fontSize?: number;
  color?: string; // Hex e.g. #000000
  fontFamily?: string; // 'helvetica', 'times', 'courier'
  fontStyle?: 'normal' | 'bold' | 'italic' | 'bolditalic';
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  angle?: number;
  opacity?: number;
  stroke?: string; // Border color (hex)
  strokeWidth?: number; // Border thickness (mm)
  src?: string; // For images (base64)
  lineWidth?: number;
  fill?: boolean;
  cols?: { label: string; width: number }[]; // For new table builder
  tableData?: {
    columns?: string[];
    dataKey: string; // Key in data object that contains the array of items
    columnWidths?: number[];
  };
}

export interface PDFPage {
  elements: PDFElement[];
  pageSize: 'a4' | 'letter' | 'custom';
  orientation?: 'portrait' | 'landscape';
  width?: number; // in unit
  height?: number; // in unit
  bgImage?: string; // Base64 for PDF Backgrounds
}

export interface PDFTemplate {
  name: string;
  elements?: PDFElement[]; // Legacy support
  pages?: PDFPage[]; // New structure
  pageSize: 'a4' | 'letter' | 'custom'; // Default
  orientation?: 'portrait' | 'landscape'; // Default
  unit: 'mm' | 'pt';
  width?: number; // in unit (Default)
  height?: number; // in unit (Default)
}

// Helper: Hex to RGB (0-1 range for pdf-lib)
const hexToRgb = (hex: string) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? rgb(
    parseInt(result[1], 16) / 255,
    parseInt(result[2], 16) / 255,
    parseInt(result[3], 16) / 255
  ) : undefined;
};

// Helper: Resolve nested data
const resolveData = (path: string, data: any) => {
  return path.split('.').reduce((obj, key) => obj?.[key], data);
};

// Helper: Inject variables
const injectVariables = (content: string, data: any) => {
  if (!content) return '';
  return content.replace(/{{(.*?)}}/g, (match, key) => {
    const value = resolveData(key.trim(), data);
    return value !== undefined ? String(value) : match;
  });
};

// Convert mm to points (pdf-lib uses points by default, 72 dpi usually but we match existing logic)
// jsPDF default is 1mm = 2.83465pt. pdf-lib uses 1pt = 1/72 inch.
// To keep compatibility with the coordinate system (which seems to be based on mm in the UI),
// we will scale the coordinates.
const MM_TO_PT = 2.83465;

export const generatePDFFromTemplate = async (template: PDFTemplate, data: any): Promise<Uint8Array> => {
  const pdfDoc = await PDFDocument.create();

  // Load Standard Fonts
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const helveticaOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const helveticaBoldOblique = await pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique);
  const times = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const courier = await pdfDoc.embedFont(StandardFonts.Courier);

  const getFont = (family?: string, style?: string): PDFFont => {
    // Simple mapping
    if (family === 'times') return times;
    if (family === 'courier') return courier;
    
    if (style === 'bold') return helveticaBold;
    if (style === 'italic') return helveticaOblique;
    if (style === 'bolditalic') return helveticaBoldOblique;
    return helvetica;
  };

  const pagesToRender = template.pages || [{
      elements: template.elements || [],
      pageSize: template.pageSize || 'a4',
      orientation: template.orientation || 'portrait',
      width: template.width,
      height: template.height
  }];

  for (const pageConfig of pagesToRender) {
    // 1. Create Page
    let widthPt = 595.28; // A4 width in pt
    let heightPt = 841.89; // A4 height in pt

    // Determine dimensions based on pageSize (assuming mm inputs converted to pt)
    if (pageConfig.pageSize === 'custom' && pageConfig.width && pageConfig.height) {
        widthPt = pageConfig.width * MM_TO_PT;
        heightPt = pageConfig.height * MM_TO_PT;
    } else if (pageConfig.pageSize === 'letter') {
        widthPt = 612;
        heightPt = 792;
    } else {
        // A4
        widthPt = 595.28;
        heightPt = 841.89;
    }

    // Handle Orientation
    if (pageConfig.orientation === 'landscape') {
        [widthPt, heightPt] = [heightPt, widthPt];
    }

    const page = pdfDoc.addPage([widthPt, heightPt]);

    // 2. Draw Background
    if (pageConfig.bgImage) {
        try {
            let image;
            if (pageConfig.bgImage.startsWith('data:image/png')) {
                image = await pdfDoc.embedPng(pageConfig.bgImage);
            } else {
                image = await pdfDoc.embedJpg(pageConfig.bgImage);
            }
            page.drawImage(image, {
                x: 0,
                y: 0,
                width: widthPt,
                height: heightPt
            });
        } catch (e) {
            console.error('Failed to load background image', e);
        }
    }

    // 3. Render Elements
    for (const el of pageConfig.elements) {
        // Opacity is applied to color components in pdf-lib usually, or via graphics state
        // For simplicity, we assume generic opacity isn't critical or needs explicit handling
        // pdf-lib draw options support `opacity`

        const x = el.x * MM_TO_PT;
        // pdf-lib y-axis starts at bottom-left! We need to flip it from top-left (HTML/Fabric style)
        // y_pdf = page_height - y_design
        const y = heightPt - (el.y * MM_TO_PT); 
        
        // However, for objects defined by top-left, we also need to account for height
        // Text: y is baseline usually? pdf-lib drawText y is baseline. Fabric y is top-left.
        // We'll approximate.

        const color = el.color ? hexToRgb(el.color) : rgb(0, 0, 0);
        const strokeColor = el.stroke ? hexToRgb(el.stroke) : undefined;
        const opacity = el.opacity ?? 1;

        if (el.type === 'text') {
            const fontSize = el.fontSize || 10;
            const font = getFont(el.fontFamily, el.fontStyle);
            const textContent = injectVariables(el.content || '', data);
            
            // Adjust Y for text: Fabric is Top-Left, PDF-Lib is Bottom-Left Baseline
            // Simple approximation: y_pdf = pageHeight - y_fabric - fontSize (roughly)
            const textY = heightPt - (el.y * MM_TO_PT) - (fontSize * 0.8); 

            // Handle alignment (basic)
            let textX = x;
            const textWidth = font.widthOfTextAtSize(textContent, fontSize);
            
            if (el.textAlign === 'center') {
                textX += ((el.width || 0) * MM_TO_PT - textWidth) / 2;
            } else if (el.textAlign === 'right') {
                textX += ((el.width || 0) * MM_TO_PT - textWidth);
            }

            page.drawText(textContent, {
                x: textX,
                y: textY,
                size: fontSize,
                font: font,
                color: color,
                opacity: opacity,
                // rotate: degrees(el.angle || 0) // Rotation needs pivot handling
            });
        }

        if (el.type === 'rect') {
            const w = (el.width || 0) * MM_TO_PT;
            const h = (el.height || 0) * MM_TO_PT;
            
            // PDF-Lib draws rect from bottom-left
            // Fabric (x,y) is top-left.
            // Rect Bottom-Left Y = PageHeight - (FabricY + FabricHeight)
            const rectY = heightPt - (el.y * MM_TO_PT) - h;

            page.drawRectangle({
                x: x,
                y: rectY,
                width: w,
                height: h,
                color: el.fill ? color : undefined,
                borderColor: strokeColor || (el.fill ? undefined : color), // Default to fill color if no stroke defined but filled?
                borderWidth: el.strokeWidth || (el.stroke ? 1 : 0),
                opacity: opacity
            });
        }

        if (el.type === 'circle') {
            const w = (el.width || 0) * MM_TO_PT; // Diameter
            const r = w / 2;
            
            // Fabric (x,y) is top-left bounding box
            // Center X = x + r
            // Center Y (PDF) = PageHeight - (FabricY + r)
            
            const centerX = x + r;
            const centerY = heightPt - (el.y * MM_TO_PT) - r;

            // pdf-lib uses drawEllipse (or drawCircle which is wrapper) - no, use drawCircle
            page.drawCircle({
                x: centerX,
                y: centerY,
                size: r,
                color: el.fill ? color : undefined,
                borderColor: strokeColor || (el.fill ? undefined : color),
                borderWidth: el.strokeWidth || (el.stroke ? 1 : 0),
                opacity: opacity
            });
        }

        if (el.type === 'line') {
             // Fabric (x,y) to (x+w, y+h)
             // PDF Y needs flip
             
             const startX = x;
             const startY = heightPt - (el.y * MM_TO_PT);
             const endX = x + (el.width || 0) * MM_TO_PT;
             const endY = heightPt - ((el.y + (el.height || 0)) * MM_TO_PT);

             page.drawLine({
                start: { x: startX, y: startY },
                end: { x: endX, y: endY },
                thickness: el.strokeWidth || el.lineWidth || 1,
                color: strokeColor || color,
                opacity: opacity
             });
        }

        if (el.type === 'image' && el.src) {
            try {
                let imgEmbed;
                if (el.src.startsWith('data:image/png')) imgEmbed = await pdfDoc.embedPng(el.src);
                else imgEmbed = await pdfDoc.embedJpg(el.src); // Fallback to JPG logic or try/catch both

                const w = (el.width || 50) * MM_TO_PT;
                const h = (el.height || 50) * MM_TO_PT;
                const imgY = heightPt - (el.y * MM_TO_PT) - h;

                page.drawImage(imgEmbed, {
                    x: x,
                    y: imgY,
                    width: w,
                    height: h,
                    opacity: opacity
                });
            } catch (e) {
                console.warn('Image embed failed', e);
            }
        }

        if (el.type === 'table' && (el.tableData || el.cols)) {
            // Simple Table Renderer
            const items = resolveData(el.tableData?.dataKey || 'quote_items', data) || [];
            let columns: string[] = [];
            let headers: string[] = [];
            let colWidths: number[] = [];

            if (el.cols) {
                columns = el.cols.map(c => c.label);
                headers = el.cols.map(c => c.label);
                colWidths = el.cols.map(c => (c.width || 30) * MM_TO_PT); // Convert explicit width
            } else if (el.tableData?.columns) {
                columns = el.tableData.columns;
                headers = el.tableData.columns;
                const avgWidth = ((el.width || 180) * MM_TO_PT) / columns.length;
                colWidths = columns.map(() => avgWidth);
            }

            if (columns.length > 0) {
                 const startX = x;
                 let currentY = heightPt - (el.y * MM_TO_PT);
                 const fontSize = 8;
                 const cellPadding = 5;
                 
                 // Header
                 // Calculate Header Height (could be multiline but usually simple)
                 const headerHeight = 20; 
                 let currentX = startX;
                 
                 for (let i = 0; i < headers.length; i++) {
                     const w = colWidths[i];
                     page.drawRectangle({
                         x: currentX,
                         y: currentY - headerHeight,
                         width: w,
                         height: headerHeight,
                         color: rgb(34/255, 139/255, 34/255), // Green
                     });
                     page.drawText(headers[i], {
                         x: currentX + cellPadding,
                         y: currentY - headerHeight + 6,
                         size: fontSize,
                         font: helveticaBold,
                         color: rgb(1,1,1)
                     });
                     currentX += w;
                 }
                 currentY -= headerHeight;

                 // Rows
                 const breakTextIntoLines = (text: string, size: number, font: PDFFont, maxWidth: number): string[] => {
                    if (!text) return [''];
                    const words = text.split(' ');
                    const lines: string[] = [];
                    let currentLine = words[0];

                    for (let i = 1; i < words.length; i++) {
                        const word = words[i];
                        const width = font.widthOfTextAtSize(currentLine + ' ' + word, size);
                        if (width < maxWidth) {
                            currentLine += ' ' + word;
                        } else {
                            lines.push(currentLine);
                            currentLine = word;
                        }
                    }
                    lines.push(currentLine);
                    return lines;
                 };

                 items.forEach((item: any, rowIndex: number) => {
                     // 1. Calculate Row Height based on content
                     let maxLines = 1;
                     const rowData: { text: string[], x: number, width: number }[] = [];
                     
                     let checkX = startX;
                     columns.forEach((col, i) => {
                         const w = colWidths[i];
                         const key = col.toLowerCase()
                            .replace(/ /g, '_')
                            .replace('preço', 'price')
                            .replace('valor', 'price')
                            .replace('produto', 'product_name')
                            .replace('descrição', 'product_name')
                            .replace('qtd', 'quantity')
                            .replace('item', 'index')
                            .replace('total', 'total_price');
                        
                         let val = '';
                         if (key === 'index') val = (rowIndex + 1).toString();
                         else val = String(item[key] || item[col] || '');
                         
                         const lines = breakTextIntoLines(val, fontSize, helvetica, w - (cellPadding * 2));
                         if (lines.length > maxLines) maxLines = lines.length;
                         
                         rowData.push({ text: lines, x: checkX, width: w });
                         checkX += w;
                     });

                     const rowHeight = (maxLines * (fontSize + 4)) + 6; // Line height + padding

                     // 2. Draw Row Background
                     let rowX = startX;
                     if (rowIndex % 2 === 1) {
                         const totalW = colWidths.reduce((a, b) => a + b, 0);
                         page.drawRectangle({
                            x: rowX,
                            y: currentY - rowHeight,
                            width: totalW,
                            height: rowHeight,
                            color: rgb(0.95, 0.95, 0.95) 
                         });
                     } else {
                         // Draw border/grid if needed, or transparent
                         // Optionally draw vertical lines
                     }

                     // 3. Draw Text
                     rowData.forEach((cell) => {
                         let textY = currentY - 10; // Start slightly below top of cell
                         cell.text.forEach(line => {
                             page.drawText(line, {
                                 x: cell.x + cellPadding,
                                 y: textY,
                                 size: fontSize,
                                 font: helvetica,
                                 color: rgb(0,0,0)
                             });
                             textY -= (fontSize + 2);
                         });
                     });

                     currentY -= rowHeight;
                 });
            }
        }
    }
  }

  const pdfBytes = await pdfDoc.save();
  return pdfBytes;
};
