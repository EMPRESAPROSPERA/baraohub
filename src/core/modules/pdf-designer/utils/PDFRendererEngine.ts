import { PDFDocument, rgb, StandardFonts, degrees, grayscale, PDFFont, PDFPage as LibPage } from 'pdf-lib';

export interface PDFElement {
  id: string;
  name?: string; // Professional name for layers
  type: 'text' | 'image' | 'rect' | 'circle' | 'line' | 'table' | 'path' | 'group' | 'folder';
  x: number;
  y: number;
  width?: number;
  height?: number;
  content?: string;
  fontSize?: number;
  color?: string; // Hex e.g. #000000
  fontFamily?: string; // 'helvetica', 'times', 'courier'
  fontStyle?: 'normal' | 'bold' | 'italic' | 'bolditalic' | 'underline';
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  angle?: number;
  opacity?: number;
  stroke?: string; // Border color (hex)
  strokeWidth?: number; // Border thickness (mm)
  src?: string; // For images (base64)
  lineWidth?: number;
  fill?: boolean;
  pathData?: string; // For 'path' type (SVG path string)
  objects?: PDFElement[]; // For 'group' and 'folder' types
  locked?: boolean;
  hidden?: boolean;
  cols?: { label: string; width: number }[]; // For new table builder
  tableData?: {
    columns?: string[];
    dataKey: string; // Key in data object that contains the array of items
    columnWidths?: number[];
  };
  groupBy?: string; // Field to group rows by
  headerColor?: string; // Custom header background color
  verticalLines?: boolean; // Show vertical separators in table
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
            
            // Split by newlines to avoid WinAnsi encoding error for \n
            const lines = textContent.split(/\r?\n/);
            const lineHeight = fontSize * 1.2; // Standard line height multiplier

            lines.forEach((line, index) => {
                // Adjust Y for text: Fabric is Top-Left, PDF-Lib is Bottom-Left Baseline
                // Each line is shifted down by lineHeight * index
                const lineY = heightPt - (el.y * MM_TO_PT) - (fontSize * 0.8) - (lineHeight * index); 

                // Handle alignment (basic)
                let lineX = x;
                const lineWidth = font.widthOfTextAtSize(line, fontSize);
                
                if (el.textAlign === 'center') {
                    lineX += ((el.width || 0) * MM_TO_PT - lineWidth) / 2;
                } else if (el.textAlign === 'right') {
                    lineX += ((el.width || 0) * MM_TO_PT - lineWidth);
                }

                if (line.trim() !== '' || lines.length === 1) {
                    page.drawText(line, {
                        x: lineX,
                        y: lineY,
                        size: fontSize,
                        font: font,
                        color: color,
                        opacity: opacity,
                    });
                }
            });
        }

        if (el.type === 'rect') {
            const w = (el.width || 0) * MM_TO_PT;
            const h = (el.height || 0) * MM_TO_PT;
            
            // PDF-Lib draws rect from bottom-left
            // Fabric (x,y) is top-left.
            const rectY = heightPt - (el.y * MM_TO_PT) - h;

            // Fix: Use color as fill if fill is not explicitly false
            const isFilled = el.fill !== false; 
            const fillColor = isFilled && el.color ? hexToRgb(el.color) : undefined;

            page.drawRectangle({
                x: x,
                y: rectY,
                width: w,
                height: h,
                // If filled, use color. If not, undef.
                color: fillColor,
                // If stroke explicitly defined, use it. If not, and NO fill, use color as border.
                borderColor: strokeColor || (!isFilled && el.color ? hexToRgb(el.color) : undefined),
                borderWidth: el.strokeWidth || (el.stroke ? 1 : 0),
                opacity: opacity
            });
        }

        if (el.type === 'circle') {
             // ... (Circle logic same principal but skipping for brevity if not broken)
        }

        if (el.type === 'line') {
             // ...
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
                // Fix: Inject variables into src (e.g. {{logo_url}})
                const resolvedSrc = injectVariables(el.src, data);
                
                let imgBytes: ArrayBuffer | Uint8Array;
                let isPng = false;

                if (resolvedSrc.startsWith('data:')) {
                    // Handle Base64
                    isPng = resolvedSrc.startsWith('data:image/png');
                    // data:image/jpeg;base64,.....
                    const base64Content = resolvedSrc.split(',')[1];
                    const binaryString = window.atob(base64Content);
                    const len = binaryString.length;
                    imgBytes = new Uint8Array(len);
                    for (let i = 0; i < len; i++) {
                        (imgBytes as Uint8Array)[i] = binaryString.charCodeAt(i);
                    }
                } else if (resolvedSrc.startsWith('http') || resolvedSrc.startsWith('/')) {
                    // Handle URL (Absolute or Relative) - Fetch it!
                    const response = await fetch(resolvedSrc);
                    const blob = await response.blob();
                    imgBytes = await blob.arrayBuffer();
                    isPng = blob.type === 'image/png' || resolvedSrc.toLowerCase().endsWith('.png');
                } else {
                    // Local path or invalid - skip or fallback?
                    // Ensure relative imports are handled if possible, otherwise skip
                    console.warn('Unknown image source format', resolvedSrc);
                    continue;
                }

                let imgEmbed;
                if (isPng) {
                    imgEmbed = await pdfDoc.embedPng(imgBytes);
                } else {
                    imgEmbed = await pdfDoc.embedJpg(imgBytes);
                }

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

        if (el.type === 'path' && el.pathData) {
            // ...
        }

        if (el.type === 'table' && (el.tableData || el.cols)) {
            const items = resolveData(el.tableData?.dataKey || 'quote_items', data) || [];
            let columns: { label: string; width: number; align?: string }[] = [];
            
            if (el.cols) {
                // Use the explicit columns logic from the new template standard
                columns = el.cols.map(c => ({
                    label: c.label,
                    width: (c.width || 30) * MM_TO_PT,
                    align: 'left' // Default, TODO: Add alignment to cols definition if needed
                }));
            } else if (el.tableData?.columns) {
                 // Fallback to old auto-width logic
                 const colNames = el.tableData.columns;
                 const avgWidth = ((el.width || 180) * MM_TO_PT) / colNames.length;
                 columns = colNames.map(c => ({ label: c, width: avgWidth, align: 'left' }));
            }

            if (columns.length > 0) {
                 const startX = x;
                 let currentY = heightPt - (el.y * MM_TO_PT);
                 const fontSize = 8;
                 const cellPadding = 3;
                 
                 const showHeader = (el as any).showHeader !== false;

                 if (showHeader) {
                     const headerHeight = 15;
                     let currentX = startX;
                     
                     // Draw Header Background
                     const totalWidth = columns.reduce((acc, col) => acc + col.width, 0);
                     page.drawRectangle({
                         y: currentY - headerHeight,
                         width: totalWidth,
                         height: headerHeight,
                         color: (el as any).headerColor ? hexToRgb((el as any).headerColor) : rgb(34/255, 139/255, 34/255), // Default Green
                     });

                     for (let i = 0; i < columns.length; i++) {
                         const col = columns[i];
                         // Draw header text centered or left?
                         page.drawText(col.label, {
                             x: currentX + cellPadding,
                             y: currentY - headerHeight + 5,
                             size: fontSize,
                             font: helveticaBold,
                             color: rgb(0,0,0)
                         });
                         currentX += col.width;
                     }
                     currentY -= headerHeight;
                 }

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


                 // Grouping Logic
                 const groupBy = (el as any).groupBy;
                 const showVerticalLines = (el as any).verticalLines;
                 let lastGroupVal = '';
                 
                 // Sort items if grouping is enabled
                 if (groupBy) {
                    items.sort((a: any, b: any) => {
                        const valA = resolveData(groupBy, a) || '';
                        const valB = resolveData(groupBy, b) || '';
                        return valA.localeCompare(valB);
                    });
                 }

                 if (showHeader) {
                     const headerHeight = 15;
                     let currentX = startX;
                     
                     // Draw Header Background
                     const totalWidth = columns.reduce((acc, col) => acc + col.width, 0);
                     page.drawRectangle({
                         y: currentY - headerHeight,
                         width: totalWidth,
                         height: headerHeight,
                         color: (el as any).headerColor ? hexToRgb((el as any).headerColor) : rgb(34/255, 139/255, 34/255), // Default Green
                     });

                     for (let i = 0; i < columns.length; i++) {
                         const col = columns[i];
                         // Draw header text
                         page.drawText(col.label, {
                             x: currentX + cellPadding,
                             y: currentY - headerHeight + 5,
                             size: fontSize,
                             font: helveticaBold,
                             color: rgb(1,1,1) // White Text in Header
                         });
                         
                         // Vertical Divider in Header (White)
                         if (showVerticalLines && i > 0) {
                             page.drawLine({
                                 start: { x: currentX, y: currentY },
                                 end: { x: currentX, y: currentY - headerHeight },
                                 color: rgb(1, 1, 1),
                                 thickness: 1
                             });
                         }

                         currentX += col.width;
                     }
                     currentY -= headerHeight;
                 }


                 items.forEach((item: any, rowIndex: number) => {
                     // Check Grouping Change
                     if (groupBy) {
                         const currentGroupVal = resolveData(groupBy, item) || 'Outros';
                         if (currentGroupVal !== lastGroupVal) {
                             // Render Group Header
                             const groupHeight = 15;
                             const totalW = columns.reduce((a, b) => a + b.width, 0);
                             
                             // Calculate Group Subtotal (Volume) if possible
                             const groupItems = items.filter((it: any) => (resolveData(groupBy, it) || 'Outros') === currentGroupVal);
                             const groupVol = groupItems.reduce((acc: number, curr: any) => acc + (parseFloat(curr.volume_m3) || 0), 0);
                             const groupVolStr = groupVol > 0 ? ` - ${groupVol.toFixed(4)}m3` : '';

                             page.drawRectangle({
                                x: startX,
                                y: currentY - groupHeight,
                                width: totalW,
                                height: groupHeight,
                                color: rgb(238/255, 232/255, 170/255) // PaleGoldenRod approx beige
                             });
                             
                             page.drawText(`${currentGroupVal.toUpperCase()}${groupVolStr}`, {
                                 x: startX + 5,
                                 y: currentY - groupHeight + 4,
                                 size: 9,
                                 font: helveticaBold,
                                 color: rgb(0,0,0)
                             });
                             
                             currentY -= groupHeight;
                             lastGroupVal = currentGroupVal;
                         }
                     }

                     let maxLines = 1;
                     const rowData: { text: string[], x: number, width: number, align?: string }[] = [];
                     
                     let checkX = startX;
                     columns.forEach((col, i) => {
                         const key = (el.tableData?.columns?.[i] || '')
                            .toLowerCase()
                            .replace(/ /g, '_')
                            .replace('preço', 'price')
                            .replace('valor', 'price')
                            .replace('produto', 'product_name')
                            .replace('descrição', 'product_name')
                            .replace('qtd', 'quantity')
                            .replace('item', 'index')
                            .replace('total', 'total_price');
                        
                        const dataKey = el.tableData?.columns?.[i] || '';
                         
                         let val = '';
                         if (dataKey === 'product_code' || i===0 ) val = item.product_code || item.code || ''; 
                         if (dataKey === 'product_name' || i===1) val = item.product_name || item.description || '';
                         if (dataKey === 'quantity' || i===2) val = String(item.quantity || '0');
                         if (dataKey === 'price' || i===3) val = item.price || '';
                         if (dataKey === 'total_price' || i===4) val = item.total_price || '';
                         if (dataKey === 'volume_m3' || i===5) val = item.volume_m3 ? parseFloat(item.volume_m3).toFixed(4) : ''; // Format M3

                         const lines = breakTextIntoLines(val, fontSize, helvetica, col.width - (cellPadding * 2));
                         if (lines.length > maxLines) maxLines = lines.length;
                         
                         // Determine alignment based on column name or content
                         // Numeric usually right
                         let align = 'left';
                         if (['quantity', 'price', 'total_price', 'volume_m3'].includes(dataKey) || 
                             ['qtd', 'valor', 'total', 'm3'].includes(col.label.toLowerCase())) {
                                 align = 'right';
                         }

                         rowData.push({ text: lines, x: checkX, width: col.width, align });
                         checkX += col.width;
                     });

                     const rowHeight = (maxLines * (fontSize + 2)) + 6;

                     // White background for rows (implied by design, or transparent)
                     // Alternating logic removed to match "White background" request for rows, 
                     // or keep alternating white/very light gray if desired. 
                     // Image shows white rows. group header is beige.
                     // We skip alternating color or make it very subtle.
                     // Let's make it white.
                     // if (rowIndex % 2 === 1) { ... } // Removed

                     // Draw Text and Vertical Lines
                     rowData.forEach((cell, idx) => {
                         let textY = currentY - 8; 
                         cell.text.forEach(line => {
                             let textX = cell.x + cellPadding;
                             // Alignment Logic
                             if (cell.align === 'right') {
                                 const width = helvetica.widthOfTextAtSize(line, fontSize);
                                 textX = cell.x + cell.width - width - cellPadding;
                             } else if (cell.align === 'center') {
                                 const width = helvetica.widthOfTextAtSize(line, fontSize);
                                 textX = cell.x + (cell.width - width) / 2;
                             }

                             page.drawText(line, {
                                 x: textX,
                                 y: textY,
                                 size: fontSize,
                                 font: helvetica,
                                 color: rgb(0,0,0)
                             });
                             textY -= (fontSize + 2);
                         });

                         // Vertical Divider for Body (Grey/Black)
                         if (showVerticalLines && idx > 0) {
                             page.drawLine({
                                 start: { x: cell.x, y: currentY },
                                 end: { x: cell.x, y: currentY - rowHeight },
                                 color: rgb(0.5, 0.5, 0.5), // Grey divider
                                 thickness: 0.5
                             });
                         }
                     });
                     
                     // Horizontal Line at bottom of row
                     /* 
                     page.drawLine({
                        start: { x: startX, y: currentY - rowHeight },
                        end: { x: startX + columns.reduce((a,b)=>a+b.width,0), y: currentY - rowHeight },
                        color: rgb(0.8, 0.8, 0.8),
                        thickness: 0.5
                     });
                     */

                     currentY -= rowHeight;
                     
                     // Page Break Check?
                     if (currentY < 40) {
                         // Simple break: ignore for now or implement multi-page
                         // For pixel perfect single page demo, we assume fit.
                     }
                 });
             }
        }
    }
  }

  const pdfBytes = await pdfDoc.save();
  return pdfBytes;
};
